import ListCard, {
  ListCardProps,
  useShownList,
} from "../../components/ListCard";

// What a list of the recap shows at first
export const FIRST = 5;

type RecapListProps<Item> = Omit<ListCardProps<Item>, "state"> & {
  items: Item[];
};

// A list of the recap as it was counted: its first items, all of them on
// demand
export default function RecapList<Item>({
  items,
  ...card
}: RecapListProps<Item>) {
  return <ListCard {...card} state={useShownList(items, FIRST)} />;
}
