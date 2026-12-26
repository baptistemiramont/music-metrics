import { connect as connectToDb } from "mongoose";

import { getWithDefault } from "../tools/env";
import { logger } from "../tools/logger";
import { wait } from "../tools/retry";

export * from "./queries/itemType";
export * from "./queries/tops";
export * from "./queries/overTime";
export * from "./queries/sessions";
export * from "./queries/user";
export * from "./queries/global";
export * from "./queries/artist";
export * from "./queries/track";
export * from "./queries/listens";

const TRIES = 10;
const WAIT_MS = 30_000;

export const connect = async () => {
  const fallbackConnection = "mongodb://mongo:27017/your_spotify";
  const endpoint = getWithDefault("MONGO_ENDPOINT", fallbackConnection);
  logger.info(`Trying to connect to database at ${endpoint}`);
  let lastError: Error | undefined;
  for (let i = 0; i < TRIES; i += 1) {
    const isLastTry = i === TRIES - 1;
    try {
      const mongoose = await connectToDb(endpoint, { connectTimeoutMS: 3000 });
      logger.info("Connected to database !");
      return mongoose;
    } catch (e) {
      lastError = e;
      logger.error(`Failed to connect to database, try ${i + 1}/${TRIES}`);
    }
    if (!isLastTry) {
      await wait(WAIT_MS);
    }
  }
  throw lastError;
};
