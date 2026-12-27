import {
  deleteAllInfosFromUserId,
  deleteAllOrphanTracks,
  deleteUser as dbDeleteUser,
} from "../database";
import { forgetDevicesOf } from "../database/queries/notifications";
import { deleteRecapsOf } from "../database/queries/recap";
import { deleteSpokenPlaysOf } from "../database/queries/spoken";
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
      await deleteSpokenPlaysOf(userId);
      await deleteRecapsOf(userId);
      await forgetDevicesOf(userId);
      await dbDeleteUser(userId);
      await deleteAllOrphanTracks();
    } finally {
      longWriteDbLock.unlock();
    }
  });
