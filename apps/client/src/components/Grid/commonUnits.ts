export const commonUnits = {
  rank: "minmax(30px, 45px)",
  cover: "48px",
  options: "32px",
  duration: "120px",
  date: "200px",
  mainTitle: "3fr",
  secondaryTitle: "2fr",
  // A value with its share, room made beside it for a bar
  percentage: (isMobile: boolean, barred: boolean) => {
    if (isMobile) {
      return "60px";
    }
    return barred ? "210px" : "140px";
  },
} as const;
