import { Button } from "@mui/material";

import FullscreenCentered from "../FullscreenCentered";
import Text from "../Text";

import s from "./index.module.css";

// Shown instead of the login when the server cannot be reached, and nothing
// kept offline tells who is logged in.
export default function Unreachable() {
  return (
    <FullscreenCentered>
      <Text element="h1" size="pagetitle">
        You are offline
      </Text>
      <Text className={s.explain} size="normal">
        Music Metrics cannot reach its server, and keeps none of your stats on
        this device yet.
      </Text>
      <Button
        sx={{ mt: 2 }}
        variant="contained"
        onClick={() => window.location.reload()}>
        Try again
      </Button>
    </FullscreenCentered>
  );
}
