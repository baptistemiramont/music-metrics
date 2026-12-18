import { translated } from "../../services/language";
import { formatNumber } from "../../services/numbers";

const en = { rank: (rank: number) => `#${rank}` };

const fr: typeof en = { rank: (rank) => `#${formatNumber(rank)}` };

export const texts = translated(en, fr);
