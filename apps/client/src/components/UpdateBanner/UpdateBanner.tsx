import { Button, Snackbar } from "@mui/material";
import { dismissUpdate, useUpdate } from "../../services/update";
import { Alert } from "../Message/Message";

// Offers the page left open to run an update of the client, where the alerts
// show. Never a reload on its own: an import being sent would be cut.
export default function UpdateBanner() {
  const update = useUpdate();

  return (
    <Snackbar
      open={update !== null}
      anchorOrigin={{ horizontal: "center", vertical: "top" }}>
      <Alert
        level="info"
        message="A new version of Music Metrics is available"
        action={
          <Button size="small" onClick={() => window.location.reload()}>
            Reload
          </Button>
        }
        onClose={dismissUpdate}
      />
    </Snackbar>
  );
}
