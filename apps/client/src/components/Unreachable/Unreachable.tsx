import { Button } from "@mui/material";

import FullscreenCentered from "../FullscreenCentered";
import Text from "../Text";

import s from "./index.module.css";
import { texts } from "./texts";

// Shown instead of the login when the server cannot be reached, and nothing
// kept offline tells who is logged in.
export default function Unreachable() {
  const t = texts();

  return (
    <FullscreenCentered>
      <Text element="h1" size="pagetitle">
        {t.title}
      </Text>
      <Text className={s.explain} size="normal">
        {t.explain}
      </Text>
      <Button
        sx={{ mt: 2 }}
        variant="contained"
        onClick={() => window.location.reload()}>
        {t.retry}
      </Button>
    </FullscreenCentered>
  );
}
