import { Button } from "@mui/material";
import TitleCard from "../../../components/TitleCard";
import { getSpotifyLogUrl } from "../../../services/tools";
import SettingLine from "../SettingLine";
import { texts } from "../texts";

export default function RelogToSpotify() {
  const t = texts().relog;

  return (
    <TitleCard title={t.title}>
      <SettingLine
        left={t.line}
        right={<Button href={getSpotifyLogUrl()}>{t.relog}</Button>}
      />
    </TitleCard>
  );
}
