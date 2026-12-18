import { Button, Checkbox, MenuItem, Select } from "@mui/material";
import { useState } from "react";
import { useSelector } from "react-redux";
import { AdminAccount } from "../../../services/redux/modules/admin/reducer";
import { selectAccounts } from "../../../services/redux/modules/admin/selector";
import { CollaborativeMode } from "../../../services/types";
import { selectUser } from "../../../services/redux/modules/user/selector";
import { IntervalSelector } from "../../../components/IntervalSelector";
import Text from "../../../components/Text";
import {
  detailIntervalToQuery,
  IntervalDetail,
  presetIntervals,
} from "../../../services/intervals";
import { useNavigateAndSearch } from "../../../services/hooks/hooks";
import Header from "../../../components/Header";
import { AFFINITY_PREFIX } from "./types";
import s from "./index.module.css";
import { ITooltip } from "../../../components/iTooltip/iTooltip";
import { sharedTexts } from "../../../services/sharedTexts";
import { texts } from "./texts";

export default function Affinity() {
  const navigate = useNavigateAndSearch();
  const user = useSelector(selectUser);
  const [ids, setIds] = useState<Set<string>>(new Set());
  const [mode, setMode] = useState(CollaborativeMode.MINIMA);
  const [statType, setStatType] = useState("songs");
  const [dataInterval, setDataInterval] = useState<IntervalDetail>(
    presetIntervals[1],
  );
  const accounts = useSelector(selectAccounts);
  const { help, modes, affinity: t } = texts();

  const add = (account: AdminAccount) => {
    const newSet = new Set(ids);
    if (newSet.has(account.id)) {
      newSet.delete(account.id);
    } else {
      newSet.add(account.id);
    }
    setIds(newSet);
  };

  const compute = () => {
    navigate(`/collaborative/top/${statType}/${mode}`, {
      ids: Array.from(ids).join(","),
      ...detailIntervalToQuery(dataInterval, AFFINITY_PREFIX),
    });
  };

  const content = (
    <div>
      <p>
        {help.intro}
        <strong>{help.modes}</strong>
        {help.introEnd}
      </p>
      <ul>
        <li>
          <strong>{modes[CollaborativeMode.AVERAGE]}</strong>
          {help.average}
        </li>
        <li>
          <strong>{modes[CollaborativeMode.MINIMA]}</strong>
          {help.minima}
        </li>
      </ul>
      <p>{help.conclusion}</p>
    </div>
  );

  return (
    <div className={s.root}>
      <Header
        hideInterval
        title={
          <div className={s.title}>
            {sharedTexts().pages.affinity} <ITooltip content={content} />
          </div>
        }
        subtitle={t.subtitle}
      />
      <div className={s.content}>
        <div>
          <div className={s.accountselection}>
            <Text element="h2" className={s.section} size="normal">
              {t.users}
            </Text>
            {accounts.map((account) => (
              <button
                type="button"
                key={account.id}
                className={s.account}
                onClick={() => add(account)}>
                <Text size="normal">{account.username}</Text>
                <Checkbox
                  checked={ids.has(account.id) || account.id === user?._id}
                  disabled={account.id === user?._id}
                  disableRipple
                  disableTouchRipple
                  disableFocusRipple
                />
              </button>
            ))}
          </div>
          <div className={s.modeselection}>
            <Text element="h2" className={s.section} size="normal">
              {t.mode}
            </Text>
            <Select
              size="small"
              value={mode}
              onChange={(ev) => setMode(ev.target.value as CollaborativeMode)}>
              <MenuItem value={CollaborativeMode.MINIMA}>
                {modes[CollaborativeMode.MINIMA]}
              </MenuItem>
              <MenuItem value={CollaborativeMode.AVERAGE}>
                {modes[CollaborativeMode.AVERAGE]}
              </MenuItem>
            </Select>
          </div>
          <div className={s.typeselection}>
            <Text element="h2" className={s.section} size="normal">
              {t.type}
            </Text>
            <Select
              size="small"
              value={statType}
              onChange={(ev) => setStatType(ev.target.value)}>
              <MenuItem value="songs">{t.songs}</MenuItem>
              <MenuItem value="albums">{t.albums}</MenuItem>
              <MenuItem value="artists">{t.artists}</MenuItem>
            </Select>
          </div>
          <div className={s.timeselection}>
            <Text element="h2" className={s.section} size="normal">
              {t.interval}
            </Text>
            <IntervalSelector
              forceTiny
              severalUsers
              value={dataInterval}
              onChange={setDataInterval}
            />
          </div>
          <Button
            onClick={compute}
            variant="contained"
            disabled={ids.size === 0}>
            {t.compute}
          </Button>
        </div>
      </div>
    </div>
  );
}
