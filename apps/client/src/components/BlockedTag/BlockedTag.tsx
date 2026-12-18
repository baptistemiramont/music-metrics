import Tag from "../Tag";
import { texts } from "./texts";

// The data of Spotify calls these artists banned, its app "Don't play this
// artist": blocked is the word people use.
export default function BlockedTag() {
  const t = texts();
  return <Tag title={t.title}>{t.label}</Tag>;
}
