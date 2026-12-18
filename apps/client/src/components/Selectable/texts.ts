import { translated } from "../../services/language";

const en = {
  // How a list whose items are selectable tells how to select them
  help: "A click on a song opens it. You can select songs by ctrl-clicking them, and shift-click to expand your selection",
};

const fr: typeof en = {
  help: "Un clic sur un titre l'ouvre. Tu peux sélectionner des titres avec ctrl-clic, et étendre ta sélection avec maj-clic",
};

export const texts = translated(en, fr);
