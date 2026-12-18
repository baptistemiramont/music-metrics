import { ImporterState } from "../redux/modules/import/types";
import { axios, delet, get, post } from "./http";

export const importsApi = {
  getImports: () => get<ImporterState[]>("/imports"),
  doImportPrivacy: (files: File[]) => {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append("imports", file);
    });
    return axios.post("/import/privacy", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  doImportFullPrivacy: (files: File[]) => {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append("imports", file);
    });
    return axios.post("/import/full-privacy", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  retryImport: (existingStateId: string) =>
    post("/import/retry", { existingStateId }),
  pauseImport: (id: string) => post(`/import/pause/${id}`),
  cleanupImport: (id: string) => delet(`/import/clean/${id}`),
};
