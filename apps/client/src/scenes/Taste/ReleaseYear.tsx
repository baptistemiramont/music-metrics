import { Close } from "@mui/icons-material";
import { IconButton } from "@mui/material";
import { useSelector } from "react-redux";
import { LoadingList, ShowAll, useUnfolding } from "../../components/ListCard";
import Text from "../../components/Text";
import TitleCard from "../../components/TitleCard";
import { api } from "../../services/apis/api";
import { ReleaseYearList } from "../../services/apis/taste";
import { useAPI } from "../../services/hooks/hooks";
import { selectRawIntervalDetail } from "../../services/redux/modules/user/selector";
import { Measure } from "../../services/timeline";
import Row, { itemOf } from "../Recap/Row";
import { texts } from "./texts";
import s from "./index.module.css";

const LISTS: ReleaseYearList[] = ["songs", "albums"];
// The items of a list shown at first
const SHOWN = 5;

interface YearListProps {
  year: number;
  listed: ReleaseYearList;
  measure: Measure;
}

// The songs or the albums of a release year the most listened to over the
// period, all of them on demand
function YearList({ year, listed, measure }: YearListProps) {
  const t = texts();
  const { interval } = useSelector(selectRawIntervalDetail);
  const first = useAPI(
    api.getReleaseYearList,
    interval.start,
    interval.end,
    String(year),
    listed,
    SHOWN,
  );
  const state = useUnfolding(
    first,
    api.getReleaseYearList,
    interval.start,
    interval.end,
    String(year),
    listed,
  );
  const items = state.list?.items;

  return (
    <section>
      <Text element="h4" size="normal" className={s.yearListTitle}>
        {t.releaseYear[listed]}
      </Text>
      {items === undefined ? (
        <LoadingList rows={SHOWN} />
      ) : items.length === 0 ? (
        <Text size="normal" greyed>
          {t.releaseYear.empty[listed]}
        </Text>
      ) : (
        <ol className={s.list}>
          {items.map((item, index) => {
            const shown = itemOf(listed, item);
            return (
              <Row
                key={item.id}
                place={index + 1}
                images={shown.images}
                name={shown.name}
                detail={shown.detail}
                value={t.releaseYear.value(item, measure)}
              />
            );
          })}
        </ol>
      )}
      <ShowAll state={state} />
    </section>
  );
}

interface ReleaseYearProps {
  year: number;
  measure: Measure;
  onClose: () => void;
}

// A release year opened from its bar: its songs and its albums listened to
// over the period
export default function ReleaseYear({
  year,
  measure,
  onClose,
}: ReleaseYearProps) {
  const t = texts().releaseYear;

  return (
    <TitleCard
      title={t.title(year)}
      right={
        <IconButton size="small" aria-label={t.close} onClick={onClose}>
          <Close fontSize="small" />
        </IconButton>
      }>
      <div className={s.yearLists}>
        {LISTS.map((listed) => (
          <YearList
            key={`${year} ${listed}`}
            year={year}
            listed={listed}
            measure={measure}
          />
        ))}
      </div>
    </TitleCard>
  );
}
