import { Button, Skeleton } from "@mui/material";
import Text from "../../components/Text";
import TitleCard from "../../components/TitleCard";
import { CountedList } from "../../services/apis/discoveries";
import { formatNumber } from "../../services/numbers";
import { ListState, SHOWN } from "./useList";
import s from "./index.module.css";

interface ListCardProps<Item> {
  title: string;
  info: string;
  // Told when the period has none
  empty: string;
  state: ListState<CountedList<Item>>;
  row: (item: Item, place: number) => React.ReactNode;
}

// A list of the period, its first items and all of them on demand
export default function ListCard<Item>({
  title,
  info,
  empty,
  state: { list, all, loadingAll, showAll },
  row,
}: ListCardProps<Item>) {
  return (
    <TitleCard title={title} info={info} className={s.card}>
      {list === null ? (
        <ol className={s.list}>
          {Array.from({ length: SHOWN }, (_, i) => (
            <Skeleton key={i} height={48} />
          ))}
        </ol>
      ) : list.count === 0 ? (
        <Text size="normal" greyed>
          {empty}
        </Text>
      ) : (
        <>
          <ol className={s.list}>
            {list.items.map((item, i) => row(item, i + 1))}
          </ol>
          {((!all && list.items.length < list.count) || loadingAll) && (
            <Button
              className={s.showAll}
              color="inherit"
              disabled={all}
              onClick={showAll}>
              {loadingAll ? "Loading" : `Show all ${formatNumber(list.count)}`}
            </Button>
          )}
        </>
      )}
    </TitleCard>
  );
}
