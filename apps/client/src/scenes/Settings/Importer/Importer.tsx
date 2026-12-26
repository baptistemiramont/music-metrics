import { useCallback, useEffect, useRef, useState } from "react";
import { CircularProgress, LinearProgress } from "@mui/material";
import { useSelector } from "react-redux";
import { getImports } from "../../../services/redux/modules/import/thunk";
import { selectImportStates } from "../../../services/redux/modules/import/selector";
import { AwaitedDetails } from "../../../services/redux/modules/import/types";
import { api } from "../../../services/apis/api";
import Text from "../../../components/Text";
import { useAppDispatch } from "../../../services/redux/tools";
import { DateFormatter } from "../../../services/date";
import {
  importPercent,
  spotifyProgress,
} from "../../../services/importProgress";
import TitleCard from "../../../components/TitleCard";
import ImportHistory from "./ImportHistory";
import s from "./index.module.css";
import ExportFiles from "./ExportFiles";
import { texts } from "../texts";

const REFRESH_IF_RUNNING_INTERVAL = 2000;

export default function Importer() {
  const dispatch = useAppDispatch();
  const imports = useSelector(selectImportStates);
  const [awaited, setAwaited] = useState<AwaitedDetails>();

  const fetch = useCallback(
    (force = false) => dispatch(getImports(force)).catch(console.error),
    [dispatch],
  );

  useEffect(() => {
    fetch().catch(console.error);
  }, [fetch]);

  const running = imports?.find((st) => st.status === "progress");

  const isAtLeastOneImportRunning = Boolean(running);

  const timeout = useRef<NodeJS.Timeout | undefined>(undefined);

  useEffect(() => {
    if (!isAtLeastOneImportRunning) {
      return;
    }
    async function refresh() {
      await fetch(true).catch(console.error);
      timeout.current = setTimeout(refresh, REFRESH_IF_RUNNING_INTERVAL);
    }

    timeout.current = setTimeout(async () => {
      await refresh();
    }, REFRESH_IF_RUNNING_INTERVAL);

    return () => clearTimeout(timeout.current);
  }, [fetch, isAtLeastOneImportRunning]);

  // Read again as the import goes on, and once it ended.
  useEffect(() => {
    api
      .getAwaitedDetails()
      .then(({ data }) => setAwaited(data))
      .catch(console.error);
  }, [running?.current, isAtLeastOneImportRunning]);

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
        <Text className={s.detail} size="normal">
          {t.awaited(awaited.versions, awaited.artists)}
        </Text>
      )}
      {imports.length > 0 && <ImportHistory />}
    </TitleCard>
  );
}
