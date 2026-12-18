import { Button, CircularProgress } from "@mui/material";
import clsx from "clsx";
import { useEffect, useState } from "react";

import Dialog from "../../../components/Dialog";
import IdealImage from "../../../components/IdealImage";
import ImageTwoLines from "../../../components/ImageTwoLines";
import LoadingButton from "../../../components/LoadingButton";
import Text from "../../../components/Text";
import TitleCard from "../../../components/TitleCard";
import { api } from "../../../services/apis/api";
import {
  VersionMergePlan,
  VersionMergeStatus,
} from "../../../services/apis/versions";
import { DateFormatter } from "../../../services/date";
import { formatNumber } from "../../../services/numbers";
import { alertMessage } from "../../../services/redux/modules/message/reducer";
import { useAppDispatch } from "../../../services/redux/tools";
import { sharedTexts } from "../../../services/sharedTexts";
import SettingLine from "../SettingLine";
import { texts } from "../texts";

import s from "./index.module.css";

const REFRESH_WHILE_RUNNING_INTERVAL = 30_000;

const fetchStatus = async () => (await api.getVersionMergeStatus()).data;

const quotaWaitEnd = ({ lookups }: VersionMergeStatus) => {
  if (!lookups.quotaUntil) {
    return undefined;
  }
  const until = new Date(lookups.quotaUntil);
  return until.getTime() > Date.now() ? until : undefined;
};

type Action = "lookups" | "plan" | "merge";

export default function MergeVersions() {
  const dispatch = useAppDispatch();
  const [status, setStatus] = useState<VersionMergeStatus | null>(null);
  const [plan, setPlan] = useState<VersionMergePlan | null>(null);
  const [pending, setPending] = useState<Action | null>(null);
  const [confirming, setConfirming] = useState(false);
  const t = texts().mergeVersions;
  const count = sharedTexts().count;

  useEffect(() => {
    fetchStatus()
      .then(setStatus)
      .catch((e) => {
        console.error(e);
        dispatch(
          alertMessage({
            level: "error",
            message: texts().mergeVersions.statusFailed,
          }),
        );
      });
  }, [dispatch]);

  const lookupsRunning = status?.lookups.state === "running";
  const busy = lookupsRunning || Boolean(status?.merging);

  useEffect(() => {
    if (!busy) {
      return;
    }
    const interval = setInterval(() => {
      fetchStatus().then(setStatus).catch(console.error);
    }, REFRESH_WHILE_RUNNING_INTERVAL);
    return () => clearInterval(interval);
  }, [busy]);

  const toggleLookups = async () => {
    setPending("lookups");
    try {
      await (lookupsRunning ? api.pauseIsrcLookups() : api.startIsrcLookups());
      setStatus(await fetchStatus());
    } catch (e) {
      console.error(e);
      dispatch(
        alertMessage({
          level: "error",
          message: lookupsRunning ? t.pauseFailed : t.startFailed,
        }),
      );
    }
    setPending(null);
  };

  const preview = async () => {
    setPending("plan");
    try {
      setPlan((await api.getVersionMergePlan()).data);
    } catch (e) {
      console.error(e);
      dispatch(alertMessage({ level: "error", message: t.previewFailed }));
    }
    setPending(null);
  };

  const merge = async () => {
    if (!plan) {
      return;
    }
    setPending("merge");
    try {
      const { data } = await api.mergeVersions(
        plan.groups.map((group) => ({
          isrc: group.isrc,
          primaryId: group.primary.id,
          versionIds: group.versions.map((v) => v.id),
        })),
      );
      dispatch(
        alertMessage({
          level: "success",
          message: t.merged(data.versionsMerged, data.listensMoved),
        }),
      );
      setPlan(null);
    } catch (e: any) {
      console.error(e);
      dispatch(
        alertMessage({
          level: "error",
          message:
            e?.response?.data?.code === "MERGE_RUNNING"
              ? t.alreadyRunning
              : t.mergeFailed,
        }),
      );
    }
    setPending(null);
    setConfirming(false);
    fetchStatus().then(setStatus).catch(console.error);
  };

  if (!status) {
    return (
      <TitleCard title={t.title}>
        <CircularProgress />
      </TitleCard>
    );
  }

  const { lookups, lastMerge } = status;
  const quotaUntil = quotaWaitEnd(status);
  const canMerge =
    plan !== null &&
    (plan.groups.length > 0 || plan.isrcsToStore > 0) &&
    !status.merging;

  return (
    <TitleCard title={t.title}>
      <Dialog
        title={t.confirmTitle}
        onClose={() => setConfirming(false)}
        open={confirming}>
        {plan &&
          t.confirm(
            plan.versionsToMerge,
            plan.listensToMove,
            plan.isrcsToStore,
          )}
        <div className={s.button}>
          <LoadingButton
            loading={pending === "merge"}
            onClick={merge}
            color="error"
            variant="contained">
            {t.mergePermanently}
          </LoadingButton>
        </div>
      </Dialog>
      <Text element="div" className={s.disclaimer} size="normal">
        {t.explain}
      </Text>
      <SettingLine
        left={t.lookups}
        right={
          <span className={s.row}>
            {t.lookupStates[lookups.state]}
            <LoadingButton
              loading={pending === "lookups"}
              disabled={pending !== null}
              onClick={toggleLookups}>
              {lookupsRunning
                ? t.pause
                : lookups.state === "paused"
                  ? t.resume
                  : t.start}
            </LoadingButton>
          </span>
        }
      />
      <Text element="div" size="normal" greyed>
        {t.lookupsDone(lookups.found, lookups.none, lookups.remaining)}
      </Text>
      {quotaUntil && (
        <Text element="div" size="normal" className={s.warning}>
          {(lookups.waitReason === "budget" ? t.budgetWait : t.quotaWait)(
            DateFormatter.toMinuteHourDayMonthYear(quotaUntil),
          )}
        </Text>
      )}
      <Text element="h3" size="big" className={s.subtitle}>
        {t.section}
      </Text>
      {lastMerge && (
        <Text element="div" size="normal" greyed>
          {t.lastMerge(
            DateFormatter.listenedAt(new Date(lastMerge.at)),
            lastMerge.versionsMerged,
            lastMerge.listensMoved,
          )}
        </Text>
      )}
      {status.merging && (
        <Text element="div" size="normal" className={s.warning}>
          {t.running}
        </Text>
      )}
      <div className={s.actions}>
        <LoadingButton
          loading={pending === "plan"}
          disabled={pending !== null}
          onClick={preview}>
          {t.preview}
        </LoadingButton>
        <Button
          disabled={!canMerge || pending !== null}
          onClick={() => setConfirming(true)}>
          {t.merge}
        </Button>
      </div>
      {plan && (
        <div>
          <SettingLine
            left={t.versionsToMerge}
            right={formatNumber(plan.versionsToMerge)}
          />
          <SettingLine
            left={t.listensMoved}
            right={formatNumber(plan.listensToMove)}
          />
          <SettingLine
            left={t.isrcsToStore}
            right={formatNumber(plan.isrcsToStore)}
          />
          {plan.groups.length === 0 ? (
            <Text element="div" size="normal" greyed>
              {t.noVersions}
            </Text>
          ) : (
            <div className={s.groups}>
              {plan.groups.map(({ isrc, primary, versions }) => (
                <div key={isrc} className={s.group}>
                  <div className={s.line}>
                    <ImageTwoLines
                      image={
                        <IdealImage images={primary.albumImages} size={40} />
                      }
                      first={primary.name}
                      second={[primary.artist, primary.album]
                        .filter(Boolean)
                        .join(", ")}
                    />
                    <Text size="normal" greyed>
                      {count.listens(primary.listens)}
                    </Text>
                  </div>
                  {versions.map((version) => (
                    <div key={version.id} className={clsx(s.line, s.version)}>
                      <Text size="small">
                        {version.album || t.unknownAlbum}
                      </Text>
                      <Text size="small" greyed>
                        {count.listens(version.listens)}
                      </Text>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </TitleCard>
  );
}
