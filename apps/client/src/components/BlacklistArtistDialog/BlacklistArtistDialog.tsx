import { Dialog, DialogContent, Button } from "@mui/material";
import {
  blacklistArtist,
  unblacklistArtist,
} from "../../services/redux/modules/user/thunk";
import { useAppDispatch } from "../../services/redux/tools";
import SimpleDialogContent from "../SimpleDialogContent";
import { texts } from "./texts";

interface BlacklistArtistDialogProps {
  artistId?: string;
  artistName?: string;
  blacklisted: boolean;
  onClose?: () => void;
}

export default function BlacklistArtistDialog({
  artistId,
  artistName,
  blacklisted,
  onClose,
}: BlacklistArtistDialogProps) {
  const dispatch = useAppDispatch();
  const t = texts();

  const doBlacklist = async () => {
    if (!artistId) {
      return;
    }
    await dispatch(blacklistArtist(artistId));
    onClose?.();
  };

  const doUnblacklist = async () => {
    if (!artistId) {
      return undefined;
    }
    await dispatch(unblacklistArtist(artistId));
    onClose?.();
  };

  return (
    <>
      <Dialog
        title={t.blacklist.title(artistName)}
        open={Boolean(artistId) && !blacklisted}
        onClose={onClose}>
        <DialogContent>
          <SimpleDialogContent
            message={t.blacklist.message}
            actions={
              <Button variant="contained" color="error" onClick={doBlacklist}>
                {t.blacklist.confirm(artistName)}
              </Button>
            }
          />
        </DialogContent>
      </Dialog>
      <Dialog
        title={t.unblacklist.title(artistName)}
        open={Boolean(artistId) && blacklisted}
        onClose={onClose}>
        <DialogContent>
          <SimpleDialogContent
            message={t.unblacklist.message}
            actions={
              <Button variant="contained" color="error" onClick={doUnblacklist}>
                {t.unblacklist.confirm(artistName)}
              </Button>
            }
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
