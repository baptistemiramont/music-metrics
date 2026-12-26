import { createReducer } from "@reduxjs/toolkit";
import { GlobalPreferences } from "@music-metrics/contract";
import { changeRegistrations, enableAffinity, getSettings } from "./thunk";

interface SettingsReducer {
  settings: GlobalPreferences | null;
}

const initialState: SettingsReducer = { settings: null };

export default createReducer(initialState, (builder) => {
  builder.addCase(getSettings.fulfilled, (state, { payload }) => {
    state.settings = payload;
  });

  builder.addCase(changeRegistrations.fulfilled, (state, { payload }) => {
    state.settings = payload;
  });

  builder.addCase(enableAffinity.fulfilled, (state, { payload }) => {
    state.settings = payload;
  });
});
