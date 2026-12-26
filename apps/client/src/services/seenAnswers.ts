// The answers of the API seen during the visit, for a page opened again to show
// them at once rather than load. They are gone once the app is loaded again.

// How long an answer is shown without asking for it again. The server records
// the listens every 10 minutes.
const FRESH_MS = 5 * 60 * 1000;
// The answers beyond which those seen the longest ago are forgotten.
const MAX_SEEN = 100;

// An answer with the request it is to: the arguments of the call, then the call.
export interface Answer<D> {
  request: unknown[];
  data: D;
}

interface SeenAnswer extends Answer<unknown> {
  receivedAt: number;
}

interface SentRequest {
  request: unknown[];
  data: Promise<unknown>;
}

// The one seen last comes last.
let seen: SeenAnswer[] = [];
let sent: SentRequest[] = [];

// The call and its arguments as an effect compares them, a date by its time and
// a list by its items: those read from the link are new ones at each render.
export function requestOf(call: unknown, args: unknown[]): unknown[] {
  return [...args, call].map((value) => {
    if (value instanceof Date) {
      return value.getTime();
    }
    return Array.isArray(value) ? JSON.stringify(value) : value;
  });
}

// Whether the answer, or the failure, is to this request, compared as the
// dependencies of an effect are.
export function isAnswerTo<A extends { request: unknown[] }>(
  answer: A | null | undefined,
  request: unknown[],
): answer is A {
  return (
    !!answer &&
    answer.request.length === request.length &&
    answer.request.every((value, i) => Object.is(value, request[i]))
  );
}

const findSeen = (request: unknown[]) =>
  seen.find((answer) => isAnswerTo(answer, request)) ?? null;

const isFresh = ({ receivedAt }: SeenAnswer) =>
  Date.now() - receivedAt < FRESH_MS;

// The answer to this request seen last, however old, null without one. Its data
// is of the type its call answers with.
export const seenAnswer = <D>(request: unknown[]) =>
  findSeen(request) as Answer<D> | null;

// The same, null too when it is to be asked for again.
export function freshAnswer<D>(request: unknown[]) {
  const answer = findSeen(request);
  return answer && isFresh(answer) ? (answer as Answer<D>) : null;
}

function remember(answer: SeenAnswer) {
  seen = [
    ...seen.filter((former) => !isAnswerTo(former, answer.request)),
    answer,
  ].slice(-MAX_SEEN);
}

// The data of the answer to this request: the one seen while it is fresh, the
// one on its way when the request is already sent, or a new one. A new one is
// remembered, unless fromServer tells, once it came, that the server did not send
// it, or it was forgotten on its way.
export function answerTo<D>(
  request: unknown[],
  ask: () => Promise<{ data: D }>,
  fromServer: () => boolean = () => true,
): Promise<D> {
  const former = findSeen(request);
  if (former && isFresh(former)) {
    remember(former);
    return Promise.resolve(former.data as D);
  }
  const same = sent.find((other) => isAnswerTo(other, request));
  if (same) {
    return same.data as Promise<D>;
  }

  const data = ask().then((answer) => {
    if (!sent.includes(asked) || !fromServer()) {
      return answer.data;
    }
    // Unchanged, it stays the same object, and nothing draws again
    const unchanged =
      former && JSON.stringify(former.data) === JSON.stringify(answer.data);
    const latest = unchanged ? (former.data as D) : answer.data;
    remember({ request, data: latest, receivedAt: Date.now() });
    return latest;
  });
  const asked: SentRequest = { request, data };
  sent.push(asked);
  const settle = () => {
    sent = sent.filter((other) => other !== asked);
  };
  data.then(settle, settle);
  return data;
}

// Forgets them all, as what they count may have changed. The requests already
// sent still answer their page, but their answers are not remembered.
export function forgetSeenAnswers() {
  seen = [];
  sent = [];
}
