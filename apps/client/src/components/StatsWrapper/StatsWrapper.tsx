import { CircularProgress } from "@mui/material";
import { ReactNode } from "react";
import { NeverListened } from "@music-metrics/contract";
import { useParams } from "react-router-dom";
import { usePageAPI } from "../../services/hooks/hooks";
import FullscreenCentered from "../FullscreenCentered";
import PageFailure from "../PageFailure";
import Text from "../Text";
import { texts } from "./texts";

interface StatsWrapperProps<S extends object> {
  getStats: (id: string) => Promise<{ data: S | NeverListened }>;
  size: "normal" | "big";
  neverListenedMessage: string;
  children: (stats: S, id: string) => ReactNode;
}

// The stats page of the item whose id is in the URL, once its stats are in.
export default function StatsWrapper<S extends object>({
  getStats,
  size,
  neverListenedMessage,
  children,
}: StatsWrapperProps<S>) {
  const params = useParams();
  const { data: stats, failure } = usePageAPI(getStats, params.id || "");

  if (failure) {
    return <PageFailure missing={failure.missing} />;
  }

  if (stats === null) {
    return (
      <FullscreenCentered>
        <CircularProgress />
        <div>
          <Text element="h3" size={size}>
            {texts().loading}
          </Text>
        </div>
      </FullscreenCentered>
    );
  }

  if ("code" in stats || !params.id) {
    return (
      <FullscreenCentered>
        <Text element="h3" size={size}>
          {neverListenedMessage}
        </Text>
      </FullscreenCentered>
    );
  }

  return children(stats, params.id);
}
