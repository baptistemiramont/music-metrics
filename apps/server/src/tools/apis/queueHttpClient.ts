import { RequestSource } from "@music-metrics/contract";

import { logger } from "../logger";
import { HeldBackError } from "./heldBack";
import {
  SentOutcome,
  SentRequest,
  endpointOf,
  requestSource,
} from "./requestSource";

export type RequestPriority = "normal" | "high";

interface HttpClientRequestConfig {
  method: string;
  url: string;
  data?: any;
  params?: Record<string, string>;
  headers?: Record<string, string>;
  priority?: RequestPriority;
}

interface HttpClientResponse<T> {
  status: number;
  statusText: string;
  data: T;
}

interface QueueItem<T = any> {
  config: HttpClientRequestConfig;
  resolve: (value: HttpClientResponse<T>) => void;
  reject: (reason?: unknown) => void;
  retry429AttemptCount: number;
  source: RequestSource;
}

interface QueueState {
  highPriorityQueue: QueueItem<any>[];
  normalPriorityQueue: QueueItem<any>[];
  isProcessingQueue: boolean;
  // Timestamp until which a quota bucket must not be requested.
  quotaBlockedUntil: Map<string, number>;
}

export class HttpError extends Error {
  public readonly status: number;
  public readonly statusText: string;
  public readonly body: string;

  constructor(options: { status: number; statusText: string; body: string }) {
    super(
      `HTTP error! status: ${options.status}, statusText: ${options.statusText}, body: ${options.body}`,
    );
    this.status = options.status;
    this.statusText = options.statusText;
    this.body = options.body;
  }
}

export class QuotaExceededError extends HeldBackError {
  public readonly bucket: string;

  constructor(bucket: string, retryAt: Date) {
    super(
      `Quota exceeded for /${bucket}, requests are paused until ${retryAt.toISOString()}`,
      {
        reason: "quota",
        retryAt,
        resumesWhen: `when the Spotify quota for /${bucket} resets`,
      },
    );
    this.bucket = bucket;
  }
}

const RETRY_429_MAX_ATTEMPTS = 5;
const DEFAULT_RETRY_AFTER_MS = 1000;
// A longer Retry-After is a quota, not a burst: waiting for it in the queue
// would hold every other request back for hours.
const MAX_QUEUE_WAIT_MS = 60 * 1000;

function createQueueState(): QueueState {
  return {
    highPriorityQueue: [],
    normalPriorityQueue: [],
    isProcessingQueue: false,
    quotaBlockedUntil: new Map(),
  };
}

function isQuotaExceeded(body: string) {
  try {
    return JSON.parse(body)?.error?.reason === "QUOTA_EXCEEDED";
  } catch {
    return false;
  }
}

export class QueuedHttpClientFactory {
  private readonly queueState: QueueState = createQueueState();

  constructor(
    private readonly options: {
      baseURL: string;
      headers: Record<string, string>;
      // Told of each request sent, never to hold it up
      onSent?: (request: SentRequest) => void;
    },
  ) {}

  createClient(headers: Record<string, string>) {
    const mergedHeaders = { ...this.options.headers, ...headers };
    return new QueuedHttpClient(
      this.options.baseURL,
      mergedHeaders,
      this.queueState,
      this.options.onSent,
    );
  }
}

export class QueuedHttpClient {
  constructor(
    private readonly baseURL: string,
    private readonly headers: Record<string, string>,
    private readonly queueState: QueueState = createQueueState(),
    private readonly onSent?: (request: SentRequest) => void,
  ) {}

  request<T = any>(
    config: HttpClientRequestConfig,
  ): Promise<HttpClientResponse<T>> {
    return new Promise<HttpClientResponse<T>>((resolve, reject) => {
      const queueItem: QueueItem<T> = {
        config: {
          ...config,
          headers: { ...this.headers, ...config.headers },
          url: config.url.startsWith("http")
            ? config.url
            : this.baseURL + config.url,
        },
        resolve,
        reject,
        retry429AttemptCount: 0,
        source: requestSource.getStore() ?? "other",
      };

      this.enqueue(queueItem);

      this.processQueue();
    });
  }

  get<T = any>(url: string, config?: Partial<HttpClientRequestConfig>) {
    return this.request<T>({ ...config, method: "get", url });
  }

  post<T = any>(url: string, config?: Partial<HttpClientRequestConfig>) {
    return this.request<T>({ ...config, method: "post", url });
  }

  put<T = any>(url: string, config?: Partial<HttpClientRequestConfig>) {
    return this.request<T>({ ...config, method: "put", url });
  }

  private processQueue() {
    if (this.queueState.isProcessingQueue) {
      return;
    }

    const next = this.dequeueNext();
    if (!next) {
      return;
    }

    this.queueState.isProcessingQueue = true;

    this.execute(next)
      .catch((error) => {
        next.reject(error);
      })
      .finally(() => {
        this.queueState.isProcessingQueue = false;
        this.processQueue();
      });
  }

  private async execute<T = any>(queueItem: QueueItem<T>) {
    const url = new URL(queueItem.config.url);

    if (queueItem.config.params) {
      Object.entries(queueItem.config.params).forEach(([key, value]) => {
        url.searchParams.append(key, value);
      });
    }

    const bucket = this.getQuotaBucket(url);
    const blockedUntil = this.queueState.quotaBlockedUntil.get(bucket);
    if (blockedUntil !== undefined) {
      if (Date.now() < blockedUntil) {
        throw new QuotaExceededError(bucket, new Date(blockedUntil));
      }
      this.queueState.quotaBlockedUntil.delete(bucket);
    }

    const payload: RequestInit = {
      method: queueItem.config.method,
      headers: queueItem.config.headers,
      body: queueItem.config.data
        ? JSON.stringify(queueItem.config.data)
        : undefined,
      credentials: "include",
    };

    const sentAt = new Date();
    const report = (
      outcome: SentOutcome,
      wait: { retryAfterMs?: number; until?: Date } = {},
    ) =>
      this.onSent?.({
        source: queueItem.source,
        outcome,
        sentAt,
        endpoint: endpointOf(this.getPath(url)),
        ...wait,
      });

    let response: Response;
    try {
      response = await fetch(url, payload);
    } catch (error) {
      report("failed");
      throw error;
    }

    if (!response.ok) {
      const text = await response.text();

      if (response.status !== 429) {
        report("failed");
        throw new HttpError({
          status: response.status,
          statusText: response.statusText,
          body: text,
        });
      }

      const retryAfterMs = this.parseRetryAfterHeader(response);

      if (isQuotaExceeded(text) || retryAfterMs > MAX_QUEUE_WAIT_MS) {
        const retryAt = new Date(Date.now() + retryAfterMs);
        report("quota", { retryAfterMs, until: retryAt });
        this.queueState.quotaBlockedUntil.set(bucket, retryAt.getTime());
        logger.warn(
          `Quota exceeded for /${bucket}, its requests are paused until ${retryAt.toISOString()}`,
        );
        throw new QuotaExceededError(bucket, retryAt);
      }

      report("rateLimited", { retryAfterMs });
      if (queueItem.retry429AttemptCount >= RETRY_429_MAX_ATTEMPTS) {
        throw new HttpError({
          status: response.status,
          statusText: response.statusText,
          body: text,
        });
      }

      queueItem.retry429AttemptCount += 1;
      this.requeue(queueItem);

      await this.sleep(retryAfterMs);
      return;
    }

    report("answered");
    // A success may carry no content, as a play Spotify starts.
    const content = await response.text();
    const data = content ? JSON.parse(content) : undefined;
    queueItem.resolve({
      data,
      status: response.status,
      statusText: response.statusText,
    });
  }

  private requeue(queueItem: QueueItem<any>) {
    if (queueItem.config.priority === "high") {
      this.queueState.highPriorityQueue.unshift(queueItem);
      return;
    }
    this.queueState.normalPriorityQueue.unshift(queueItem);
  }

  private enqueue(queueItem: QueueItem<any>) {
    if (queueItem.config.priority === "high") {
      this.queueState.highPriorityQueue.push(queueItem);
      return;
    }

    this.queueState.normalPriorityQueue.push(queueItem);
  }

  private dequeueNext() {
    return (
      this.queueState.highPriorityQueue.shift() ??
      this.queueState.normalPriorityQueue.shift()
    );
  }

  // Spotify does not publish how its quota buckets group endpoints, so
  // requests are grouped by the first segment of their path (artists, me...).
  private getQuotaBucket(url: URL) {
    const path = this.getPath(url);
    return path.split(/[/?]/).find(Boolean) ?? path;
  }

  // The path of a request under the base of the client, its parameters
  // included
  private getPath(url: URL) {
    return url.href.startsWith(this.baseURL)
      ? url.href.slice(this.baseURL.length)
      : url.pathname;
  }

  private parseRetryAfterHeader(response: Response) {
    const retryAfter = response.headers.get("retry-after");
    if (!retryAfter) {
      return DEFAULT_RETRY_AFTER_MS;
    }

    const retryAfterAsNumber = Number(retryAfter);
    if (!Number.isNaN(retryAfterAsNumber)) {
      return Math.max(0, retryAfterAsNumber * 1000);
    }

    const retryAtTimestamp = Date.parse(retryAfter);
    if (Number.isNaN(retryAtTimestamp)) {
      return DEFAULT_RETRY_AFTER_MS;
    }

    return Math.max(0, retryAtTimestamp - Date.now());
  }

  private sleep(ms: number) {
    return new Promise<void>((resolve) => {
      setTimeout(resolve, ms);
    });
  }
}
