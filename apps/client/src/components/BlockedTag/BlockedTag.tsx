import Tag from "../Tag";

// The data of Spotify calls these artists banned, its app "Don't play this
// artist": blocked is the word people use.
export default function BlockedTag() {
  return <Tag title="You told Spotify not to play this artist">Blocked</Tag>;
}
