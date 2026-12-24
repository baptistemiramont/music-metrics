import { KeyboardArrowDown } from "@mui/icons-material";
import { createTheme, useMediaQuery } from "@mui/material";
import { useSelector } from "react-redux";
import { selectDarkMode } from "./redux/modules/user/selector";

// MUI computes with its palette, so these are the values of the tokens of
// index.css rather than the tokens themselves.
const dark = {
  primary: { main: "#c6f432", contrastText: "#1a1a1a" },
  background: { default: "#1a1a1a", paper: "#232323" },
  text: { primary: "#f4f4f3", secondary: "#ababa8" },
  divider: "#333333",
};

const light = {
  primary: { main: "#5f7a00", contrastText: "#ffffff" },
  background: { default: "#f3f3f2", paper: "#ffffff" },
  text: { primary: "#1a1a1a", secondary: "#636361" },
  divider: "#e4e4e2",
};

const popup = {
  borderRadius: "var(--radius-card)",
  border: "var(--content-border)",
  boxShadow: "var(--hardshadow)",
};

export const useTheme = () => {
  const darkMode = useSelector(selectDarkMode);
  const prefersDarkMode = useMediaQuery("(prefers-color-scheme: dark)");

  const isDark =
    darkMode === "dark" || (darkMode === "follow" && prefersDarkMode);

  const theme = createTheme({
    palette: { mode: isDark ? "dark" : "light", ...(isDark ? dark : light) },
    typography: {
      fontFamily: "var(--font)",
      button: { textTransform: "none", fontWeight: 600 },
    },
    components: {
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: { root: { minHeight: 40, paddingInline: 16 } },
      },
      MuiTab: {
        defaultProps: {
          disableRipple: true,
          focusRipple: false,
          disableFocusRipple: true,
          disableTouchRipple: true,
        },
      },
      MuiTabs: {
        styleOverrides: { indicator: { height: 3, borderRadius: 3 } },
      },
      MuiPaper: { styleOverrides: { root: { backgroundImage: "unset" } } },
      MuiPopover: { styleOverrides: { paper: popup } },
      MuiDialog: { styleOverrides: { paper: { ...popup, margin: 16 } } },
      MuiDialogTitle: {
        styleOverrides: {
          root: {
            fontFamily: "var(--font-title)",
            fontSize: 18,
            fontWeight: 600,
            letterSpacing: "-0.02em",
          },
        },
      },
      MuiMenu: { styleOverrides: { list: { padding: 6 } } },
      MuiMenuItem: {
        styleOverrides: {
          root: {
            minHeight: 42,
            borderRadius: "var(--radius)",
            "&:hover, &.Mui-focusVisible": { backgroundColor: "var(--hover)" },
            "&.Mui-focusVisible": {
              outline: "2px solid var(--primary)",
              outlineOffset: -2,
            },
            "&.Mui-selected, &.Mui-selected:hover, &.Mui-selected.Mui-focusVisible":
              { backgroundColor: "var(--hover)", fontWeight: 600 },
          },
        },
      },
      MuiSelect: {
        defaultProps: { IconComponent: KeyboardArrowDown },
        styleOverrides: { icon: { fontSize: 20, color: "var(--text-grey)" } },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: 12,
            backgroundColor: "var(--background)",
            "&:hover .MuiOutlinedInput-notchedOutline": {
              borderColor: "var(--text-grey)",
            },
          },
          notchedOutline: { borderColor: "var(--border-color)" },
        },
      },
      MuiTooltip: {
        styleOverrides: {
          tooltip: {
            padding: "8px 12px",
            fontSize: 13,
            lineHeight: 1.45,
            color: "var(--text-on-light)",
            backgroundColor: "var(--background)",
            border: "var(--content-border)",
            borderRadius: "var(--radius)",
            boxShadow: "var(--hardshadow)",
          },
        },
      },
      MuiCheckbox: {
        styleOverrides: { root: { color: "var(--primary) !important" } },
      },
      MuiSkeleton: {
        styleOverrides: {
          // A fixed width never overflows a narrower card, on a phone
          root: { maxWidth: "100%" },
          rectangular: { borderRadius: "var(--radius)" },
        },
      },
    },
    shape: { borderRadius: 10 },
  });
  return theme;
};

// The bars of the phone and of the browser on the ground of the page, the
// setting followed rather than the system.
export function paintThemeColor() {
  const ground = getComputedStyle(document.body)
    .getPropertyValue("--content-background")
    .trim();
  document
    .querySelectorAll('meta[name="theme-color"]')
    .forEach((meta) => meta.setAttribute("content", ground));
}
