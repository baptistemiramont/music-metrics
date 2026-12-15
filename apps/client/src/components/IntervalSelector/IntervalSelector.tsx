import { CalendarMonthOutlined, Check } from "@mui/icons-material";
import { Button, Divider, MenuItem, Select } from "@mui/material";
import { useState } from "react";
import clsx from "clsx";
import { useSelector } from "react-redux";
import { endOfDay, startOfDay } from "date-fns";
import {
  DateFormatter,
  getAppropriateTimesplitFromRange,
} from "../../services/date";
import { useMobile } from "../../services/hooks/hooks";
import {
  allIntervals,
  getAllIndexFromIntervalDetail,
  getRawIntervalDetail,
  IntervalDetail,
} from "../../services/intervals";
import { selectUser } from "../../services/redux/modules/user/selector";
import Dialog from "../Dialog";
import s from "./index.module.css";
import RangePicker from "./RangePicker";
import { Range } from "./RangePicker/RangePicker";

const CUSTOM_INDEX = -1;

interface IntervalSelectorProps {
  value: IntervalDetail;
  onChange: (newDetails: IntervalDetail) => void;
  forceTiny?: boolean;
  /** Several users are compared, who did not all start together */
  severalUsers?: boolean;
}

export function IntervalSelector({
  value,
  onChange,
  forceTiny,
  severalUsers,
}: IntervalSelectorProps) {
  const isTiny = useMobile()[0] || forceTiny;
  const user = useSelector(selectUser);
  const [open, setOpen] = useState(false);
  const [customIntervalDate, setCustomIntervalDate] = useState<Range>([
    undefined,
    undefined,
  ]);

  const existingInterval = getAllIndexFromIntervalDetail(value);
  const isCustom = existingInterval === CUSTOM_INDEX;

  const getRange = (detail: IntervalDetail) => {
    if (detail.type === "userbased" && severalUsers) {
      return null;
    }
    const { start, end } = getRawIntervalDetail(
      detail,
      user ?? undefined,
    ).interval;
    if (detail.type === "userbased") {
      return `since ${DateFormatter.toShortMonthStringYear(start)}`;
    }
    return DateFormatter.toShortRange(start, end);
  };

  const name = isCustom ? getRange(value) : value.name;

  const internOnChange = (index: number) => {
    const interval = allIntervals[index];
    if (interval) {
      onChange(interval);
    }
  };

  const goodRange = Boolean(customIntervalDate[0] && customIntervalDate[1]);

  const setCustom = () => {
    const [start, end] = customIntervalDate;
    if (!start || !end) {
      return;
    }
    onChange({
      type: "custom",
      name: "custom",
      interval: {
        start: startOfDay(start),
        end: endOfDay(end),
        timesplit: getAppropriateTimesplitFromRange(start, end),
      },
    });
    setOpen(false);
  };

  return (
    <>
      <Select
        className={clsx(s.select, { [s.tiny]: isTiny })}
        value={existingInterval}
        onChange={(ev) => internOnChange(ev.target.value as number)}
        SelectDisplayProps={{ "aria-label": `Period, ${name}` }}
        renderValue={() => (
          <span className={s.value}>
            {!isTiny && <CalendarMonthOutlined className={s.calendar} />}
            <span className={s.name}>{name}</span>
            {!isTiny && !isCustom && (
              <span className={clsx("number", s.range)}>{getRange(value)}</span>
            )}
          </span>
        )}
        MenuProps={{
          anchorOrigin: { vertical: "bottom", horizontal: "right" },
          transformOrigin: { vertical: "top", horizontal: "right" },
          slotProps: { paper: { className: s.menu } },
        }}>
        {allIntervals.map((inter, index) => (
          <MenuItem key={inter.name} value={index} className={s.item}>
            <Check
              className={clsx(s.check, {
                [s.checked]: index === existingInterval,
              })}
            />
            {inter.name}
            <span className={clsx("number", s.range)}>{getRange(inter)}</span>
          </MenuItem>
        ))}
        <Divider className={s.divider} />
        <MenuItem
          value={CUSTOM_INDEX}
          className={s.item}
          onClick={() => setOpen(true)}>
          <CalendarMonthOutlined className={s.calendar} />
          Choose dates
        </MenuItem>
      </Select>
      <Dialog
        title="Custom date range"
        open={open}
        onClose={() => setOpen(false)}>
        <div className={s.dialogcontent}>
          <RangePicker
            value={customIntervalDate}
            onChange={setCustomIntervalDate}
          />
          <Button variant="contained" onClick={setCustom} disabled={!goodRange}>
            Apply
          </Button>
        </div>
      </Dialog>
    </>
  );
}
