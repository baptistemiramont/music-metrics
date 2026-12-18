import Tag from "../Tag";
import { texts } from "./texts";

export default function LocalTag() {
  const t = texts();
  return <Tag title={t.title}>{t.label}</Tag>;
}
