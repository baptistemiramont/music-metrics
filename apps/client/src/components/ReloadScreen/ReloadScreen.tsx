import { Button } from "@mui/material";

import FullscreenCentered from "../FullscreenCentered";
import Text from "../Text";

import s from "./index.module.css";

interface ReloadScreenProps {
  title: string;
  explain: string;
  // What the button that loads the app again says
  reload: string;
}

// Tells what could not be shown, and lets the app be loaded again. Never a
// reload on its own: an import being sent would be cut.
export default function ReloadScreen({
  title,
  explain,
  reload,
}: ReloadScreenProps) {
  return (
    <FullscreenCentered>
      <Text element="h1" size="pagetitle">
        {title}
      </Text>
      <Text className={s.explain} size="normal">
        {explain}
      </Text>
      <Button
        sx={{ mt: 2 }}
        variant="contained"
        onClick={() => window.location.reload()}>
        {reload}
      </Button>
    </FullscreenCentered>
  );
}
