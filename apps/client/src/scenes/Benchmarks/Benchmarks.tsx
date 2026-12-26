import { useSelector } from "react-redux";
import {
  Button,
  IconButton,
  Table,
  TableCell,
  TableHead,
  TableRow,
} from "@mui/material";
import { PlayArrow } from "@mui/icons-material";
import { ReactNode, useState } from "react";
import { Timesplit } from "@music-metrics/contract";
import Header from "../../components/Header";
import {
  selectRawIntervalDetail,
  selectUser,
} from "../../services/redux/modules/user/selector";
import { api } from "../../services/apis/api";
import TitleCard from "../../components/TitleCard";
import Text from "../../components/Text";
import { texts } from "./texts";

type RequestId = keyof ReturnType<typeof texts>["requests"];

interface Request<T> {
  id: RequestId;
  prepare?: () => Promise<T>;
  request: (prepared: T) => Promise<any>;
}

const NOT_FINISHED_REQUEST = -1;
const FAILED_REQUEST = -2;

export default function Benchmarks() {
  const { interval } = useSelector(selectRawIntervalDetail);

  const [elapsedTime, setElapsedTime] = useState<Record<string, number>>({});

  const user = useSelector(selectUser);
  const t = texts();

  if (!user) {
    return null;
  }

  const NB = 30;
  const OFFSET = 0;

  const requests = [
    {
      id: "tracks",
      request: () => api.getTracks(interval.start, interval.end, 20, OFFSET),
    },
    {
      id: "mostListened",
      request: () =>
        api.mostListened(interval.start, interval.end, Timesplit.all),
    },
    {
      id: "mostListenedArtists",
      request: () =>
        api.mostListenedArtist(interval.start, interval.end, Timesplit.all),
    },
    {
      id: "songsPer",
      request: () => api.songsPer(interval.start, interval.end, Timesplit.all),
    },
    {
      id: "timePer",
      request: () => api.timePer(interval.start, interval.end, Timesplit.all),
    },
    {
      id: "featRatio",
      request: () => api.featRatio(interval.start, interval.end, Timesplit.all),
    },
    {
      id: "albumDateRatio",
      request: () =>
        api.albumDateRatio(interval.start, interval.end, Timesplit.all),
    },
    {
      id: "differentArtistsPer",
      request: () =>
        api.differentArtistsPer(interval.start, interval.end, Timesplit.all),
    },
    {
      id: "timePerHourOfDay",
      request: () => api.timePerHourOfDay(interval.start, interval.end),
    },
    {
      id: "bestSongs",
      request: () => api.getBestSongs(interval.start, interval.end, NB, OFFSET),
    },
    {
      id: "bestArtists",
      request: () =>
        api.getBestArtists(interval.start, interval.end, NB, OFFSET),
    },
    {
      id: "bestAlbums",
      request: () =>
        api.getBestAlbums(interval.start, interval.end, NB, OFFSET),
    },
    {
      id: "bestSongsOfHour",
      request: () => api.getBestSongsOfHour(interval.start, interval.end),
    },
    {
      id: "bestAlbumsOfHour",
      request: () => api.getBestAlbumsOfHour(interval.start, interval.end),
    },
    {
      id: "bestArtistsOfHour",
      request: () => api.getBestArtistsOfHour(interval.start, interval.end),
    },
    {
      id: "longestSessions",
      request: () => api.getLongestSessions(interval.start, interval.end),
    },
    {
      id: "artistPage",
      prepare: async () => {
        const { data: bestArtists } = await api.getBestArtists(
          interval.start,
          interval.end,
          1,
          0,
        );
        const [bestArtist] = bestArtists;
        return bestArtist?.artist.id;
      },
      request: async (bestArtistId: string) => api.getArtistStats(bestArtistId),
    },
    {
      id: "albumPage",
      prepare: async () => {
        const { data: bestAlbums } = await api.getBestAlbums(
          interval.start,
          interval.end,
          1,
          0,
        );
        const [bestAlbum] = bestAlbums;
        return bestAlbum?.album.id;
      },
      request: async (bestAlbumId: string) => api.getAlbumStats(bestAlbumId),
    },
    {
      id: "trackPage",
      prepare: async () => {
        const { data: bestTracks } = await api.getBestSongs(
          interval.start,
          interval.end,
          1,
          0,
        );
        const [bestTrack] = bestTracks;
        return bestTrack?.track.id;
      },
      request: async (bestTrackId: string) => api.getTrackStats(bestTrackId),
    },
  ] as const satisfies Request<any>[];

  const run = async (req: Request<any>) => {
    setElapsedTime((prev) => ({ ...prev, [req.id]: NOT_FINISHED_REQUEST }));
    let prepared = undefined;
    if (req.prepare) {
      prepared = await req.prepare();
    }
    if (!prepared && req.prepare) {
      setElapsedTime((prev) => ({ ...prev, [req.id]: FAILED_REQUEST }));
      return;
    }
    const start = Date.now();
    const { data: result } = await req.request(prepared);
    console.log("Result", result);
    const end = Date.now();
    setElapsedTime((prev) => ({ ...prev, [req.id]: end - start }));
  };

  const runAll = async () => {
    // We need to run the requests in sequence to get a more
    // accurate measure of the time it takes to run each request separately.
    for (const req of requests) {
      await run(req);
    }
  };

  return (
    <div>
      <Header title={t.title} subtitle={t.subtitle} />
      <TitleCard
        title={t.title}
        right={
          <Button variant="contained" onClick={runAll}>
            {t.runAll}
          </Button>
        }>
        <Table>
          <TableHead>
            <TableCell>{t.request}</TableCell>
            <TableCell align="right">{t.elapsedTime}</TableCell>
            <TableCell
              padding="none"
              align="right"
              style={{ paddingRight: 24 }}>
              {t.actions}
            </TableCell>
          </TableHead>
          {requests.map((req) => {
            let elapsed: ReactNode;
            const requestTimeElapsed = elapsedTime[req.id];
            if (requestTimeElapsed === NOT_FINISHED_REQUEST) {
              elapsed = <i>{t.loading}</i>;
            } else if (requestTimeElapsed === FAILED_REQUEST) {
              elapsed = <i>{t.failed}</i>;
            } else if (requestTimeElapsed) {
              elapsed = t.milliseconds(requestTimeElapsed);
            }

            return (
              <TableRow key={req.id}>
                <TableCell component="th" scope="row">
                  <Text size="normal">{t.requests[req.id]}</Text>
                </TableCell>
                <TableCell align="right">
                  <Text size="normal">{elapsed}</Text>
                </TableCell>
                <TableCell
                  padding="none"
                  align="right"
                  style={{ paddingRight: 12 }}>
                  <IconButton color="success" onClick={() => run(req)}>
                    <PlayArrow />
                  </IconButton>
                </TableCell>
              </TableRow>
            );
          })}
        </Table>
      </TitleCard>
    </div>
  );
}
