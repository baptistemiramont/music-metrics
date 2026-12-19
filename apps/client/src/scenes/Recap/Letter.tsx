import { Fragment } from "react";
import { Link } from "react-router-dom";
import { Button } from "@mui/material";
import { ContentCopy } from "@mui/icons-material";
import clsx from "clsx";
import IdealImage from "../../components/IdealImage";
import Text from "../../components/Text";
import TitleCard from "../../components/TitleCard";
import { Recap } from "../../services/apis/recap";
import { letterText, Part, recapLetter } from "../../services/recapLetter";
import { alertMessage } from "../../services/redux/modules/message/reducer";
import { useAppDispatch } from "../../services/redux/tools";
import { compact } from "../../services/tools";
import { SpotifyImage } from "../../services/types";
import { texts } from "./texts";
import s from "./index.module.css";

interface Cover {
  label: string;
  images: SpotifyImage[];
  to: string;
  round?: boolean;
}

// The covers of the first of each top, each leading to its page
function coversOf(recap: Recap): Cover[] {
  const t = texts().letter;
  const artist = recap.tops.artists[0]?.artist;
  const song = recap.tops.songs[0];
  const album = recap.tops.albums[0]?.album;
  return compact([
    artist && {
      label: t.topArtist,
      images: artist.images,
      to: `/artist/${artist.id}`,
      round: true,
    },
    song?.track &&
      song.album && {
        label: t.topSong,
        images: song.album.images,
        to: `/song/${song.track.id}`,
      },
    album && {
      label: t.topAlbum,
      images: album.images,
      to: `/album/${album.id}`,
    },
  ]);
}

// A part of a sentence of the letter, its names and figures in bold
function LetterPart({ part }: { part: Part }) {
  if (typeof part === "string") {
    return part;
  }
  return "name" in part ? (
    <strong>{part.name}</strong>
  ) : (
    <strong className={s.letterFigure}>{part.figure}</strong>
  );
}

interface LetterProps {
  year: number;
  recap: Recap;
}

// The recap year told in a few sentences at the end of its recap, to read or
// to copy
export default function Letter({ year, recap }: LetterProps) {
  const dispatch = useAppDispatch();
  const t = texts().letter;
  const letter = recapLetter(year, recap);
  const covers = coversOf(recap);

  async function copy() {
    try {
      await navigator.clipboard.writeText(letterText(letter));
      dispatch(alertMessage({ level: "success", message: t.copied }));
    } catch {
      dispatch(alertMessage({ level: "error", message: t.notCopied }));
    }
  }

  return (
    <TitleCard
      title={letter.title}
      wrapRight
      right={
        <Button size="small" startIcon={<ContentCopy />} onClick={copy}>
          {t.copy}
        </Button>
      }>
      <div className={s.letter}>
        <div className={s.letterText}>
          {letter.paragraphs.map((sentences, paragraph) => (
            <p key={paragraph}>
              {sentences.map((parts, sentence) => (
                <Fragment key={sentence}>
                  {sentence > 0 && " "}
                  {parts.map((part, index) => (
                    <LetterPart key={index} part={part} />
                  ))}
                </Fragment>
              ))}
            </p>
          ))}
        </div>
        {covers.length > 0 && (
          <div className={s.covers}>
            {covers.map((cover) => (
              <Link key={cover.to} to={cover.to} className={s.letterCover}>
                <IdealImage
                  images={cover.images}
                  size={120}
                  className={clsx(s.coverImage, cover.round && s.round)}
                />
                <Text size="small" greyed>
                  {cover.label}
                </Text>
              </Link>
            ))}
          </div>
        )}
      </div>
    </TitleCard>
  );
}
