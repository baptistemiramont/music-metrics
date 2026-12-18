import { useCallback, useEffect, useRef, useState } from "react";
import {
  CircularProgress,
  FormControl,
  InputLabel,
  LinearProgress,
  MenuItem,
  Select,
} from "@mui/material";
import { useSelector } from "react-redux";
import { getImports } from "../../../services/redux/modules/import/thunk";
import { selectImportStates } from "../../../services/redux/modules/import/selector";
import { ImporterStateType } from "../../../services/redux/modules/import/types";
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
import Privacy from "./Privacy";
import FullPrivacy from "./FullPrivacy";
import { texts } from "../texts";

const ImportTypeToComponent: Record<ImporterStateType, any> = {
  privacy: Privacy,
  "full-privacy": FullPrivacy,
};

const REFRESH_IF_RUNNING_INTERVAL = 2000;

export default function Importer() {
  const dispatch = useAppDispatch();
  const imports = useSelector(selectImportStates);
  const [importType, setImportType] = useState<ImporterStateType>(
    ImporterStateType.privacy,
  );

  const fetch = useCallback(
    (force = false) => dispatch(getImports(force)).catch(console.error),
    [dispatch],
  );

  useEffect(() => {
    fetch().catch(console.error);
  }, [fetch]);

  const running = imports?.find((st) => st.status === "progress");
  const Component = importType ? ImportTypeToComponent[importType] : null;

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
      {!running && (
        <div>
          <FormControl className={s.selectimport}>
            <InputLabel id="import-type-select">{t.type}</InputLabel>
            <Select
              labelId="import-type-select"
              value={importType}
              label={t.type}
              onChange={(ev) =>
                setImportType(ev.target.value as ImporterStateType)
              }>
              {Object.values(ImporterStateType).map((typ) => (
                <MenuItem value={typ} key={typ}>
                  {t.types[typ]}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          {Component && <Component />}
        </div>
      )}
      {imports.length > 0 && <ImportHistory />}
    </TitleCard>
  );
}
