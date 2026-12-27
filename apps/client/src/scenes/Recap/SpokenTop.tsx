import { Button } from "@mui/material";
import { RecapSpoken, SpokenKind } from "@music-metrics/contract";
import Text from "../../components/Text";
import { texts as spokenTexts } from "../Spoken/texts";
import SpokenTitleRow from "../Spoken/SpokenTitleRow";
import RecapList from "./RecapList";
import { formatMinutes, texts } from "./texts";
import s from "./index.module.css";

interface SpokenTopProps {
  kind: SpokenKind;
  spoken: RecapSpoken;
  onSeeAll: () => void;
}

// The podcasts or the audiobooks of the recap year, apart from its music
export default function SpokenTop({ kind, spoken, onSeeAll }: SpokenTopProps) {
  const t = spokenTexts();

  return (
    <RecapList
      title={t.titles[kind]}
      info={t.topInfo}
      empty={t.empty[kind]}
      items={spoken.top}
      right={
        <Button size="small" onClick={onSeeAll}>
          {texts().top.seeAll}
        </Button>
      }
      header={
        <Text className={s.spokenTotal} size="normal" element="div">
          {formatMinutes(spoken.durationMs)},{" "}
          {t.countOfParts[kind](spoken.parts)}
        </Text>
      }
      row={(title, place) => (
        <SpokenTitleRow
          key={title.name}
          kind={kind}
          title={title}
          place={place}
        />
      )}
    />
  );
}
