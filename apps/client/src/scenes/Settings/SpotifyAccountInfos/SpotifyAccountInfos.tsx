import TitleCard from "../../../components/TitleCard";
import { SpotifyMe } from "../../../services/types";
import SettingLine from "../SettingLine";
import { texts } from "../texts";

interface SpotifyAccountInfosProps {
  spotifyAccount: SpotifyMe;
}

export default function SpotifyAccountInfos({
  spotifyAccount,
}: SpotifyAccountInfosProps) {
  const t = texts().spotifyAccount;

  return (
    <TitleCard title={t.title}>
      <SettingLine left={t.id} right={spotifyAccount.id} />
      <SettingLine left={t.mail} right={spotifyAccount.email} />
      <SettingLine left={t.product} right={spotifyAccount.product} />
    </TitleCard>
  );
}
