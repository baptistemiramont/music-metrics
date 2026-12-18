import { IconButton, Snackbar, SnackbarCloseReason } from "@mui/material";
import { Close } from "@mui/icons-material";
import clsx from "clsx";
import React, { Ref, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { AlertMessage } from "../../services/redux/modules/message/reducer";
import { selectMessage } from "../../services/redux/modules/message/selector";
import Text from "../Text";
import s from "./index.module.css";

interface AlertProps {
  ref?: Ref<HTMLDivElement>;
  message: string;
  level: AlertMessage["level"];
  // What the message offers to do, before its close button.
  action?: React.ReactNode;
  onClose: () => void;
}

export function Alert({ message, level, action, onClose, ref }: AlertProps) {
  return (
    <div ref={ref} className={clsx(s.alert, s[level])}>
      <Text size="normal">{message}</Text>
      {action}
      <IconButton size="small" onClick={onClose}>
        <Close className={s.icon} fontSize="small" />
      </IconButton>
    </div>
  );
}

export default function Message() {
  const message = useSelector(selectMessage);
  const [open, setOpen] = useState(false);

  function onClose(
    _: Event | React.SyntheticEvent<any, Event>,
    reason: SnackbarCloseReason,
  ) {
    if (reason === "clickaway") {
      return;
    }
    setOpen(false);
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpen(true);
  }, [message]);

  if (!message) {
    return null;
  }

  return (
    <Snackbar
      open={open}
      autoHideDuration={2000}
      onClose={onClose}
      anchorOrigin={{ horizontal: "center", vertical: "top" }}>
      <Alert
        onClose={() => setOpen(false)}
        level={message.level}
        message={message.message}
      />
    </Snackbar>
  );
}
