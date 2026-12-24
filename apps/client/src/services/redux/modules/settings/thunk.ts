import { api } from "../../../apis/api";
import { LanguageSetting } from "../../../language";
import { FirstDayOfWeek } from "../../../week";
import { GlobalPreferences } from "../../../types";
import { myAsyncThunk } from "../../tools";
import { alertMessage } from "../message/reducer";
import { checkLogged } from "../user/thunk";
import { NotificationKind, User } from "../user/types";
import { texts } from "../../texts";

export const getSettings = myAsyncThunk<GlobalPreferences | null, void>(
  "@settings/get",
  async (_, tapi) => {
    try {
      const result = await api.globalPreferences();
      return result.data;
    } catch (e) {
      console.error(e);
      tapi.dispatch(
        alertMessage({
          level: "error",
          message: texts().settings.serverUnreachable,
        }),
      );
    }
    return null;
  },
);

export const changeRegistrations = myAsyncThunk<
  GlobalPreferences | null,
  boolean
>("@settings/change-registrations", async (newStatus, tapi) => {
  try {
    const result = await api.setGlobalPreferences({
      allowRegistrations: newStatus,
    });
    tapi.dispatch(
      alertMessage({
        level: "success",
        message: texts().settings.registrations(newStatus),
      }),
    );
    return result.data;
  } catch (e) {
    console.error(e);
    tapi.dispatch(
      alertMessage({
        level: "error",
        message: texts().settings.registrationsNotSaved(newStatus),
      }),
    );
    throw e;
  }
});

export const enableAffinity = myAsyncThunk<GlobalPreferences | null, boolean>(
  "@settings/enable-affinity",
  async (newStatus, tapi) => {
    try {
      const result = await api.setGlobalPreferences({
        allowAffinity: newStatus,
      });
      tapi.dispatch(
        alertMessage({
          level: "success",
          message: texts().settings.affinity(newStatus),
        }),
      );
      return result.data;
    } catch (e) {
      console.error(e);
      tapi.dispatch(
        alertMessage({
          level: "error",
          message: texts().settings.affinityNotSaved(newStatus),
        }),
      );
      throw e;
    }
  },
);

export const changeTimezone = myAsyncThunk<void, User["settings"]["timezone"]>(
  "@settings/change-timezone",
  async (newTimezone, tapi) => {
    try {
      await api.setSetting("timezone", newTimezone);
      await tapi.dispatch(checkLogged());
      tapi.dispatch(
        alertMessage({
          level: "success",
          message: texts().settings.timezone(newTimezone),
        }),
      );
    } catch (e) {
      console.error(e);
      tapi.dispatch(
        alertMessage({
          level: "error",
          message: texts().settings.timezoneNotSaved(newTimezone),
        }),
      );
      throw e;
    }
  },
);

export const changeDateFormat = myAsyncThunk<
  void,
  User["settings"]["dateFormat"]
>("@settings/change-date-format", async (newDateFormat, tapi) => {
  try {
    await api.setSetting("dateFormat", newDateFormat);
    await tapi.dispatch(checkLogged());
    tapi.dispatch(
      alertMessage({
        level: "success",
        message: texts().settings.dateFormat(newDateFormat),
      }),
    );
  } catch (e) {
    console.error(e);
    tapi.dispatch(
      alertMessage({
        level: "error",
        message: texts().settings.dateFormatNotSaved(newDateFormat),
      }),
    );
    throw e;
  }
});

export const changeStatUnit = myAsyncThunk<
  void,
  User["settings"]["metricUsed"]
>("@settings/change-stat-measurement", async (newStatMeasurement, tapi) => {
  try {
    await api.setSetting("metricUsed", newStatMeasurement);
    await tapi.dispatch(checkLogged());
    tapi.dispatch(
      alertMessage({
        level: "success",
        message: texts().settings.statMeasurement(newStatMeasurement),
      }),
    );
  } catch (e) {
    console.error(e);
    tapi.dispatch(
      alertMessage({
        level: "error",
        message: texts().settings.statMeasurementNotSaved(newStatMeasurement),
      }),
    );
    throw e;
  }
});

export const changeFirstDayOfWeek = myAsyncThunk<void, FirstDayOfWeek>(
  "@settings/change-first-day-of-week",
  async (day, tapi) => {
    try {
      await api.setSetting("firstDayOfWeek", day);
      await tapi.dispatch(checkLogged());
      tapi.dispatch(
        alertMessage({
          level: "success",
          message: texts().settings.firstDayOfWeek(day),
        }),
      );
    } catch (e) {
      console.error(e);
      tapi.dispatch(
        alertMessage({
          level: "error",
          message: texts().settings.firstDayOfWeekNotSaved(day),
        }),
      );
      throw e;
    }
  },
);

// The interface is shown again in the language saved
export const changeLanguage = myAsyncThunk<void, LanguageSetting>(
  "@settings/change-language",
  async (language, tapi) => {
    try {
      await api.setSetting("language", language);
      await tapi.dispatch(checkLogged());
    } catch (e) {
      console.error(e);
      tapi.dispatch(
        alertMessage({ level: "error", message: texts().languageNotSaved }),
      );
      throw e;
    }
  },
);

// The switches show what is saved
export const changeMutedNotifications = myAsyncThunk<void, NotificationKind[]>(
  "@settings/change-muted-notifications",
  async (muted, tapi) => {
    try {
      await api.setSetting("mutedNotifications", muted);
      await tapi.dispatch(checkLogged());
    } catch (e) {
      console.error(e);
      tapi.dispatch(
        alertMessage({
          level: "error",
          message: texts().notificationsNotSaved,
        }),
      );
      throw e;
    }
  },
);
