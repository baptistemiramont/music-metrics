import { Button, Snackbar } from "@mui/material";
import { dismissUpdate, useUpdate } from "../../services/update";
import { Alert } from "../Message/Message";
import { texts } from "./texts";

// Offers the page left open to run an update of the client, where the alerts
// show. Never a reload on its own: an import being sent would be cut.
export default function UpdateBanner() {
  const update = useUpdate();
  const t = texts();

  return (
    <Snackbar
      open={update !== null}
      anchorOrigin={{ horizontal: "center", vertical: "top" }}>
      <Alert
        level="info"
        message={t.available}
        action={
          <Button size="small" onClick={() => window.location.reload()}>
            {t.reload}
          </Button>
        }
        onClose={dismissUpdate}
      />
    </Snackbar>
  );
}
