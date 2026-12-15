import { useState } from "react";
import { Button, CircularProgress } from "@mui/material";
import { startImportPrivacy } from "../../../../services/redux/modules/import/thunk";
import Text from "../../../../components/Text";
import { useAppDispatch } from "../../../../services/redux/tools";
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
        Here you can import previous data from Spotify privacy data. You can
        request them{" "}
        <a
          target="_blank"
          href="https://www.spotify.com/us/account/privacy/"
          rel="noreferrer">
          here
        </a>
        . It usually takes a week for them to get back to you. Once received,
        upload here your files beginning with <code>StreamingHistory</code>, the
        ones beginning with <code>Playlist</code> for the local files you added
        to Spotify to be recognized, and <code>YourLibrary.json</code> for the
        artists you told Spotify not to play to be tagged.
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
        <Button component="span">
          Select your StreamingHistoryX.json, PlaylistX.json and
          YourLibrary.json files
        </Button>
      </label>
      {files &&
        Array.from(Array(files.length).keys()).map((i) => (
          <Text key={i} element="div" size="normal">
            {files.item(i)?.name}
          </Text>
        ))}
      {wrongFiles && (
        <Text className={s.alert} size="normal">
          Some files do not begin with <code>StreamingHistory</code>,{" "}
          <code>Playlist</code> or <code>YourLibrary</code>, import might not
          work
        </Text>
      )}
      {files && !wrongFiles && (
        <Text className={s.noalert} size="normal">
          Everything looks fine for the import to work
        </Text>
      )}
      {files && (
        <div className={s.importButton}>
          {!loading && (
            <Button variant="contained" onClick={() => onImport()}>
              Import
            </Button>
          )}
          {loading && <CircularProgress size={16} />}
        </div>
      )}
    </div>
  );
}
