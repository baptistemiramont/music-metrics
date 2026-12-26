import { translated } from "../../services/language";

const en = {
  disabled: "Affinity is disabled",
  explain: "An admin can enable it again in the settings.",
};

const fr: typeof en = {
  disabled: "L'affinité est désactivée",
  explain: "Un administrateur peut la réactiver dans les réglages.",
};

export const texts = translated(en, fr);
