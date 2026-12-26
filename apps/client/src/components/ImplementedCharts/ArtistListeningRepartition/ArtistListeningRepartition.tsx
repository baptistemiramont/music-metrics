import { useSelector } from "react-redux";
import {
  ResponsiveContainer,
  AreaChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip as ReTooltip,
  Area,
} from "recharts";
import { Artist, DateId } from "@music-metrics/contract";
import { api } from "../../../services/apis/api";
import { getColor, sortSeriesByWeight } from "../../../services/colors";
import { useAPI } from "../../../services/hooks/hooks";
import { formatPercent } from "../../../services/numbers";
import { selectRawIntervalDetail } from "../../../services/redux/modules/user/selector";
import {
  buildXYDataObjSpread,
  formatXAxisDateTooltip,
  useFormatXAxis,
} from "../../../services/stats";
import ChartCard from "../../ChartCard";
import { axisProps, chartMargin, gridProps } from "../../charts/chartStyle";
import Tooltip from "../../Tooltip";
import SeriesValue from "../../Tooltip/SeriesValue";
import LoadingImplementedChart from "../LoadingImplementedChart";
import { texts } from "../texts";
import { ImplementedChartProps } from "../types";

interface ArtistListeningRepartitionProps extends ImplementedChartProps {}

const formatYAxis = (value: any) => formatPercent(Math.floor(value * 100));

type DataItem = { [otherkeys: string]: number } & { x: number; _id: DateId };

export default function ArtistListeningRepartition({
  className,
}: ArtistListeningRepartitionProps) {
  const { interval } = useSelector(selectRawIntervalDetail);
  const results = useAPI(
    api.mostListenedArtist,
    interval.start,
    interval.end,
    interval.timesplit,
  );

  const resultsWithCount = results?.map((res) => ({
    _id: res._id,
    artists: res.artists.reduce<Record<string, number>>((acc, curr, idx) => {
      acc[curr.id] = res.counts[idx]!;
      return acc;
    }, {}),
  }));

  const allArtists = (() => {
    const all: Record<string, Artist> = {};
    results?.forEach((res) => {
      res.artists.forEach((art) => {
        if (!(art.id in all)) {
          all[art.id] = art;
        }
      });
    });
    return all;
  })();

  const data = (() => {
    if (!resultsWithCount) {
      return [];
    }
    const d = resultsWithCount.map((curr, idx) => {
      const obj: DataItem = { x: idx, _id: curr._id as DateId } as DataItem;
      const total = Object.values(curr.artists).reduce(
        (acc, count) => acc + count,
        0,
      );
      Object.values(allArtists).forEach((art) => {
        obj[art.id] = (curr.artists[art.id] ?? 0) / total;
      });
      return obj;
    }, []);
    return buildXYDataObjSpread(
      d,
      Object.keys(allArtists),
      interval.start,
      interval.end,
      false,
    );
  })();

  const tooltipValue = (_: any, value: any, root: any) => (
    <SeriesValue
      color={root.fill}
      name={allArtists[root.dataKey.toString()]?.name}
      value={formatPercent(Math.floor(value * 1000) / 10)}
    />
  );

  const tooltipSorter = (a: any) => -a.payload[a.dataKey];

  const formatX = useFormatXAxis(data);
  const { title } = texts().artistListeningRepartition;

  if (!results) {
    return <LoadingImplementedChart title={title} className={className} />;
  }

  return (
    <ChartCard title={title} className={className}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={chartMargin}>
          <CartesianGrid {...gridProps} />
          <XAxis
            {...axisProps}
            dataKey="x"
            tickFormatter={formatX}
            padding={{ right: 20 }}
          />
          <YAxis
            {...axisProps}
            domain={[0, 1]}
            ticks={[0, 0.25, 0.5, 0.75, 1]}
            tickFormatter={formatYAxis}
            width="auto"
          />
          <ReTooltip
            content={
              <Tooltip
                title={formatXAxisDateTooltip}
                value={tooltipValue}
                dontShowNullValues
              />
            }
            wrapperStyle={{ zIndex: 1000 }}
            cursor={{ stroke: "var(--text-on-light)", strokeWidth: 1 }}
            itemSorter={tooltipSorter}
          />
          {sortSeriesByWeight(Object.keys(allArtists), data).map(
            (artistId, idx) => (
              <Area
                type="monotone"
                dataKey={artistId}
                key={artistId}
                stackId={-1}
                stroke="var(--background)"
                strokeWidth={1}
                fill={getColor(idx)}
                fillOpacity={1}
              />
            ),
          )}
        </AreaChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
