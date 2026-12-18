import { enUS as calendarEn, fr as calendarFr } from "date-fns/locale";
import {
  enUS as pickersEn,
  frFR as pickersFr,
} from "@mui/x-date-pickers/locales";
import { translated } from "../../services/language";

const en = {
  selector: {
    // The whole history, from the month of its first listen
    since: (month: string) => `since ${month}`,
    label: (name: string | null) => `Period, ${name}`,
    chooseDates: "Choose dates",
    custom: "Custom date range",
    apply: "Apply",
  },
  rangePicker: {
    presets: {
      previousDay: "Previous day",
      previousWeek: "Previous week",
      previousMonth: "Previous month",
      previousYear: "Previous year",
      last24Hours: "Last 24 hours",
      last7Days: "Last 7 days",
      lastMonth: "Last month",
      last3Months: "Last 3 months",
      lastYear: "Last year",
      last2Years: "Last 2 years",
      last10Years: "Last 10 years",
    },
    // The names of the months and the days of the calendar, and the labels
    // of its buttons
    locale: calendarEn,
    localeText:
      pickersEn.components.MuiLocalizationProvider.defaultProps.localeText,
  },
};

const fr: typeof en = {
  selector: {
    since: (month) => `depuis ${month}`,
    label: (name) => `Période, ${name}`,
    chooseDates: "Choisir les dates",
    custom: "Période personnalisée",
    apply: "Appliquer",
  },
  rangePicker: {
    presets: {
      previousDay: "Hier",
      previousWeek: "Semaine dernière",
      previousMonth: "Mois dernier",
      previousYear: "Année dernière",
      last24Hours: "24 dernières heures",
      last7Days: "7 derniers jours",
      lastMonth: "Depuis un mois",
      last3Months: "3 derniers mois",
      lastYear: "Depuis un an",
      last2Years: "2 dernières années",
      last10Years: "10 dernières années",
    },
    locale: calendarFr,
    localeText:
      pickersFr.components.MuiLocalizationProvider.defaultProps.localeText,
  },
};

export const texts = translated(en, fr);
