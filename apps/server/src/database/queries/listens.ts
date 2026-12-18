import { Types } from "mongoose";

import { minOfArray } from "../../tools/arrays";
import { InfosModel, UserModel } from "../Models";
import { Infos } from "../schemas/info";
import { storeFirstListenedAtIfLess } from "./user";

// A listen as the polling, an import or the local files give it: its main
// artist and whether it counts follow from its credits.
export type NewListen = Omit<
  Infos,
  "owner" | "primaryArtistId" | "blacklistedBy"
>;

const ofAccount = (userId: string) => ({ owner: new Types.ObjectId(userId) });

// Read as the listens are written rather than as the account was when the
// polling or an import began, hours before for an import.
const blacklistOf = async (userId: string) =>
  (await UserModel.findById(userId, { "settings.blacklistedArtists": 1 }))
    ?.settings.blacklistedArtists ?? [];

// Stores the listens of the account, but those without an artist, and gives
// the listens stored, with their ids. One whose main artist the account
// blacklisted counts nowhere.
export const addListens = async (userId: string, listens: NewListen[]) => {
  const blacklist = await blacklistOf(userId);
  const stored = await InfosModel.create(
    listens.flatMap((listen) => {
      const [primaryArtistId] = listen.artistIds;
      if (!primaryArtistId) {
        return [];
      }
      return [
        {
          ...listen,
          ...ofAccount(userId),
          primaryArtistId,
          ...(blacklist.includes(primaryArtistId)
            ? { blacklistedBy: ["artist" as const] }
            : {}),
        },
      ];
    }),
  );
  const first = minOfArray(stored, (listen) => listen.played_at.getTime());
  if (first) {
    await storeFirstListenedAtIfLess(userId, new Date(first.min));
  }
  return stored;
};
