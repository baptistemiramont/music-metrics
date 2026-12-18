import { MenuItem, Select } from "@mui/material";
import { useSelector } from "react-redux";
import TitleCard from "../../../components/TitleCard";
import { LanguageSetting } from "../../../services/language";
import { changeLanguage } from "../../../services/redux/modules/settings/thunk";
import { selectLanguageSetting } from "../../../services/redux/modules/user/selector";
import { useAppDispatch } from "../../../services/redux/tools";
import SettingLine from "../SettingLine";
import { texts } from "../texts";

// Each language named in itself, to be found whatever the one shown
const NAMES = { en: "English", fr: "Français" };

export default function Language() {
  const dispatch = useAppDispatch();
  const setting = useSelector(selectLanguageSetting);
  const t = texts().language;

  return (
    <TitleCard title={t.title}>
      <SettingLine
        left={t.line}
        right={
          <Select
            size="small"
            value={setting}
            onChange={(ev) => {
              dispatch(
                changeLanguage(ev.target.value as LanguageSetting),
              ).catch(console.error);
            }}>
            <MenuItem value="follow">{t.follow}</MenuItem>
            <MenuItem value="en">{NAMES.en}</MenuItem>
            <MenuItem value="fr">{NAMES.fr}</MenuItem>
          </Select>
        }
      />
    </TitleCard>
  );
}
