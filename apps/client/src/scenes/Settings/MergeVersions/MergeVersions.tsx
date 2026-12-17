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
  IsrcLookupState,
  VersionMergePlan,
  VersionMergeStatus,
} from "../../../services/apis/versions";
import { DateFormatter } from "../../../services/date";
import { formatNumber } from "../../../services/numbers";
import { alertMessage } from "../../../services/redux/modules/message/reducer";
import { useAppDispatch } from "../../../services/redux/tools";
import SettingLine from "../SettingLine";

import s from "./index.module.css";

const REFRESH_WHILE_RUNNING_INTERVAL = 30_000;

const lookupStateLabels: Record<IsrcLookupState, string> = {
  "not-started": "Not started",
  running: "Running",
  paused: "Paused",
  "user-missing": "Stopped, the admin who started it is gone",
};

const count = (value: number, noun: string) =>
  `${formatNumber(value)} ${noun}${value === 1 ? "" : "s"}`;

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

  useEffect(() => {
    fetchStatus()
      .then(setStatus)
      .catch((e) => {
        console.error(e);
        dispatch(
          alertMessage({
            level: "error",
            message: "Could not retrieve the state of the version merge",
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
          message: `Could not ${lookupsRunning ? "pause" : "start"} the ISRC lookups`,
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
      dispatch(
        alertMessage({
          level: "error",
          message: "Could not prepare the preview of the merge",
        }),
      );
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
          message: `Merged ${count(data.versionsMerged, "version")}, ${count(data.listensMoved, "listen")} moved`,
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
              ? "A merge is already running, wait for it to end"
              : "Could not merge the versions",
        }),
      );
    }
    setPending(null);
    setConfirming(false);
    fetchStatus().then(setStatus).catch(console.error);
  };

  if (!status) {
    return (
      <TitleCard title="Merge song versions">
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
    <TitleCard title="Merge song versions">
      <Dialog
        title="Merge these versions?"
        onClose={() => setConfirming(false)}
        open={confirming}>
        {plan &&
          `${count(plan.versionsToMerge, "version")} will be merged into the primary version of their song, moving ${count(plan.listensToMove, "listen")}, and ${count(plan.isrcsToStore, "ISRC")} will be stored. Only the groups of the preview are merged, and a merge cannot be undone from the app.`}
        <div className={s.button}>
          <LoadingButton
            loading={pending === "merge"}
            onClick={merge}
            color="error"
            variant="contained">
            Merge permanently
          </LoadingButton>
        </div>
      </Dialog>
      <Text element="div" className={s.disclaimer} size="normal">
        A song released as a single, on an album and on compilations keeps the
        same ISRC code. Once Spotify gave these codes, the versions sharing one
        can be merged into a single song, for every account. The lookups ask
        Spotify with the account of the admin who starts them.
      </Text>
      <SettingLine
        left="ISRC lookups"
        right={
          <span className={s.row}>
            {lookupStateLabels[lookups.state]}
            <LoadingButton
              loading={pending === "lookups"}
              disabled={pending !== null}
              onClick={toggleLookups}>
              {lookupsRunning
                ? "Pause"
                : lookups.state === "paused"
                  ? "Resume"
                  : "Start"}
            </LoadingButton>
          </span>
        }
      />
      <Text element="div" size="normal" greyed>
        {count(lookups.found, "version")} with an ISRC,{" "}
        {formatNumber(lookups.none)} without, {formatNumber(lookups.remaining)}{" "}
        left to look up
      </Text>
      {quotaUntil && (
        <Text element="div" size="normal" className={s.warning}>
          Waiting for the Spotify quota until{" "}
          {DateFormatter.toMinuteHourDayMonthYear(quotaUntil)}
        </Text>
      )}
      <Text element="h3" size="big" className={s.subtitle}>
        Merge
      </Text>
      {lastMerge && (
        <Text element="div" size="normal" greyed>
          Last merge on {DateFormatter.listenedAt(new Date(lastMerge.at))}:{" "}
          {count(lastMerge.versionsMerged, "version")} merged,{" "}
          {count(lastMerge.listensMoved, "listen")} moved
        </Text>
      )}
      {status.merging && (
        <Text element="div" size="normal" className={s.warning}>
          A merge is running
        </Text>
      )}
      <div className={s.actions}>
        <LoadingButton
          loading={pending === "plan"}
          disabled={pending !== null}
          onClick={preview}>
          Preview the merge
        </LoadingButton>
        <Button
          disabled={!canMerge || pending !== null}
          onClick={() => setConfirming(true)}>
          Merge
        </Button>
      </div>
      {plan && (
        <div>
          <SettingLine
            left="Versions to merge"
            right={formatNumber(plan.versionsToMerge)}
          />
          <SettingLine
            left="Listens moved"
            right={formatNumber(plan.listensToMove)}
          />
          <SettingLine
            left="ISRCs to store"
            right={formatNumber(plan.isrcsToStore)}
          />
          {plan.groups.length === 0 ? (
            <Text element="div" size="normal" greyed>
              No versions to merge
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
                      {count(primary.listens, "listen")}
                    </Text>
                  </div>
                  {versions.map((version) => (
                    <div key={version.id} className={clsx(s.line, s.version)}>
                      <Text size="small">
                        {version.album || "Unknown album"}
                      </Text>
                      <Text size="small" greyed>
                        {count(version.listens, "listen")}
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
