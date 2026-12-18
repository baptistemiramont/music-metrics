import { MenuItem, Select } from "@mui/material";
import { useState } from "react";
import { useSelector } from "react-redux";
import { api } from "../../../services/apis/api";
import { useAPI } from "../../../services/hooks/hooks";
import { selectRawIntervalDetail } from "../../../services/redux/modules/user/selector";
import { UnboxPromise } from "../../../services/types";
import ChartCard from "../../ChartCard";
import StackedBar from "../../charts/StackedBar";
import { StackedBarProps } from "../../charts/StackedBar/StackedBar";
import Tooltip from "../../Tooltip";
import SeriesValue from "../../Tooltip/SeriesValue";
import LoadingImplementedChart from "../LoadingImplementedChart";
import { ImplementedChartProps } from "../types";
import { DateFormatter } from "../../../services/date";
import { formatPercent } from "../../../services/numbers";
import { texts } from "../texts";

interface BestOfHourProps extends ImplementedChartProps {}

// The items the chart ranks, in the order of its menu
const ELEMENTS = ["artists", "albums", "tracks"] as const;
type Element = (typeof ELEMENTS)[number];

const elementToCall = {
  artists: api.getBestArtistsOfHour,
  albums: api.getBestAlbumsOfHour,
  tracks: api.getBestSongsOfHour,
} as const;

function getElementName(
  result: UnboxPromise<
    ReturnType<(typeof elementToCall)[Element]>
  >["data"][number],
  id: string,
) {
  return result.full_items[id]?.name;
}

function getElementData(
  result: UnboxPromise<ReturnType<(typeof elementToCall)[Element]>>["data"],
  index: number,
) {
  const foundIndex = result.findIndex((r) => r.hour === index);
  if (foundIndex === -1) {
    return { x: index };
  }
  const found = result[foundIndex];

  if (!found) {
    return { x: index };
  }

  const { total } = found;

  return found.items.reduce<StackedBarProps["data"][number]>(
    (acc, curr) => {
      acc[curr.itemId] = Math.floor((curr.total / total) * 1000) / 10;
      return acc;
    },
    { x: index },
  );
}

export default function BestOfHour({ className }: BestOfHourProps) {
  const { interval } = useSelector(selectRawIntervalDetail);
  const [element, setElement] = useState<Element>("artists");
  const result = useAPI(elementToCall[element], interval.start, interval.end);

  const data = (() => {
    if (!result) {
      return [];
    }
    return Array.from(Array(24).keys()).map((index) =>
      getElementData(result, index),
    );
  })();

  const t = texts().bestOfHour;

  const tooltipTitle = ({ x }: any) =>
    t.tooltip(element, DateFormatter.fromNumberToHour(x));

  const tooltipValue = (payload: any, value: any, root: any) => {
    const foundIndex = result?.findIndex((r) => r.hour === payload.x);
    if (!result || foundIndex === undefined || foundIndex === -1) {
      return null;
    }
    const found = result[foundIndex];
    if (!found) {
      return null;
    }
    return (
      <SeriesValue
        color={root.color}
        name={getElementName(found, root.dataKey.toString())}
        value={formatPercent(value)}
      />
    );
  };

  if (!result) {
    return (
      <LoadingImplementedChart title={t.title(element)} className={className} />
    );
  }

  return (
    <ChartCard
      title={t.title(element)}
      right={
        <Select
          size="small"
          value={element}
          onChange={(ev) => setElement(ev.target.value as Element)}>
          {ELEMENTS.map((elem) => (
            <MenuItem key={elem} value={elem}>
              {t.elements[elem]}
            </MenuItem>
          ))}
        </Select>
      }
      className={className}>
      <StackedBar
        data={data}
        xFormat={DateFormatter.fromNumberToHour}
        yFormat={formatPercent}
        customTooltip={<Tooltip title={tooltipTitle} value={tooltipValue} />}
      />
    </ChartCard>
  );
}
