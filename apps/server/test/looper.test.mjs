import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { importBuilt } from "./server.mjs";

const { isDatabaseUnreachable, mongo } = await importBuilt(
  "./test/looper.entry.ts",
);

describe("a database that stops answering", () => {
  it("is recognized by the looper", async () => {
    // The error of mongoose's driver when no server answers, the same at
    // a connect as at a query once Mongo is gone.
    const client = new mongo.MongoClient("mongodb://127.0.0.1:1", {
      serverSelectionTimeoutMS: 100,
    });
    const error = await client.connect().catch((e) => e);
    await client.close();

    assert.equal(isDatabaseUnreachable(error), true);
  });

  it("is not mistaken for another error", () => {
    assert.equal(
      isDatabaseUnreachable(new Error("Spotify did not answer")),
      false,
    );
  });
});
