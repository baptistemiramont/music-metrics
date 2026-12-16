// Built as a single module by loginFailure.test.mjs: the quota error it throws
// must be the class loginFailureUrl recognizes, not a copy from another build.
export { QuotaExceededError } from "../src/tools/apis/queueHttpClient";
export { loginFailureUrl } from "../src/tools/oauth/failure";
