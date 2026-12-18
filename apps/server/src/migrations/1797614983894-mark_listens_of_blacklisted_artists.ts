import { InfosModel, UserModel } from "../database/Models";
import { markedWhere } from "../database/queries/listens";
import { startMigration } from "../tools/migrations";

// The imports left the listens of a blacklisted main artist counted, and
// blacklisting an artist marked the listens of the songs whose primary version
// they lead, rather than of the versions played. A listen left without a
// reason kept an empty list, which counted it nowhere.
export async function up() {
  startMigration("mark the listens of the blacklisted artists again");

  for await (const user of UserModel.find(
    {},
    { "settings.blacklistedArtists": 1 },
  )) {
    const blacklist = user.settings.blacklistedArtists;
    await InfosModel.updateMany(
      {
        owner: user._id,
        $or: [
          { primaryArtistId: { $in: blacklist } },
          { blacklistedBy: { $exists: true } },
        ],
      },
      markedWhere("artist", { $in: ["$primaryArtistId", blacklist] }),
      { updatePipeline: true },
    );
  }
}

export async function down() {}
