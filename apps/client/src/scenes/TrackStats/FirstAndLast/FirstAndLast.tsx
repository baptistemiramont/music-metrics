import Text from "../../../components/Text";
import TitleCard from "../../../components/TitleCard";
import { DateFormatter } from "../../../services/date";
import { texts } from "../texts";
import s from "./index.module.css";

interface FirstAndLastProps {
  firstDate: Date;
  lastDate: Date;
}

export default function FirstAndLast({
  firstDate,
  lastDate,
}: FirstAndLastProps) {
  const t = texts().firstAndLast;

  return (
    <TitleCard title={t.title}>
      {firstDate.getTime() !== lastDate.getTime() && (
        <div className={s.item}>
          <div className={s.stat}>
            <Text size="normal">
              <Text element="strong" size="normal">
                {t.last}
              </Text>
              {t.on(DateFormatter.listenedAt(lastDate))}
            </Text>
          </div>
        </div>
      )}
      <div className={s.item}>
        <div className={s.stat}>
          <Text size="normal">
            <Text element="strong" size="normal">
              {t.first}
            </Text>
            {t.on(DateFormatter.listenedAt(firstDate))}
          </Text>
        </div>
      </div>
    </TitleCard>
  );
}
