import { Button } from "@mui/material";
import { GlobalPreferences } from "@music-metrics/contract";
import Text from "../../../components/Text";
import TitleCard from "../../../components/TitleCard";
import { enableAffinity } from "../../../services/redux/modules/settings/thunk";
import { useAppDispatch } from "../../../services/redux/tools";
import SettingLine from "../SettingLine";
import { texts } from "../texts";

interface EnableAffinityProps {
  settings: GlobalPreferences;
}

export default function EnableAffinity({ settings }: EnableAffinityProps) {
  const dispatch = useAppDispatch();
  const t = texts();

  console.log("affiinity", settings);

  const handleEnable = () => {
    if (!settings) {
      return;
    }
    dispatch(enableAffinity(!settings.allowAffinity)).catch(console.error);
  };

  return (
    <TitleCard title={t.affinity.title}>
      <SettingLine
        left={<Text size="normal">{t.affinity.line}</Text>}
        right={
          <Button onClick={handleEnable}>
            {t.yesNo(settings.allowAffinity)}
          </Button>
        }
      />
    </TitleCard>
  );
}
