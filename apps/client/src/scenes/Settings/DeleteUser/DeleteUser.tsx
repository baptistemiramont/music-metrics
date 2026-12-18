import { Button } from "@mui/material";
import { useState } from "react";
import { useSelector } from "react-redux";
import Dialog from "../../../components/Dialog";
import LoadingButton from "../../../components/LoadingButton";
import TitleCard from "../../../components/TitleCard";
import { selectAccounts } from "../../../services/redux/modules/admin/selector";
import { deleteUser } from "../../../services/redux/modules/admin/thunk";
import { useAppDispatch } from "../../../services/redux/tools";
import SettingLine from "../SettingLine";
import { texts } from "../texts";
import s from "./index.module.css";

export default function DeleteUser() {
  const dispatch = useAppDispatch();
  const accounts = useSelector(selectAccounts);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [beingDeleted, setBeingDeleted] = useState<string | null>(null);
  const t = texts().deleteUser;

  const askDelete = (id: string) => {
    setBeingDeleted(id);
    setOpen(true);
  };

  const doDelete = async () => {
    if (!beingDeleted) {
      return;
    }
    setLoading(true);
    await dispatch(deleteUser({ id: beingDeleted }));
    setLoading(false);
    setOpen(false);
  };

  return (
    <TitleCard title={t.title}>
      <Dialog title={t.confirm} onClose={() => setOpen(false)} open={open}>
        {t.explain}
        <div className={s.button}>
          <LoadingButton
            loading={loading}
            onClick={doDelete}
            color="error"
            variant="contained">
            {t.deletePermanently}
          </LoadingButton>
        </div>
      </Dialog>
      {accounts.map((user) => (
        <SettingLine
          key={user.id}
          left={user.username}
          right={<Button onClick={() => askDelete(user.id)}>{t.delete}</Button>}
        />
      ))}
    </TitleCard>
  );
}
