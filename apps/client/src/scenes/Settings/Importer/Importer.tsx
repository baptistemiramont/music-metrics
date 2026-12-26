import { useEffect, useRef, useState } from "react";
import { CircularProgress, LinearProgress } from "@mui/material";
import { useSelector } from "react-redux";
import { AwaitedDetails } from "@music-metrics/contract";
import { getImports } from "../../../services/redux/modules/import/thunk";
import { selectImportStates } from "../../../services/redux/modules/import/selector";
import { api } from "../../../services/apis/api";
import { loadOrNote } from "../../../services/failedCalls";
import Text from "../../../components/Text";
import { useAppDispatch } from "../../../services/redux/tools";
import { DateFormatter } from "../../../services/date";
import {
  detailsPercent,
  detailsProgress,
  importPercent,
  spotifyProgress,
} from "../../../services/importProgress";
import TitleCard from "../../../components/TitleCard";
import ImportHistory from "./ImportHistory";
import s from "./index.module.css";
import ExportFiles from "./ExportFiles";
import { texts } from "../texts";

const REFRESH_IF_RUNNING_INTERVAL = 2000;
const AWAITED_REFRESH_INTERVAL = 60 * 1000;

export default function Importer() {
  const dispatch = useAppDispatch();
  const imports = useSelector(selectImportStates);
  const [awaited, setAwaited] = useState<AwaitedDetails>();

  useEffect(() => {
    return loadOrNote(() => dispatch(getImports()).unwrap());
  }, [dispatch]);

  const running = imports?.find((st) => st.status === "progress");

  const isAtLeastOneImportRunning = Boolean(running);

  const timeout = useRef<NodeJS.Timeout | undefined>(undefined);

  useEffect(() => {
    if (!isAtLeastOneImportRunning) {
      return;
    }
    async function refresh() {
      await dispatch(getImports(true)).catch(console.error);
      timeout.current = setTimeout(refresh, REFRESH_IF_RUNNING_INTERVAL);
    }

    timeout.current = setTimeout(async () => {
      await refresh();
    }, REFRESH_IF_RUNNING_INTERVAL);

    return () => clearTimeout(timeout.current);
  }, [dispatch, isAtLeastOneImportRunning]);

  // Read again each minute, as the details come for days, and once an import
  // started or ended.
  useEffect(() => {
    const read = () =>
      loadOrNote(async () => {
        const { data } = await api.getAwaitedDetails();
        setAwaited(data);
      });
    let stopReading = read();
    const interval = setInterval(() => {
      stopReading();
      stopReading = read();
    }, AWAITED_REFRESH_INTERVAL);
    return () => {
      clearInterval(interval);
      stopReading();
    };
  }, [isAtLeastOneImportRunning]);

  if (!imports) {
    return <CircularProgress />;
  }

  const t = texts().importer;

  return (
    <TitleCard title={t.title}>
      <div>
        {running && (
          <div>
            <Text className={s.progress} size="normal">
              {t.importing(
                running.current,
                running.total,
                importPercent(running),
              )}
            </Text>
            <LinearProgress
              style={{ width: "100%" }}
              variant="determinate"
              value={importPercent(running)}
            />
            {spotifyProgress(running, DateFormatter.listenedAt).map(
              (detail) => (
                <Text key={detail} className={s.detail} size="normal">
                  {detail}
                </Text>
              ),
            )}
          </div>
        )}
      </div>
      {!running && <ExportFiles />}
      {awaited && awaited.versions + awaited.artists > 0 && (
        <div className={s.awaited}>
          <Text className={s.progress} element="h3" size="normal">
            {t.details}
          </Text>
          <LinearProgress
            variant="determinate"
            value={detailsPercent(awaited)}
            aria-label={t.details}
          />
          {detailsProgress(
            awaited,
            DateFormatter.toMonthStringYear,
            DateFormatter.listenedAt,
          ).map((detail) => (
            <Text key={detail} className={s.detail} size="normal">
              {detail}
            </Text>
          ))}
        </div>
      )}
      {imports.length > 0 && <ImportHistory />}
    </TitleCard>
  );
}
