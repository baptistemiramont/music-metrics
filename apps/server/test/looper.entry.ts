// Built as a single module by looper.test.mjs: the error it checks must come
// from the driver mongoose queries with, not from a copy of another build.
export { mongo } from "mongoose";
export { isAccessRefused, isDatabaseUnreachable } from "../src/spotify/looper";
export { HttpError } from "../src/tools/apis/queueHttpClient";
