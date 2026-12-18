import { CircularProgress } from "@mui/material";

import Text from "../../../components/Text";
import TitleCard from "../../../components/TitleCard";
import { SpotifyLimit } from "../../../services/apis/admin";
import { DateFormatter } from "../../../services/date";
import { texts } from "../texts";

import s from "./index.module.css";

const timeOf = (date: string) =>
  DateFormatter.toMinuteHourDayMonthYear(new Date(date));

// What a limit made the requests do
function consequenceOf(limit: SpotifyLimit) {
  const t = texts().spotifyLimits;
  if (limit.kind === "quota") {
    return t.quota(timeOf(limit.until));
  }
  return t.rateLimited(
    limit.count,
    t.seconds(Math.round((limit.retryAfterMs ?? 0) / 1000)),
  );
}

// The rate limits and the quotas Spotify answered over the last 7 days,
// loaded with the requests
export default function SpotifyLimits({
  limits,
}: {
  limits: SpotifyLimit[] | null;
}) {
  const t = texts().spotifyLimits;
  const sources = texts().spotifyRequests.sources;

  if (!limits) {
    return (
      <TitleCard title={t.title}>
        <CircularProgress />
      </TitleCard>
    );
  }

  return (
    <TitleCard title={t.title}>
      <Text element="div" size="normal" greyed className={s.explain}>
        {t.explain}
      </Text>
      {limits.length === 0 && (
        <Text element="div" size="normal">
          {t.none}
        </Text>
      )}
      <div className={s.limits}>
        {limits.map((limit) => (
          <div
            key={`${limit.kind}-${limit.source}-${limit.endpoint}-${limit.at}`}
            className={s.limit}>
            <Text element="div" size="normal">
              {consequenceOf(limit)}
            </Text>
            <Text element="div" size="normal" greyed>
              {t.lastMet(timeOf(limit.lastAt), sources[limit.source])}
            </Text>
            <Text element="div" size="normal" greyed className={s.endpoint}>
              {limit.endpoint}
            </Text>
          </div>
        ))}
      </div>
    </TitleCard>
  );
}
