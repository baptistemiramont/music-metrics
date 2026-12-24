import { generateRequestDetails } from "web-push";

import { getVapidKeys } from "../../database/queries/privateData";
import { NotifiedDevice } from "../../database/schemas/notifiedDevice";
import { get } from "../env";

// What a device shows, and the page of the client it opens
export interface PushedNotification {
  title: string;
  body: string;
  url: string;
}

// The push services of Chrome, Safari, Firefox and Edge, the only hosts the
// server sends to: a device names its own, which could be any address.
const PUSH_SERVICES = [
  "fcm.googleapis.com",
  "google.com",
  "push.apple.com",
  "push.services.mozilla.com",
  "notify.windows.com",
];

export function isPushEndpoint(endpoint: string) {
  if (!URL.canParse(endpoint)) {
    return false;
  }
  const { protocol, hostname, port } = new URL(endpoint);
  return (
    protocol === "https:" &&
    port === "" &&
    PUSH_SERVICES.some(
      (service) => hostname === service || hostname.endsWith(`.${service}`),
    )
  );
}

// A day after, a device that was off no longer needs it
const TTL_SECONDS = 24 * 60 * 60;
const TIMEOUT_MS = 10_000;
// The push service no longer knows the device
const GONE_STATUSES = [404, 410];

// Whom the push services write to about the instance. They ask for an https
// address, which an instance on a local network may not have.
const contact = () => {
  const client = get("CLIENT_ENDPOINT");
  return client.startsWith("https://")
    ? client
    : "https://github.com/baptistemiramont/music-metrics";
};

// Sends it to the device, and tells whether its push service still knows it
export async function push(
  { endpoint, keys }: NotifiedDevice,
  notification: PushedNotification,
) {
  const request = generateRequestDetails(
    { endpoint, keys },
    JSON.stringify(notification),
    {
      TTL: TTL_SECONDS,
      vapidDetails: { subject: contact(), ...(await getVapidKeys()) },
    },
  );
  const headers = Object.entries(request.headers)
    // fetch counts the body itself
    .filter(([name]) => name.toLowerCase() !== "content-length")
    .map(([name, value]): [string, string] => [name, String(value)]);
  const response = await fetch(request.endpoint, {
    method: request.method,
    headers,
    body: new Uint8Array(request.body),
    redirect: "error",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (GONE_STATUSES.includes(response.status)) {
    return false;
  }
  if (!response.ok) {
    throw new Error(
      `The push service answered ${response.status}: ${await response.text()}`,
    );
  }
  return true;
}
