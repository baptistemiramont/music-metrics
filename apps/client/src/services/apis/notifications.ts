import { Language, NotificationKey } from "@music-metrics/contract";
import { axios } from "./http";

export const notificationsApi = {
  notificationKey: () => axios.get<NotificationKey>("/notifications/key"),
  saveNotifiedDevice: (subscription: PushSubscription, language: Language) => {
    const { endpoint, keys } = subscription.toJSON();
    return axios.post("/notifications/devices", { endpoint, keys, language });
  },
  forgetNotifiedDevice: (endpoint: string) =>
    axios.post("/notifications/devices/forget", { endpoint }),
};
