import { MenuItem, Select } from "@mui/material";
import { useSelector } from "react-redux";
import Text from "../../../components/Text";
import TitleCard from "../../../components/TitleCard";
import { changeStatUnit } from "../../../services/redux/modules/settings/thunk";
import { selectStatMeasurement } from "../../../services/redux/modules/user/selector";
import { useAppDispatch } from "../../../services/redux/tools";
import SettingLine from "../SettingLine";
import { texts } from "../texts";
import s from "./index.module.css";

const units = ["number", "duration"] as const;

export function StatMeasurement() {
  const dispatch = useAppDispatch();
  const statMeasurement = useSelector(selectStatMeasurement);
  const t = texts().statMeasurement;
  const names = { number: t.count, duration: t.duration };

  const handleChangeStatMeasurement = (
    newStatUnit: string | null | undefined,
  ) => {
    if (newStatUnit !== "number" && newStatUnit !== "duration") {
      return;
    }
    dispatch(changeStatUnit(newStatUnit ?? "number")).catch(console.error);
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
            value={statMeasurement}
            onChange={(ev) => handleChangeStatMeasurement(ev.target.value)}>
            {units.map((unit) => (
              <MenuItem key={unit} value={unit}>
                {names[unit]}
              </MenuItem>
            ))}
          </Select>
        }
      />
    </TitleCard>
  );
}
