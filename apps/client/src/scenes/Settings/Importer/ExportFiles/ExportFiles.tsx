import { ChangeEvent, InputHTMLAttributes, useState } from "react";
import { Button, CircularProgress } from "@mui/material";
import { startImport } from "../../../../services/redux/modules/import/thunk";
import { contentOf, withFiles } from "../../../../services/exportFiles";
import Text from "../../../../components/Text";
import { useAppDispatch } from "../../../../services/redux/tools";
import { texts } from "../../texts";
import s from "./index.module.css";

// React does not type the attribute that chooses a whole folder.
const folder = { webkitdirectory: "" } as InputHTMLAttributes<HTMLInputElement>;

export default function ExportFiles() {
  const dispatch = useAppDispatch();
  const [files, setFiles] = useState<File[]>();
  const [loading, setLoading] = useState(false);
  const t = texts();

  const onChoose = (ev: ChangeEvent<HTMLInputElement>) => {
    const added = Array.from(ev.target.files ?? []);
    setFiles((chosen = []) => withFiles(chosen, added));
    // For the same folder to be chosen again once cleared.
    ev.target.value = "";
  };

  const onImport = async () => {
    if (!files) {
      return;
    }
    setLoading(true);
    await dispatch(startImport({ files }));
    setLoading(false);
  };

  const { extendedHistory, accountData } = contentOf(files ?? []);

  return (
    <div>
      <Text className={s.import} size="normal">
        {t.exportFiles.explain(
          <a
            target="_blank"
            href="https://www.spotify.com/account/privacy/"
            rel="noreferrer">
            {t.importer.here}
          </a>,
        )}
      </Text>
      <Button component="label" disabled={loading}>
        {t.exportFiles.addFolder}
        <input {...folder} type="file" hidden onChange={onChoose} />
      </Button>
      <Button component="label" disabled={loading}>
        {t.exportFiles.addFiles}
        <input accept=".json" multiple type="file" hidden onChange={onChoose} />
      </Button>
      {files && files.length === 0 && (
        <Text className={s.alert} size="normal">
          {t.exportFiles.none}
        </Text>
      )}
      {files && files.length > 0 && (
        <>
          <Text className={s.noalert} size="normal">
            {t.exportFiles.chosen(extendedHistory, accountData)}
          </Text>
          {loading ? (
            <CircularProgress size={16} />
          ) : (
            <>
              <Button variant="contained" onClick={onImport}>
                {t.importer.import}
              </Button>
              <Button onClick={() => setFiles(undefined)}>
                {t.exportFiles.clear}
              </Button>
            </>
          )}
        </>
      )}
    </div>
  );
}
