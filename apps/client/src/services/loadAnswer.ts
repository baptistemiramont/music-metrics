import { answeredFromKept } from "./offline";
import { answerTo } from "./seenAnswers";

// The data of the answer to the request, seen during the visit or asked for. One
// the service worker kept for offline is asked for each time, for the page to be
// up to date once the network is back.
export const loadAnswer = <D>(
  request: unknown[],
  ask: () => Promise<{ data: D }>,
) => answerTo(request, ask, () => !answeredFromKept());
