import { Select, MenuItem } from "@mui/material";
import { useSelector } from "react-redux";
import Text from "../../../components/Text";
import TitleCard from "../../../components/TitleCard";
import { changeDateFormat } from "../../../services/redux/modules/settings/thunk";
import { selectDateFormat } from "../../../services/redux/modules/user/selector";
import { useAppDispatch } from "../../../services/redux/tools";
import SettingLine from "../SettingLine";
import { texts } from "../texts";
import { dateFormats } from "./dateFormats";
import s from "./index.module.css";

export default function DateFormat() {
  const dispatch = useAppDispatch();
  const currentDateFormat = useSelector(selectDateFormat);
  const t = texts().dateFormat;

  const handleChangeDateFormat = (newDateFormat: string | null | undefined) => {
    dispatch(changeDateFormat(newDateFormat ?? "default")).catch(console.error);
  };

  return (
    <TitleCard title={t.title}>
      <Text element="span" className={s.marginbottom} size="normal">
        {t.explain}
      </Text>
      <SettingLine
        left={t.line}
        right={
          <Select
            size="small"
            value={currentDateFormat}
            onChange={(ev) => handleChangeDateFormat(ev.target.value)}>
            <MenuItem value="default">{t.sameAsLanguage}</MenuItem>
            {dateFormats().map((dateFormat) => (
              <MenuItem key={dateFormat.code} value={dateFormat.code}>
                {dateFormat.name}
              </MenuItem>
            ))}
          </Select>
        }
      />
    </TitleCard>
  );
}
