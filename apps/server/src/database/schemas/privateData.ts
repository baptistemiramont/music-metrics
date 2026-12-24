import { Schema } from "mongoose";

export interface PrivateData {
  jwtPrivateKey: string;
  // The keys the push services know the instance by, made the first time they
  // are needed
  vapidKeys?: { publicKey: string; privateKey: string };
}

export const PrivateDataSchema = new Schema<PrivateData>({
  jwtPrivateKey: String,
  vapidKeys: {
    type: new Schema({ publicKey: String, privateKey: String }, { _id: false }),
    required: false,
  },
});
