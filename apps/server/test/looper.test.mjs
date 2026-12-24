import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { importBuilt } from "./server.mjs";

const { HttpError, isAccessRefused, isDatabaseUnreachable, mongo } =
  await importBuilt("./test/looper.entry.ts");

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

describe("an account Spotify refuses", () => {
  const refusal = (status, body = "") =>
    new HttpError({ status, statusText: "", body });

  it("is recognized once its access is revoked, or taken from the application", () => {
    assert.equal(
      isAccessRefused(refusal(400, '{"error":"invalid_grant"}')),
      true,
    );
    assert.equal(isAccessRefused(refusal(401)), true);
    assert.equal(isAccessRefused(refusal(403)), true);
  });

  it("is not mistaken for an outage, a bad request or the network", () => {
    assert.equal(isAccessRefused(refusal(500)), false);
    assert.equal(isAccessRefused(refusal(400, "{}")), false);
    assert.equal(isAccessRefused(new TypeError("fetch failed")), false);
  });
});
