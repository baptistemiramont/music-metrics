import { ImporterState } from "@music-metrics/contract";
import { api } from "../../../apis/api";
import { myAsyncThunk } from "../../tools";
import { texts } from "../../texts";
import { alertMessage } from "../message/reducer";
import { selectImportStates } from "./selector";

export const getImports = myAsyncThunk<
  ImporterState[] | null,
  boolean | undefined
>("@import/get", async (force, tapi) => {
  if (!force && selectImportStates(tapi.getState())) {
    return null;
  }
  const { data: imports } = await api.getImports();
  return imports;
});

export const startImport = myAsyncThunk<
  void,
  { files: File[] } | { id: string }
>("@import/start", async (given, tapi) => {
  try {
    if ("files" in given) {
      await api.doImport(given.files);
    } else {
      await api.retryImport(given.id);
    }
    tapi.dispatch(getImports(true)).catch(console.error);
    tapi.dispatch(
      alertMessage({ level: "success", message: texts().import.started }),
    );
  } catch (e: any) {
    if (e?.response?.data?.code === "ALREADY_IMPORTING") {
      tapi.dispatch(
        alertMessage({
          level: "error",
          message: texts().import.alreadyRunning,
        }),
      );
    } else if (e?.response?.data?.code === "IMPORT_INIT_FAILED") {
      tapi.dispatch(
        alertMessage({ level: "error", message: texts().import.initFailed }),
      );
    } else {
      tapi.dispatch(
        alertMessage({ level: "error", message: texts().import.notStarted }),
      );
    }
    console.error(e);
  }
});

export const pauseImport = myAsyncThunk<void, string>(
  "@import/pause",
  async (id, tapi) => {
    try {
      await api.pauseImport(id);
      tapi.dispatch(getImports(true)).catch(console.error);
    } catch {
      tapi.dispatch(
        alertMessage({ level: "error", message: texts().import.notPaused }),
      );
    }
  },
);

export const cleanupImport = myAsyncThunk<void, string>(
  "@import/cleanup",
  async (id, tapi) => {
    try {
      await api.cleanupImport(id);
      tapi.dispatch(
        alertMessage({ level: "success", message: texts().import.cleanedUp }),
      );
      tapi.dispatch(getImports(true)).catch(console.error);
    } catch {
      tapi.dispatch(
        alertMessage({ level: "error", message: texts().import.notCleanedUp }),
      );
    }
  },
);
