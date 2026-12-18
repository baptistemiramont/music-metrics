import clsx from "clsx";
import Text from "../Text";
import s from "./index.module.css";
import { ITooltip } from "../iTooltip/iTooltip";

interface TitleCardProps {
  className?: string;
  contentClassName?: string;
  title: string;
  children: React.ReactNode;
  fade?: boolean;
  right?: React.ReactNode;
  // The right goes under the title when it does not fit beside it
  wrapRight?: boolean;
  noPadding?: boolean;
  info?: React.ReactNode;
}

export default function TitleCard({
  className,
  contentClassName,
  title,
  children,
  fade,
  right,
  wrapRight,
  noPadding,
  info,
}: TitleCardProps) {
  return (
    <div className={clsx(s.root, className)}>
      <div className={clsx(s.container, noPadding && s.nopadding)}>
        <div className={clsx(s.title, wrapRight && s.wrap)}>
          <div className={s.left}>
            <Text element="h3" size="normal">
              {title}
            </Text>
            <ITooltip content={info} />
          </div>
          {right}
        </div>
        <div className={clsx(s.content, { fade }, contentClassName)}>
          {children}
        </div>
      </div>
    </div>
  );
}
