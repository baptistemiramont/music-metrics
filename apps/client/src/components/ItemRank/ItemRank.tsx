import { CircularProgress } from "@mui/material";
import clsx from "clsx";
import { ReactNode } from "react";
import { RankResponse } from "@music-metrics/contract";
import Text from "../Text";
import { useAPI, useLoadByIds } from "../../services/hooks/hooks";
import { getRankPlace } from "../../services/rank";
import s from "./index.module.css";
import { texts } from "./texts";

interface ItemRankProps<T extends { id: string }> {
  id: string;
  getRank: (id: string) => Promise<{ data: RankResponse }>;
  getItems: (ids: string[]) => Promise<{ data: T[] }>;
  loadingLabel: string;
  renderItem: (item: T | undefined) => ReactNode;
}

export default function ItemRank<T extends { id: string }>({
  id,
  getRank,
  getItems,
  loadingLabel,
  renderItem,
}: ItemRankProps<T>) {
  const t = texts();
  const rank = useAPI(getRank, id);

  const ids = rank?.results.map((r) => r.id) ?? [];
  const { items, loaded } = useLoadByIds(ids, getItems);

  if (!rank || !loaded) {
    return (
      <div className={s.loading}>
        <CircularProgress size={24} />
        <Text size="normal">{loadingLabel}</Text>
      </div>
    );
  }

  return (
    <div className={s.ranks}>
      {rank.results.map((result, k) => {
        const place = getRankPlace(rank, k);
        return (
          <div
            key={result.id}
            className={clsx(
              s.rank,
              place.before && s.before,
              place.after && s.after,
              place.actual && s.actual,
            )}>
            {t.rank(place.rank)} {renderItem(items[result.id])}
          </div>
        );
      })}
    </div>
  );
}
