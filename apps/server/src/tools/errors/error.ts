export const ErrorTypeToHTTPCode = {
  MALFORMED: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNKNOWN: 500,
  UNAVAILABLE: 503,
} as const;

export class MusicMetricsError extends Error {
  public type: keyof typeof ErrorTypeToHTTPCode = "UNKNOWN";

  public code?: string;

  // What the client reads of it: its code, its type unless told more.
  get body() {
    return { code: this.code ?? this.type };
  }
}

export class NotFoundError extends MusicMetricsError {
  type = "NOT_FOUND" as const;
}

export class MalformedError extends MusicMetricsError {
  type = "MALFORMED" as const;
}
