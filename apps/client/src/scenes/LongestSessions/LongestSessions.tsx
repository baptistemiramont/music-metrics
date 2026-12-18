import { useSelector } from "react-redux";
import Header from "../../components/Header";
import { api } from "../../services/apis/api";
import { useAPI } from "../../services/hooks/hooks";
import { selectRawIntervalDetail } from "../../services/redux/modules/user/selector";
import Text from "../../components/Text";
import TitleCard from "../../components/TitleCard";
import Loader from "../../components/Loader";
import { sharedTexts } from "../../services/sharedTexts";
import { texts } from "./texts";
import s from "./index.module.css";
import LongestSession from "./LongestSession/LongestSession";

export default function LongestSessions() {
  const { interval } = useSelector(selectRawIntervalDetail);
  const result = useAPI(api.getLongestSessions, interval.start, interval.end);

  const validResults = result?.filter(
    (res) => res.distanceToLast.distance.length >= 1,
  );

  const hasValidSessions = validResults && validResults.length > 0;
  const t = texts().longestSessions;

  return (
    <div>
      <Header
        title={sharedTexts().pages.longestSessions}
        subtitle={t.subtitle}
      />
      <div className={s.content}>
        {!result && <Loader className={s.loader} text={t.loading} />}
        {result && !hasValidSessions && <Text size="normal">{t.none}</Text>}
        {hasValidSessions && (
          <TitleCard title={t.title}>
            {validResults.map((r) => (
              <LongestSession
                key={r.distanceToLast.distance.map((e) => e.info._id).join(",")}
                tracks={r.distanceToLast.distance.map((e) => e.info)}
                fullTracks={r.full_tracks}
              />
            ))}
          </TitleCard>
        )}
      </div>
    </div>
  );
}
