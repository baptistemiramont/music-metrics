import { after, before } from "node:test";

import { importBuilt } from "./server.mjs";

// The MongoDB the tests of the queries fill, which the CI provides. Without
// it, they are skipped and say why.
const endpoint = process.env.MONGO_TEST_ENDPOINT;

export const withoutDatabase =
  !endpoint && "MONGO_TEST_ENDPOINT names no MongoDB to run the queries on";

// Builds the queries and connects them to an empty database, dropped once the
// tests of the file are done. The files of tests run one at a time, or one
// would drop the database under the tests of another.
export async function importQueries() {
  if (!endpoint) {
    return undefined;
  }
  const queries = await importBuilt("./test/queries.entry.ts");
  const { connection } = await queries.connect(endpoint);
  before(() => connection.dropDatabase());
  after(async () => {
    await connection.dropDatabase();
    await queries.disconnect();
  });
  return queries;
}
