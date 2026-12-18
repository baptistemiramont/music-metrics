import { Button } from "@mui/material";
import Text from "../../../components/Text";
import TitleCard from "../../../components/TitleCard";
import { changeRegistrations } from "../../../services/redux/modules/settings/thunk";
import { useAppDispatch } from "../../../services/redux/tools";
import { GlobalPreferences } from "../../../services/types";
import SettingLine from "../SettingLine";
import { texts } from "../texts";

interface AllowRegistrationProps {
  settings: GlobalPreferences;
}

export default function AllowRegistration({
  settings,
}: AllowRegistrationProps) {
  const dispatch = useAppDispatch();
  const t = texts();

  const allowRegistration = () => {
    if (!settings) {
      return;
    }
    dispatch(changeRegistrations(!settings.allowRegistrations));
  };

  return (
    <TitleCard title={t.allowRegistration.title}>
      <SettingLine
        left={<Text size="normal">{t.allowRegistration.line}</Text>}
        right={
          <Button onClick={allowRegistration}>
            {t.yesNo(settings.allowRegistrations)}
          </Button>
        }
      />
    </TitleCard>
  );
}
