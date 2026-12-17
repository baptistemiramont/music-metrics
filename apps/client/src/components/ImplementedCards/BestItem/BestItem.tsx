import { ReactNode } from "react";
import { Skeleton } from "@mui/material";
import clsx from "clsx";
import { formatNumber } from "../../../services/numbers";
import TitleCard from "../../TitleCard";
import { ImplementedCardProps } from "../types";
import s from "./index.module.css";

interface BestItemProps extends ImplementedCardProps {
  title: string;
  loading: boolean;
  image: string;
  imageAlt: string;
  name: ReactNode;
  subtitle?: ReactNode;
  /** The short label is shown when the card is narrow */
  stats: { label: string; shortLabel: string; value: number }[];
}

export default function BestItem({
  className,
  title,
  loading,
  image,
  imageAlt,
  name,
  subtitle,
  stats,
}: BestItemProps) {
  return (
    <TitleCard
      title={title}
      className={clsx(s.root, className)}
      contentClassName={s.content}
      fade={!loading}>
      <div className={s.item}>
        {loading ? (
          <Skeleton className={s.image} variant="rectangular" />
        ) : (
          <img className={s.image} src={image} alt={imageAlt} />
        )}
        <div className={s.names}>
          <div className={s.name}>
            {loading ? <Skeleton width={120} /> : name}
          </div>
          {!loading && subtitle && <div className={s.subtitle}>{subtitle}</div>}
        </div>
      </div>
      <dl className={s.stats}>
        {stats.map(({ label, shortLabel, value }) => (
          <div key={label} className={s.stat}>
            <dt>
              <span className={s.label}>{label}</span>
              <span className={s.shortlabel}>{shortLabel}</span>
            </dt>
            <dd>{loading ? <Skeleton width={50} /> : formatNumber(value)}</dd>
          </div>
        ))}
      </dl>
    </TitleCard>
  );
}
