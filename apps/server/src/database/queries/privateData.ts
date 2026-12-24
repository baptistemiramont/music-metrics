import { generateVAPIDKeys } from "web-push";

import { generateRandomString } from "../../tools/crypto";
import { PrivateDataModel } from "../Models";

export async function createPrivateData() {
  await PrivateDataModel.create({ jwtPrivateKey: generateRandomString(32) });
}

export async function getPrivateData() {
  return PrivateDataModel.findOne({});
}

// Plain, for their fields to be spread
const storedVapidKeys = async () =>
  (await PrivateDataModel.findOne({}).lean())?.vapidKeys;

// Made once and kept for good: the devices only take the notifications signed
// with the keys they were turned on with.
export async function getVapidKeys() {
  const stored = await storedVapidKeys();
  if (stored) {
    return stored;
  }
  await PrivateDataModel.updateOne(
    { vapidKeys: { $exists: false } },
    { $set: { vapidKeys: generateVAPIDKeys() } },
  );
  // Read again: another request may have stored its own first
  const made = await storedVapidKeys();
  if (!made) {
    throw new Error("No private data found, cannot keep the push keys");
  }
  return made;
}
