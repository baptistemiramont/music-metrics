// Whether a device receives the notifications, or why it cannot. No import
// here: the tests load this file as it is.

export type NotificationState =
  | "on"
  | "off"
  // Safari on an iPhone or an iPad only notifies the app of the home screen
  | "install"
  | "blocked"
  | "unavailable";

export interface NotifiedBrowser {
  canPush: boolean;
  appleMobile: boolean;
  installed: boolean;
  permission: NotificationPermission;
  subscribed: boolean;
}

export function notificationStateOf({
  canPush,
  appleMobile,
  installed,
  permission,
  subscribed,
}: NotifiedBrowser): NotificationState {
  if (appleMobile && !installed) {
    return "install";
  }
  if (!canPush) {
    return "unavailable";
  }
  if (permission === "denied") {
    return "blocked";
  }
  return permission === "granted" && subscribed ? "on" : "off";
}

// An iPad presents itself as a Mac, which has no touch screen
export const isAppleMobile = ({
  userAgent,
  maxTouchPoints,
}: Pick<Navigator, "userAgent" | "maxTouchPoints">) =>
  /iPhone|iPad|iPod/.test(userAgent) ||
  (userAgent.includes("Macintosh") && maxTouchPoints > 1);
