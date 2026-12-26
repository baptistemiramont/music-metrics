import { MenuItem, Select } from "@mui/material";
import { useSelector } from "react-redux";
import {
  FIRST_DAYS_OF_WEEK,
  FirstDayOfWeek as Day,
} from "@music-metrics/contract";
import Text from "../../../components/Text";
import TitleCard from "../../../components/TitleCard";
import { changeFirstDayOfWeek } from "../../../services/redux/modules/settings/thunk";
import { selectFirstDayOfWeek } from "../../../services/redux/modules/user/selector";
import { useAppDispatch } from "../../../services/redux/tools";
import SettingLine from "../SettingLine";
import { texts } from "../texts";
import s from "./index.module.css";

export default function FirstDayOfWeek() {
  const dispatch = useAppDispatch();
  const day = useSelector(selectFirstDayOfWeek);
  const t = texts().firstDayOfWeek;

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
            value={day}
            onChange={(ev) => {
              dispatch(changeFirstDayOfWeek(ev.target.value as Day)).catch(
                console.error,
              );
            }}>
            {FIRST_DAYS_OF_WEEK.map((offered) => (
              <MenuItem key={offered} value={offered}>
                {t[offered]}
              </MenuItem>
            ))}
          </Select>
        }
      />
    </TitleCard>
  );
}
