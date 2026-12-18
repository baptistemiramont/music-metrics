import TitleCard from "../../../components/TitleCard";
import SettingLine from "../SettingLine";
import { texts } from "../texts";
import DarkModeSwitch from "./DarkModeSwitch";

export default function DarkMode() {
  const t = texts().darkMode;

  return (
    <TitleCard title={t.title}>
      <SettingLine left={t.line} right={<DarkModeSwitch />} />
    </TitleCard>
  );
}
