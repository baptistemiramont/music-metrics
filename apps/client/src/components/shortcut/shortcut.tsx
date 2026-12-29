import { stringifySequence } from "../../services/shortcuts";
import Text from "../Text";
import s from "./index.module.css";

interface ShortcutProps {
  sequence: string;
}

export function Shortcut({ sequence }: ShortcutProps) {
  return (
    <span className={s.root}>
      <Text size="small" onDark>
        {stringifySequence(sequence)}
      </Text>
    </span>
  );
}
