import { Button, OutlinedInput } from "@mui/material";
import { useState } from "react";
import TitleCard from "../../../components/TitleCard";
import { changeUsername } from "../../../services/redux/modules/user/thunk";
import { User } from "../../../services/redux/modules/user/types";
import { useAppDispatch } from "../../../services/redux/tools";
import { GlobalPreferences } from "../../../services/types";
import SettingLine from "../SettingLine";
import { texts } from "../texts";
import s from "./index.module.css";

interface AccountInfosProps {
  user: User;
  settings: GlobalPreferences;
  isPublic: boolean;
}

export default function AccountInfos({
  user,
  settings,
  isPublic,
}: AccountInfosProps) {
  const dispatch = useAppDispatch();
  const [name, setName] = useState("");
  const t = texts().accountInfos;

  const submit = (ev: React.SyntheticEvent) => {
    ev.preventDefault();
    dispatch(changeUsername(name));
  };

  return (
    <TitleCard title={t.title}>
      <SettingLine left={t.id} right={user._id} />
      <SettingLine left={t.name} right={user.username} />
      <SettingLine
        left={t.registrations}
        right={t.allowed(settings.allowRegistrations)}
      />
      {!isPublic && (
        <form onSubmit={submit} className={s.root}>
          <OutlinedInput
            size="small"
            placeholder={t.rename}
            fullWidth
            value={name}
            onChange={(ev) => setName(ev.target.value)}
          />
          <Button type="submit" variant="contained">
            {t.change}
          </Button>
        </form>
      )}
    </TitleCard>
  );
}
