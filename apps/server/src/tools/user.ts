import {
  deleteAllInfosFromUserId,
  deleteAllOrphanTracks,
  deleteUser as dbDeleteUser,
} from "../database";
import { deleteRecapsOf } from "../database/queries/recap";
import { deleteImportsOf, withoutImports } from "./importers/importer";
import { longWriteDbLock } from "./lock";
import { logger } from "./logger";

export const deleteUser = (userId: string) =>
  withoutImports(userId, async () => {
    logger.info(`Deleting user ${userId}`);
    await longWriteDbLock.lock();
    try {
      await deleteImportsOf(userId);
      await deleteAllInfosFromUserId(userId);
      await deleteRecapsOf(userId);
      await dbDeleteUser(userId);
      await deleteAllOrphanTracks();
    } finally {
      longWriteDbLock.unlock();
    }
  });
