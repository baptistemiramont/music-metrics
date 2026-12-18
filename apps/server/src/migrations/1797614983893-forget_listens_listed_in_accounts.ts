import { UserModel } from "../database/Models";
import { startMigration } from "../tools/migrations";

// Each account listed the ids of its listens, which nothing read, toward the
// size a document cannot exceed. The model no longer knows the list.
export async function up() {
  startMigration("forget the listens listed in the accounts");

  await UserModel.collection.updateMany({}, { $unset: { tracks: 1 } });
}

export async function down() {}
