import { PureComponent, useState } from "react";
import { useSelector } from "react-redux";
import { Tooltip as MuiTooltip } from "@mui/material";
import { Link } from "react-router-dom";
import { Artist } from "@music-metrics/contract";
import { api } from "../../../services/apis/api";
import { useAPI } from "../../../services/hooks/hooks";
import Bar from "../../charts/Bar";
import { ImplementedChartProps } from "../types";
import ChartCard from "../../ChartCard";
import { getAtLeastImage } from "../../../services/tools";
import LoadingImplementedChart from "../LoadingImplementedChart";
import { selectRawIntervalDetail } from "../../../services/redux/modules/user/selector";
import ChartValue from "../../ChartCard/ChartValue";
import { useHighlight } from "../../charts/useHighlight";
import { formatCompactNumber } from "../../../services/numbers";
import { texts } from "../texts";

interface BestArtistsBarProps extends ImplementedChartProps {}

// The best artists of the period the chart shows.
const ARTISTS_SHOWN = 20;
// The width each bar takes in the card
const BAR_WIDTH = 50;
const svgImgSize = 32;
class ImageAxisTick extends PureComponent<{
  x: number;
  y: number;
  payload: { index: number };
  artists: Artist[];
}> {
  render() {
    const { x, y, payload, artists } = this.props;

    const artist = artists[payload.index];

    if (!artist) {
      return null;
    }

    return (
      <Link to={`/artist/${artist.id}`}>
        <MuiTooltip title={artist.name}>
          <g transform={`translate(${x - svgImgSize / 2},${y})`}>
            <clipPath id="yoyo">
              <circle
                r={svgImgSize / 2}
                cx={svgImgSize / 2}
                cy={svgImgSize / 2}
              />
            </clipPath>
            <image
              width={svgImgSize}
              height={svgImgSize}
              href={getAtLeastImage(artist.images, svgImgSize)}
              clipPath="url(#yoyo)"
            />
          </g>
        </MuiTooltip>
      </Link>
    );
  }
}

export default function BestArtistsBar({ className }: BestArtistsBarProps) {
  const { interval } = useSelector(selectRawIntervalDetail);
  const [displayNb, setDisplayNb] = useState(10);
  const result = useAPI(
    api.getBestArtists,
    interval.start,
    interval.end,
    ARTISTS_SHOWN,
    0,
  );

  // As many bars as the card holds, counted once it shows, after the artists
  // arrive, and again whenever its width changes
  const observeCardWidth = (card: HTMLDivElement | null) => {
    if (!card) {
      return undefined;
    }
    const observer = new ResizeObserver(() =>
      setDisplayNb(Math.floor(card.clientWidth / BAR_WIDTH)),
    );
    observer.observe(card);
    return () => observer.disconnect();
  };

  const data =
    result?.slice(0, displayNb).map((r, k) => ({ x: k, y: r.count })) ?? [];

  const { highlighted, onHover } = useHighlight(data);
  const t = texts().bestArtistsBar;

  if (!result) {
    return <LoadingImplementedChart title={t.title} className={className} />;
  }

  return (
    <ChartCard
      ref={observeCardWidth}
      title={t.title}
      className={className}
      right={
        highlighted && (
          <ChartValue
            label={result[highlighted.x]?.artist.name ?? ""}
            value={t.songs(highlighted.y)}
          />
        )
      }>
      <Bar
        data={data}
        yFormat={formatCompactNumber}
        highlighted={highlighted}
        onHover={onHover}
        // @ts-expect-error this is fine
        customXTick={<ImageAxisTick artists={result.map((r) => r.artist)} />}
      />
    </ChartCard>
  );
}
