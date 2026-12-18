import { Category } from "@mui/icons-material";
import clsx from "clsx";
import { api } from "../../services/apis/api";
import { useAPI } from "../../services/hooks/hooks";
import s from "./index.module.css";
import { texts } from "./texts";

interface GenreFilterProps {
  genre: string;
  onGenre: (genre: string) => void;
  // The period of the list, whose genres the menu offers
  interval: { start: Date; end: Date };
}

// The menu that narrows a list to a genre of its period, the best first.
export default function GenreFilter({
  genre,
  onGenre,
  interval,
}: GenreFilterProps) {
  const t = texts();
  const genres = useAPI(api.getTopGenres, interval.start, interval.end) ?? [];
  // A genre the period does not have, from a link or a period chosen since,
  // stays shown as the one the list is narrowed to.
  const offered =
    !genre || genres.includes(genre) ? genres : [genre, ...genres];

  return (
    <label className={clsx(s.field, s.genre)}>
      <Category fontSize="small" />
      <select
        className={s.select}
        value={genre}
        aria-label={t.genre}
        onChange={(event) => onGenre(event.target.value)}>
        <option value="">{t.allGenres}</option>
        {offered.map((name) => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
