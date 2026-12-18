import { useSelector } from "react-redux";
import { CircularProgress } from "@mui/material";
import SettingLine from "../../SettingLine";
import { selectImportStates } from "../../../../services/redux/modules/import/selector";
import {
  cleanupImport,
  pauseImport,
  startImportPrivacy,
} from "../../../../services/redux/modules/import/thunk";
import ThreePoints from "../../../../components/ThreePoints";
import { compact } from "../../../../services/tools";
import Text from "../../../../components/Text";
import { useAppDispatch } from "../../../../services/redux/tools";
import { DateFormatter } from "../../../../services/date";
import { importStatus } from "../../../../services/importProgress";
import { texts } from "../../texts";
import s from "./index.module.css";

export default function ImportHistory() {
  const dispatch = useAppDispatch();
  const imports = useSelector(selectImportStates);

  const cleanImport = async (id: string) => {
    dispatch(cleanupImport(id)).catch(console.error);
  };

  const onImport = async (id: string) => {
    await dispatch(startImportPrivacy({ id }));
  };

  const onPause = async (id: string) => {
    await dispatch(pauseImport(id));
  };

  if (!imports) {
    return <CircularProgress />;
  }

  const t = texts().importHistory;

  return (
    <div className={s.importhistory}>
      <Text element="h3" size="big">
        {t.title}
      </Text>
      {imports.map((st) => (
        <SettingLine
          key={st._id}
          left={
            <Text size="normal">
              {t.importOf(DateFormatter.listenedAt(new Date(st.createdAt)))}
              <Text className={s.importertype} size="normal">
                {t.from(st.type)}
              </Text>
            </Text>
          }
          right={
            <div className={s.right}>
              <Text size="normal">{importStatus(st)}</Text>
              <ThreePoints
                items={compact([
                  st.status === "progress"
                    ? { label: t.pause, onClick: () => onPause(st._id) }
                    : undefined,
                  st.status === "paused"
                    ? { label: t.resume, onClick: () => onImport(st._id) }
                    : undefined,
                  st.status === "failure"
                    ? { label: t.retry, onClick: () => onImport(st._id) }
                    : undefined,
                  st.status === "failure" || st.status === "paused"
                    ? {
                        label: t.cleanUp,
                        onClick: () => cleanImport(st._id),
                        style: "destructive",
                      }
                    : undefined,
                ])}
              />
            </div>
          }
        />
      ))}
    </div>
  );
}
