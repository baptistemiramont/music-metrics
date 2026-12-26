import { AdminAccount } from "@music-metrics/contract";
import { api } from "../../../apis/api";
import { myAsyncThunk } from "../../tools";
import { texts } from "../../texts";
import { alertMessage } from "../message/reducer";

export const getAccounts = myAsyncThunk<AdminAccount[], void>(
  "@admin/getAccounts",
  async (_, tapi) => {
    try {
      const result = await api.getAccounts();
      return result.data;
    } catch (e) {
      console.error(e);
      tapi.dispatch(
        alertMessage({
          level: "error",
          message: texts().admin.accountsNotLoaded,
        }),
      );
      throw e;
    }
  },
);

export const setAdmin = myAsyncThunk<void, { id: string; status: boolean }>(
  "@admin/setAdmin",
  async ({ id, status }, tapi) => {
    try {
      await api.setAdmin(id, status);
    } catch (e) {
      console.error(e);
      tapi.dispatch(
        alertMessage({ level: "error", message: texts().admin.adminNotSet }),
      );
      throw e;
    }
  },
);

export const deleteUser = myAsyncThunk<void, { id: string }>(
  "@admin/deleteUser",
  async ({ id }, tapi) => {
    try {
      await api.deleteUser(id);
    } catch (e: any) {
      console.error(e);
      tapi.dispatch(
        alertMessage({
          level: "error",
          message:
            e?.response?.data?.code === "IMPORT_RUNNING"
              ? texts().admin.userImporting
              : texts().admin.userNotDeleted,
        }),
      );
      throw e;
    }
  },
);
