import { useEffect } from "react";
import { Button, Snackbar } from "@mui/material";
import {
  closeFailedCalls,
  retryFailedCalls,
  useUntoldFailure,
} from "../../services/failedCalls";
import { sharedTexts } from "../../services/sharedTexts";
import { Alert } from "../Message/Message";
import { texts } from "./texts";

// Tells that some of the page could not load, and asks for it again, as the
// device does on its own once back online. At the bottom, above the tab bar:
// it stays, and would cover the title and the period.
export default function FailureBanner() {
  const failed = useUntoldFailure();

  useEffect(() => {
    window.addEventListener("online", retryFailedCalls);
    return () => window.removeEventListener("online", retryFailedCalls);
  }, []);

  return (
    <Snackbar
      open={failed}
      anchorOrigin={{ horizontal: "center", vertical: "bottom" }}
      sx={{
        "@media (max-width: 900px)": {
          bottom:
            "calc(var(--tab-bar-height) + env(safe-area-inset-bottom) + 8px)",
        },
      }}>
      <Alert
        level="error"
        message={texts().failed}
        action={
          <Button size="small" onClick={retryFailedCalls}>
            {sharedTexts().retry}
          </Button>
        }
        onClose={closeFailedCalls}
      />
    </Snackbar>
  );
}
