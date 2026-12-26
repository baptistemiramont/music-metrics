import { createReducer } from "@reduxjs/toolkit";
import { ImporterState } from "@music-metrics/contract";
import { getImports } from "./thunk";

interface ImportReducer {
  imports: ImporterState[] | null;
}

const initialState: ImportReducer = { imports: null };

export default createReducer(initialState, (builder) => {
  builder.addCase(getImports.fulfilled, (state, { payload }) => {
    if (payload) {
      state.imports = payload;
    }
  });
});
