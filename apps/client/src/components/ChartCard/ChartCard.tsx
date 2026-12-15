import { Ref } from "react";
import { Paper } from "@mui/material";
import clsx from "clsx";
import Text from "../Text";
import s from "./index.module.css";

interface ChartCardProps {
  ref?: Ref<HTMLDivElement>;
  className?: string;
  title: string;
  right?: React.ReactNode;
  children: React.ReactNode;
}

function ChartCard({
  ref,
  className,
  title,
  right,
  children,
}: ChartCardProps) {
  return (
    <Paper
      ref={ref}
      className={clsx(s.root, className)}>
      <div className={s.title}>
        <Text element="h3" size="normal">
          {title}
        </Text>
        {right}
      </div>
      <div className={s.content}>{children}</div>
    </Paper>
  );
}

export default ChartCard;
