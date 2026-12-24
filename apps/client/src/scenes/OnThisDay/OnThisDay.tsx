import { Link } from "@mui/material";
import clsx from "clsx";
import { useSelector } from "react-redux";
import { useRowLink } from "../../components/Grid";
import Header from "../../components/Header";
import IdealImage from "../../components/IdealImage";
import InlineArtist from "../../components/InlineArtist";
import InlineTrack from "../../components/InlineTrack";
import { LoadingList } from "../../components/ListCard";
import SongsToPlaylist from "../../components/SongsToPlaylist";
import Text from "../../components/Text";
import TitleCard from "../../components/TitleCard";
import { api } from "../../services/apis/api";
import { YearOnThisDay } from "../../services/apis/onThisDay";
import { useAPI } from "../../services/hooks/hooks";
import { useOpenDay } from "../../services/hooks/useOpenDay";
import { pageOf } from "../../services/localFiles";
import { selectStatMeasurement } from "../../services/redux/modules/user/selector";
import { sharedTexts } from "../../services/sharedTexts";
import { formatDay, formatLongDate } from "../../services/statsDays";
import { Measure } from "../../services/timeline";
import { rankedValue } from "../Recap/texts";
import { texts } from "./texts";
import s from "./index.module.css";

const yearOf = (day: string) => Number(day.slice(0, 4));

interface YearRowProps {
  year: YearOnThisDay;
  yearsAgo: number;
  measure: Measure;
  openDay: (day: string) => void;
}

// An earlier year on today's date: when, the song listened the most that day,
// what it got and what the day got. The row opens the song, its date the tops
// of the day.
function YearRow({ year, yearsAgo, measure, openDay }: YearRowProps) {
  const rowLink = useRowLink();
  const { day, song } = year;
  const link = rowLink(pageOf("song", song.track));
  const date = formatLongDate(day);
  const t = texts();

  return (
    <li>
      <div className={clsx(s.year, link.className)} onClick={link.onClick}>
        <div className={s.cover}>
          <IdealImage images={song.album.images} size={64} />
        </div>
        <div className={s.names}>
          <Text size="small" greyed element="div">
            {t.yearsAgo(yearsAgo)}
            <Link
              component="button"
              color="inherit"
              className={s.date}
              aria-label={t.openDay(date)}
              onClick={() => openDay(day)}>
              {date}
            </Link>
          </Text>
          <InlineTrack track={song.track} size="normal" element="div" />
          <InlineArtist
            artist={song.artist}
            size="small"
            greyed
            element="div"
          />
        </div>
        <div className={s.counts}>
          <Text size="normal" element="div">
            {rankedValue(measure, song.listens, song.durationMs)}
          </Text>
          <Text size="small" greyed element="div">
            {t.ofDay(rankedValue(measure, year.listens, year.durationMs))}
          </Text>
        </div>
      </div>
    </li>
  );
}

// Today's date in each earlier year, with the song listened the most that day
export default function OnThisDay() {
  const onThisDay = useAPI(api.getOnThisDay);
  const measure = useSelector(selectStatMeasurement);
  const open = useOpenDay();
  const t = texts();
  const { pages } = sharedTexts();
  // Today's date as the server tells it, of the time zone of the statistics
  const todayShown = onThisDay ? formatDay(onThisDay.today) : "";

  return (
    <div>
      <Header
        title={pages.onThisDay}
        tinyTitle={pages.onThisDay}
        subtitle={onThisDay ? t.subtitle(todayShown) : ""}
        hideInterval
      />
      <div className={s.content}>
        <TitleCard title={onThisDay ? t.title(todayShown) : pages.onThisDay}>
          {onThisDay === null ? (
            <LoadingList rows={4} />
          ) : onThisDay.years.length === 0 ? (
            <Text size="normal" greyed>
              {t.empty(todayShown)}
            </Text>
          ) : (
            <>
              <ol className={s.years}>
                {onThisDay.years.map((year) => (
                  <YearRow
                    key={year.day}
                    year={year}
                    yearsAgo={yearOf(onThisDay.today) - yearOf(year.day)}
                    measure={measure}
                    openDay={(day) => open(onThisDay.timezone, day)}
                  />
                ))}
              </ol>
              <SongsToPlaylist
                name={`${pages.onThisDay}, ${todayShown}`}
                songs={() => onThisDay.years.map(({ song }) => song)}
              />
            </>
          )}
        </TitleCard>
      </div>
    </div>
  );
}
