import { contentOf } from "../exportFiles";
import { AwaitedDetails, ImporterState } from "../redux/modules/import/types";
import { axios, delet, get, post } from "./http";

export const importsApi = {
  getImports: () => get<ImporterState[]>("/imports"),
  getAwaitedDetails: () => get<AwaitedDetails>("/imports/awaited"),
  // The files of one export of Spotify, or of both
  doImport: (files: File[]) => {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append("imports", file);
    });
    const { extendedHistory } = contentOf(files);
    return axios.post(
      extendedHistory > 0 ? "/import/full-privacy" : "/import/privacy",
      formData,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
  },
  retryImport: (existingStateId: string) =>
    post("/import/retry", { existingStateId }),
  pauseImport: (id: string) => post(`/import/pause/${id}`),
  cleanupImport: (id: string) => delet(`/import/clean/${id}`),
};
