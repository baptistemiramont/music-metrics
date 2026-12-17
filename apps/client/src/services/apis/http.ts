import Axios from "axios";
import { noteKeptAt } from "../offline";

export const axios = Axios.create({
  baseURL: window.API_ENDPOINT,
  withCredentials: true,
});

// Add a response interceptor
axios.interceptors.response.use(
  (response) => {
    noteKeptAt(response.headers);
    return response;
  },
  (error) => {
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
