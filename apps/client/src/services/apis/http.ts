import Axios, { InternalAxiosRequestConfig } from "axios";
import { noteKeptAt } from "../offline";
import { forgetSeenAnswers } from "../seenAnswers";

export const axios = Axios.create({
  baseURL: window.API_ENDPOINT,
  withCredentials: true,
});

// The requests that change no statistic: a device notified, a song played and
// the playlists.
const COUNTED_NOWHERE = [
  "/notifications/",
  "/spotify/play",
  "/spotify/playlist/",
];

// Whatever another request changes, as a listen removed, an artist blacklisted
// or a setting, the answers seen before may count it otherwise. One that fails
// may have changed it all the same.
function forgetAfterChange(config: InternalAxiosRequestConfig | undefined) {
  if (
    config &&
    config.method !== "get" &&
    !COUNTED_NOWHERE.some((path) => config.url?.startsWith(path))
  ) {
    forgetSeenAnswers();
  }
}

// Add a response interceptor
axios.interceptors.response.use(
  (response) => {
    noteKeptAt(response.headers);
    forgetAfterChange(response.config);
    return response;
  },
  (error) => {
    forgetAfterChange(error.config);
    if (error.response && error.response.status === 401) {
      window.location.pathname = "/login";
    }
    return Promise.reject(error);
  },
);

// The token of a public link. get, post, put and delet send it along, the
// axios instance alone does not.
let publicToken: string | null = null;

export function setPublicToken(token: string | null) {
  if (token !== publicToken) {
    // The answers seen before are of another account
    forgetSeenAnswers();
  }
  publicToken = token;
}

export const get = <T>(
  url: string,
  params: Record<string, any> = {},
): Promise<{ data: T }> =>
  axios.get(url, { params: { ...params, token: publicToken } });

export const post = <T>(
  url: string,
  params: Record<string, any> = {},
): Promise<{ data: T }> =>
  axios.post(url, params, { params: { token: publicToken } });

export const put = <T>(
  url: string,
  params: Record<string, any> = {},
): Promise<{ data: T }> =>
  axios.put(url, params, { params: { token: publicToken } });

export const delet = <T>(
  url: string,
  params: Record<string, any> = {},
): Promise<{ data: T }> =>
  axios.delete(url, { params: { ...params, token: publicToken } });
