// Built as a single module by loginFailure.test.mjs: the errors it throws
// must be the classes loginFailureUrl recognizes, not copies from another build.
export {
  HttpError,
  QuotaExceededError,
} from "../src/tools/apis/queueHttpClient";
export { loginFailureUrl } from "../src/tools/oauth/failure";
