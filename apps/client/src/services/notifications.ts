import { Language } from "@music-metrics/contract";
import { api } from "./apis/api";
import { isInstalled } from "./gestures";
import { isAppleMobile, notificationStateOf } from "./notificationState";

// The notifications of this device: its browser subscribes to its push
// service, and the server is given the subscription. public/sw.js shows them.

const canPush = () =>
  "serviceWorker" in navigator &&
  "PushManager" in window &&
  "Notification" in window;

// The service worker is only registered in production (offline.ts)
const registrationOf = async () =>
  canPush() ? await navigator.serviceWorker.getRegistration() : undefined;

const subscriptionOf = async () =>
  (await registrationOf())?.pushManager.getSubscription();

// One at a time: a device told to the server again while it is turned off, as
// when the app opens on the logout, would come back to its account.
let last: Promise<unknown> = Promise.resolve();
function inTurn(work: () => Promise<void>) {
  const turn = last.then(work);
  last = turn.catch(() => {});
  return turn;
}

export async function readNotificationState() {
  const registration = await registrationOf();
  const subscription = await registration?.pushManager.getSubscription();
  return notificationStateOf({
    canPush: Boolean(registration),
    appleMobile: isAppleMobile(navigator),
    installed: isInstalled(navigator, window),
    permission: canPush() ? Notification.permission : "default",
    subscribed: Boolean(subscription),
  });
}

// Asked first, straight from the tap: Safari refuses to ask after a request
export async function turnNotificationsOn(language: Language) {
  if ((await Notification.requestPermission()) !== "granted") {
    return;
  }
  const { data } = await api.notificationKey();
  const { pushManager } = await navigator.serviceWorker.ready;
  // One left by an instance that lost its key would refuse the new one
  await (await pushManager.getSubscription())?.unsubscribe();
  const subscription = await pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: data.publicKey,
  });
  try {
    await api.saveNotifiedDevice(subscription, language);
  } catch (error) {
    // Off here too, rather than shown on and never notified
    await subscription.unsubscribe();
    throw error;
  }
}

// Without the server, once logged out: the push service then answers it that
// the device is gone
export const unsubscribeDevice = () =>
  inTurn(async () => {
    await (await subscriptionOf())?.unsubscribe();
  });

export const turnNotificationsOff = () =>
  inTurn(async () => {
    const subscription = await subscriptionOf();
    if (!subscription) {
      return;
    }
    await api.forgetNotifiedDevice(subscription.endpoint);
    await subscription.unsubscribe();
  });

// Tells the server again of a device where they are on, at each opening: its
// push service may have given it another address, and another account or
// language may be the one of the app now.
export const keepDeviceNotified = (language: Language) =>
  inTurn(async () => {
    const subscription = await subscriptionOf();
    if (subscription && Notification.permission === "granted") {
      await api.saveNotifiedDevice(subscription, language);
    }
  });
