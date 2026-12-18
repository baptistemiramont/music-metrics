// Built as a single module by spotify.test.mjs: the errors it checks must be
// the classes the requests throw, not copies from another build.
export { HttpError, QueuedHttpClient } from "../src/tools/apis/queueHttpClient";
export { playerRefusalOf } from "../src/tools/apis/spotifyApi";
