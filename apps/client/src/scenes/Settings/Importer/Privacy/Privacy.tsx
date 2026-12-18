import { useState } from "react";
import { Button, CircularProgress } from "@mui/material";
import { startImportPrivacy } from "../../../../services/redux/modules/import/thunk";
import Text from "../../../../components/Text";
import { useAppDispatch } from "../../../../services/redux/tools";
import { texts } from "../../texts";
import s from "./index.module.css";

// The files of the account data the import reads.
const isAccountDataFile = (name: string) =>
  name.startsWith("StreamingHistory") ||
  name.startsWith("Playlist") ||
  name.startsWith("YourLibrary");

export default function Privacy() {
  const dispatch = useAppDispatch();
  const [files, setFiles] = useState<FileList | null>(null);
  const [loading, setLoading] = useState(false);
  const t = texts();

  const onImport = async () => {
    setLoading(true);
    if (!files) {
      return;
    }
    await dispatch(startImportPrivacy({ files }));
    setLoading(false);
  };

  const wrongFiles = (() => {
    if (!files) {
      return false;
    }
    return Array.from(Array(files.length).keys()).some(
      (i) => !isAccountDataFile(files.item(i)?.name ?? ""),
    );
  })();

  return (
    <div>
      <Text className={s.import} size="normal">
        {t.privacy.explain(
          <a
            target="_blank"
            href="https://www.spotify.com/us/account/privacy/"
            rel="noreferrer">
            {t.importer.here}
          </a>,
          <code>StreamingHistory</code>,
          <code>Playlist</code>,
          <code>YourLibrary.json</code>,
        )}
      </Text>
      <label htmlFor="contained-button-file">
        <input
          accept=".json"
          id="contained-button-file"
          multiple
          type="file"
          style={{ display: "none" }}
          onChange={(ev) => setFiles(ev.target.files)}
        />
        <Button component="span">{t.privacy.select}</Button>
      </label>
      {files &&
        Array.from(Array(files.length).keys()).map((i) => (
          <Text key={i} element="div" size="normal">
            {files.item(i)?.name}
          </Text>
        ))}
      {wrongFiles && (
        <Text className={s.alert} size="normal">
          {t.privacy.wrong(
            <code>StreamingHistory</code>,
            <code>Playlist</code>,
            <code>YourLibrary</code>,
          )}
        </Text>
      )}
      {files && !wrongFiles && (
        <Text className={s.noalert} size="normal">
          {t.importer.fine}
        </Text>
      )}
      {files && (
        <div className={s.importButton}>
          {!loading && (
            <Button variant="contained" onClick={() => onImport()}>
              {t.importer.import}
            </Button>
          )}
          {loading && <CircularProgress size={16} />}
        </div>
      )}
    </div>
  );
}
