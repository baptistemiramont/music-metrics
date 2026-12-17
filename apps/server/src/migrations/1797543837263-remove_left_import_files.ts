import { ImporterStateModel, UserModel } from "../database/Models";
import { removeImportFiles } from "../tools/importers/importer";
import { ImporterState } from "../tools/importers/types";
import { startMigration } from "../tools/migrations";

// Cleaning up an import used to leave its files on the disk, and deleting an
// account its imports. The imports that can still be retried or resumed keep
// their files.
export async function up() {
  startMigration("remove the files left by imports");

  const accountIds = new Set(
    (await UserModel.find({}, { _id: 1 })).map((user) => user._id.toString()),
  );
  const states = await ImporterStateModel.find<ImporterState>();
  const ofDeletedAccounts = states.filter(
    (state) => !accountIds.has(state.user?.toString()),
  );
  const cleanedUp = states.filter(
    (state) =>
      accountIds.has(state.user?.toString()) &&
      state.status === "failure-removed",
  );
  await removeImportFiles([...ofDeletedAccounts, ...cleanedUp]);
  await ImporterStateModel.deleteMany({
    _id: { $in: ofDeletedAccounts.map((state) => state._id) },
  });
}

export async function down() {}
