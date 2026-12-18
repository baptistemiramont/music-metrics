import { CircularProgress } from "@mui/material";
import clsx from "clsx";
import { useSelector } from "react-redux";
import { useParams, useSearchParams } from "react-router-dom";
import Header from "../../../../components/Header";
import IdealImage from "../../../../components/IdealImage";
import InlineArtist from "../../../../components/InlineArtist";
import Text from "../../../../components/Text";
import { api } from "../../../../services/apis/api";
import { intervalToDisplay } from "../../../../services/date";
import { useAPI } from "../../../../services/hooks/hooks";
import { useOldestListenedAtFromUsers } from "../../../../services/intervals";
import { AdminAccount } from "../../../../services/redux/modules/admin/reducer";
import { selectAccounts } from "../../../../services/redux/modules/admin/selector";
import { selectUser } from "../../../../services/redux/modules/user/selector";
import { CollaborativeMode } from "../../../../services/types";
import { useRowLink } from "../../../../components/Grid";
import { pageOf } from "../../../../services/localFiles";
import { AFFINITY_PREFIX } from "../types";
import { modeName, texts } from "../texts";
import s from "./index.module.css";

export default function Albums() {
  const user = useSelector(selectUser);
  const accounts = useSelector(selectAccounts);
  const { mode } = useParams();
  const [query] = useSearchParams();
  const rowLink = useRowLink();
  const t = texts().results;

  const idsQuery = query.get("ids");

  const ids = idsQuery?.split(",") ?? [];
  const {
    interval: { start, end },
  } = useOldestListenedAtFromUsers(ids, AFFINITY_PREFIX);

  const result = useAPI(
    api.collaborativeBestAlbums,
    ids,
    start,
    end,
    mode as CollaborativeMode,
  );

  if (!result || !user) {
    return (
      <div className={s.loading}>
        <CircularProgress size={18} />
        <Text element="div" size="normal">
          {t.loading}
        </Text>
      </div>
    );
  }

  const accountsDict = accounts.reduce<Record<string, AdminAccount>>(
    (acc, curr) => {
      acc[curr.id] = curr;
      return acc;
    },
    {},
  );
  const realIds = [user._id, ...ids];

  return (
    <div>
      <Header
        title={t.byAlbum}
        subtitle={t.subtitle(
          realIds.map((id) => accountsDict[id]?.username).join(", "),
          modeName(mode),
          intervalToDisplay(start, end),
        )}
        hideInterval
      />
      <div className={s.content}>
        {result?.map((res, index) => {
          const listened = realIds.map((id) => res[id]);

          let maxIndex = 0;
          let max = 0;
          for (let i = 0; i < listened.length; i += 1) {
            const value = listened[i]!;
            if (value > max) {
              maxIndex = i;
              max = value;
            }
          }

          const link = rowLink(pageOf("album", res.album));

          return (
            <div
              key={res.album.id}
              className={clsx(s.album, link.className)}
              onClick={link.onClick}>
              <Text
                element="strong"
                className={clsx("number", s.ranking)}
                size="normal">
                #{index + 1}
              </Text>
              <IdealImage
                alt={t.albumCover}
                images={res.album.images}
                size={48}
                className={s.albumimage}
              />
              <div className={s.albumname}>
                <Text element="div" size="normal" weight="bold">
                  {res.album.name}
                </Text>
                <Text className={s.artist} size="normal">
                  <InlineArtist artist={res.artist} size="normal" />
                </Text>
              </div>
              <div className={s.enjoyed}>
                <Text size="normal">
                  {t.enjoyedBy}{" "}
                  <Text element="strong" size="normal">
                    {accountsDict[realIds[maxIndex] ?? -1]?.username}
                  </Text>
                </Text>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
