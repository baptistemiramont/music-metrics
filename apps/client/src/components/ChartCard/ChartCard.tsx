import { Ref } from "react";
import { Paper } from "@mui/material";
import clsx from "clsx";
import { ITooltip } from "../iTooltip/iTooltip";
import Text from "../Text";
import s from "./index.module.css";

interface ChartCardProps {
  ref?: Ref<HTMLDivElement>;
  className?: string;
  title: string;
  info?: React.ReactNode;
  right?: React.ReactNode;
  children: React.ReactNode;
}

function ChartCard({
  ref,
  className,
  title,
  info,
  right,
  children,
}: ChartCardProps) {
  return (
    <Paper ref={ref} className={clsx(s.root, className)}>
      <div className={s.title}>
        <div className={s.left}>
          <Text element="h3" size="normal">
            {title}
          </Text>
          <ITooltip content={info} />
        </div>
        {right}
      </div>
      <div className={s.content}>{children}</div>
    </Paper>
  );
}

export default ChartCard;
