import { MenuItem, Select } from "@mui/material";
import { useSelector } from "react-redux";
import { selectDarkMode } from "../../../../services/redux/modules/user/selector";
import { setDarkMode } from "../../../../services/redux/modules/user/thunk";
import { DarkModeType } from "../../../../services/redux/modules/user/types";
import { useAppDispatch } from "../../../../services/redux/tools";
import { texts } from "../../texts";

export default function DarkModeSwitch() {
  const dispatch = useAppDispatch();
  const dark = useSelector(selectDarkMode);
  const t = texts().darkMode;

  const changeDarkMode = (mode: DarkModeType) => {
    dispatch(setDarkMode(mode));
  };

  return (
    <Select
      size="small"
      value={dark}
      onChange={(ev) => changeDarkMode(ev.target.value as DarkModeType)}>
      <MenuItem value="follow">{t.follow}</MenuItem>
      <MenuItem value="dark">{t.dark}</MenuItem>
      <MenuItem value="light">{t.light}</MenuItem>
    </Select>
  );
}
