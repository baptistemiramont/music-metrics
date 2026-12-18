import { CircularProgress, TextField } from "@mui/material";
import { useEffect, useState } from "react";

import LoadingButton from "../../../components/LoadingButton";
import Text from "../../../components/Text";
import TitleCard from "../../../components/TitleCard";
import {
  RequestCounts,
  RequestSource,
  SpotifyRequests as Requests,
} from "../../../services/apis/admin";
import { api } from "../../../services/apis/api";
import { DateFormatter } from "../../../services/date";
import { formatNumber } from "../../../services/numbers";
import { alertMessage } from "../../../services/redux/modules/message/reducer";
import { useAppDispatch } from "../../../services/redux/tools";
import { sharedTexts } from "../../../services/sharedTexts";
import SpotifyLimits from "../SpotifyLimits";
import { texts } from "../texts";

import s from "./index.module.css";

// The server refuses less: below, the imports would resume to stop at once
const MIN_REQUEST_BUDGET = 500;

const SOURCES: RequestSource[] = [
  "listens",
  "imports",
  "isrc",
  "tracklists",
  "logins",
  "other",
];
const WINDOWS: (keyof RequestCounts)[] = ["hour", "day", "week"];

const fetchSpotifyRequests = async () => (await api.spotifyRequests()).data;

// The requests the instance sent Spotify by source and its request budget,
// then the limits they met, from a single load
export default function SpotifyRequests() {
  const dispatch = useAppDispatch();
  const [requests, setRequests] = useState<Requests | null>(null);
  const [budget, setBudget] = useState("");
  const [saving, setSaving] = useState(false);
  const t = texts().spotifyRequests;

  useEffect(() => {
    fetchSpotifyRequests()
      .then((fetched) => {
        setRequests(fetched);
        setBudget(fetched.budget.budget.toString());
      })
      .catch((e) => {
        console.error(e);
        dispatch(
          alertMessage({
            level: "error",
            message: texts().spotifyRequests.loadFailed,
          }),
        );
      });
  }, [dispatch]);

  if (!requests) {
    return (
      <>
        <TitleCard title={t.title}>
          <CircularProgress />
        </TitleCard>
        <SpotifyLimits limits={null} />
      </>
    );
  }

  const newBudget = Number(budget);
  const tooLow = !Number.isInteger(newBudget) || newBudget < MIN_REQUEST_BUDGET;

  const save = async () => {
    setSaving(true);
    try {
      await api.setGlobalPreferences({ requestBudget: newBudget });
      setRequests(await fetchSpotifyRequests());
      dispatch(alertMessage({ level: "success", message: t.saved(newBudget) }));
    } catch (e) {
      console.error(e);
      dispatch(alertMessage({ level: "error", message: t.notSaved }));
    }
    setSaving(false);
  };

  const { used, freedAt } = requests.budget;
  const usedUp = used >= requests.budget.budget && freedAt;

  return (
    <>
      <TitleCard title={t.title}>
        <Text element="div" size="normal" greyed className={s.explain}>
          {t.explain}
        </Text>
        <table className={s.table}>
          <thead>
            <tr>
              <th />
              {WINDOWS.map((window) => (
                <th key={window}>
                  <Text size="normal" greyed>
                    {t[window]}
                  </Text>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {SOURCES.map((source) => (
              <tr key={source}>
                <th>
                  <Text size="normal">{t.sources[source]}</Text>
                </th>
                {WINDOWS.map((window) => (
                  <td key={window}>
                    <Text size="normal">
                      {formatNumber(requests.sources[source][window])}
                    </Text>
                  </td>
                ))}
              </tr>
            ))}
            <tr className={s.total}>
              <th>
                <Text element="strong" size="normal">
                  {t.total}
                </Text>
              </th>
              {WINDOWS.map((window) => (
                <td key={window}>
                  <Text element="strong" size="normal">
                    {formatNumber(requests.total[window])}
                  </Text>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
        <Text element="h3" size="big" className={s.subtitle}>
          {t.budget}
        </Text>
        <Text element="div" size="normal" greyed className={s.explain}>
          {t.budgetExplain}
        </Text>
        <Text element="div" size="normal">
          {t.used(used, requests.budget.budget)}
        </Text>
        {usedUp && (
          <Text element="div" size="normal" className={s.warning}>
            {t.freedAt(
              DateFormatter.toMinuteHourDayMonthYear(new Date(freedAt)),
            )}
          </Text>
        )}
        <div className={s.budget}>
          <TextField
            size="small"
            type="number"
            label={t.budgetLabel}
            value={budget}
            onChange={(ev) => setBudget(ev.target.value)}
            error={tooLow}
            helperText={tooLow ? t.tooLow(MIN_REQUEST_BUDGET) : undefined}
            slotProps={{ htmlInput: { min: MIN_REQUEST_BUDGET, step: 100 } }}
          />
          <LoadingButton
            loading={saving}
            disabled={tooLow || newBudget === requests.budget.budget}
            onClick={save}>
            {sharedTexts().save}
          </LoadingButton>
        </div>
      </TitleCard>
      <SpotifyLimits limits={requests.limits} />
    </>
  );
}
