import { Button } from "@mui/material";
import { OpenInNew } from "@mui/icons-material";
import { texts } from "./texts";

// The way to the page of Spotify where an account asks for its history, in the
// country and the language Spotify knows
export default function ExportRequest() {
  return (
    <Button
      href="https://www.spotify.com/account/privacy/"
      target="_blank"
      rel="noreferrer"
      startIcon={<OpenInNew fontSize="small" />}>
      {texts().ask}
    </Button>
  );
}
