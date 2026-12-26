import { Button } from "@mui/material";
import { retryFailedCalls } from "../../services/failedCalls";
import { sharedTexts } from "../../services/sharedTexts";

// Under what tells that a page could not load
export default function RetryButton() {
  return (
    <Button sx={{ mt: 2 }} variant="contained" onClick={retryFailedCalls}>
      {sharedTexts().retry}
    </Button>
  );
}
