import { Button, Skeleton } from "@mui/material";
import Text from "../Text";
import TitleCard from "../TitleCard";
import { CountedList } from "../../services/apis/discoveries";
import { sharedTexts } from "../../services/sharedTexts";
import { ListState, SHOWN } from "./useList";
import s from "./index.module.css";

export interface ListCardProps<Item> {
  title: string;
  info?: string;
  // Told when there is none
  empty: string;
  state: ListState<CountedList<Item>>;
  row: (item: Item, place: number) => React.ReactNode;
  // Beside the title, under it when it does not fit
  right?: React.ReactNode;
  // Above the list once it is loaded, or above what tells there is none
  header?: React.ReactNode;
  // Under the list, once it has items
  actions?: React.ReactNode;
}

// The rows shown while a list loads
export function LoadingList({ rows }: { rows: number }) {
  return (
    <ol className={s.list}>
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} height={48} />
      ))}
    </ol>
  );
}

// The button that shows all of a list, while some of it is not shown
export function ShowAll<Item>({
  state: { list, all, loadingAll, showAll },
}: {
  state: ListState<CountedList<Item>>;
}) {
  if (!list || !((!all && list.items.length < list.count) || loadingAll)) {
    return null;
  }
  return (
    <Button
      className={s.showAll}
      color="inherit"
      disabled={all}
      onClick={showAll}>
      {loadingAll ? sharedTexts().loading : sharedTexts().showAll(list.count)}
    </Button>
  );
}

// A list, its first items and all of them on demand
export default function ListCard<Item>({
  title,
  info,
  empty,
  state,
  row,
  right,
  header,
  actions,
}: ListCardProps<Item>) {
  const { list } = state;
  return (
    <TitleCard
      title={title}
      info={info}
      className={s.card}
      right={right}
      wrapRight>
      {list !== null && header}
      {list === null ? (
        <LoadingList rows={SHOWN} />
      ) : list.count === 0 ? (
        <Text size="normal" greyed>
          {empty}
        </Text>
      ) : (
        <>
          <ol className={s.list}>
            {list.items.map((item, i) => row(item, i + 1))}
          </ol>
          <ShowAll state={state} />
          {actions}
        </>
      )}
    </TitleCard>
  );
}
