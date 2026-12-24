import { Switch } from "@mui/material";
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import Text from "../../../components/Text";
import TitleCard from "../../../components/TitleCard";
import { currentLanguage } from "../../../services/language";
import {
  readNotificationState,
  turnNotificationsOff,
  turnNotificationsOn,
} from "../../../services/notifications";
import { NotificationState } from "../../../services/notificationState";
import { alertMessage } from "../../../services/redux/modules/message/reducer";
import { changeMutedNotifications } from "../../../services/redux/modules/settings/thunk";
import { selectMutedNotifications } from "../../../services/redux/modules/user/selector";
import {
  NOTIFICATION_KINDS,
  NotificationKind,
} from "../../../services/redux/modules/user/types";
import { useAppDispatch } from "../../../services/redux/tools";
import SettingLine from "../SettingLine";
import { texts } from "../texts";
import s from "./index.module.css";

export default function Notifications() {
  const dispatch = useAppDispatch();
  const muted = useSelector(selectMutedNotifications);
  const [state, setState] = useState<NotificationState | null>(null);
  const [busy, setBusy] = useState(false);
  const t = texts().notifications;

  useEffect(() => {
    readNotificationState().then(setState).catch(console.error);
  }, []);

  const turnDevice = async (on: boolean) => {
    setBusy(true);
    try {
      await (on
        ? turnNotificationsOn(currentLanguage())
        : turnNotificationsOff());
    } catch (e) {
      console.error(e);
      dispatch(alertMessage({ level: "error", message: t.notTurned(on) }));
    }
    setState(await readNotificationState());
    setBusy(false);
  };

  const turnKind = async (kind: NotificationKind, on: boolean) => {
    setBusy(true);
    const others = muted.filter((other) => other !== kind);
    await dispatch(changeMutedNotifications(on ? others : [...others, kind]));
    setBusy(false);
  };

  return (
    <TitleCard title={t.title}>
      {state === "on" || state === "off" || state === null ? (
        <SettingLine
          left={t.device}
          right={
            <Switch
              checked={state === "on"}
              disabled={busy || state === null}
              onChange={(_, on) => {
                turnDevice(on).catch(console.error);
              }}
              slotProps={{ input: { "aria-label": t.device } }}
            />
          }
        />
      ) : (
        <Text element="div" size="normal">
          {t[state]}
        </Text>
      )}
      <Text element="div" className={s.kinds} size="normal">
        {t.everyDevice}
      </Text>
      {NOTIFICATION_KINDS.map((kind) => (
        <SettingLine
          key={kind}
          left={t.kinds[kind]}
          right={
            <Switch
              checked={!muted.includes(kind)}
              disabled={busy}
              onChange={(_, on) => {
                turnKind(kind, on).catch(console.error);
              }}
              slotProps={{ input: { "aria-label": t.kinds[kind] } }}
            />
          }
        />
      ))}
    </TitleCard>
  );
}
