import s from "./index.module.css";

export default function LocalTag() {
  return (
    <span className={s.root} title="A file you added to Spotify yourself">
      Local
    </span>
  );
}
