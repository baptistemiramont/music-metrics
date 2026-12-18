const ACCENTED =
  "àáâãäåāăąçćĉčďèéêëēĕėęěĝğģĥìíîïĩīįĵķĺļľñńņňòóôõöōŏőŕŗřśŝşšţťùúûüũūŭůűųŵýÿŷźżž";

// The letters that no accent removed from their decomposition reaches.
const LIGATURES: [string, string][] = [
  ["æ", "ae"],
  ["œ", "oe"],
  ["ø", "o"],
  ["ß", "ss"],
  ["đ", "d"],
  ["ł", "l"],
];

// Each letter a name is sorted and searched by as another, lowercase and
// without its accent, in both its cases.
export const LETTER_FOLDS: [string, string][] = [
  ...[...ACCENTED].map((letter): [string, string] => [
    letter,
    letter.normalize("NFD")[0]!,
  ]),
  ...LIGATURES,
].flatMap(([letter, bare]) => {
  const upper = letter.toUpperCase();
  return upper.length === 1 && upper !== letter
    ? [
        [letter, bare],
        [upper, bare],
      ]
    : [[letter, bare]];
});

// A text as names are compared to it: lowercase and without accents.
export function foldText(text: string) {
  return LETTER_FOLDS.reduce(
    (folded, [letter, bare]) => folded.replaceAll(letter, bare),
    text.toLowerCase(),
  );
}

// A text found as it is written within a regular expression.
export function escapeRegExp(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// The letters each bare letter stands for in a name, its accented ones too,
// and the ligatures each pair of letters does.
const ACCENTED_OF = new Map<string, string>();
const LIGATURE_OF = new Map<string, string>();
for (const [letter, bare] of LETTER_FOLDS) {
  const of = bare.length === 1 ? ACCENTED_OF : LIGATURE_OF;
  of.set(bare, (of.get(bare) ?? "") + letter);
}

const anyAccent = (bare: string) => {
  const accented = ACCENTED_OF.get(bare);
  return accented ? `[${bare}${accented}]` : escapeRegExp(bare);
};

// A regular expression that finds a text in a name whatever its case and
// accents: "celine" finds "Céline", "coeur" finds "Cœur".
export function nameHolding(text: string) {
  const bare = foldText(text.trim());
  const parts: string[] = [];
  for (let i = 0; i < bare.length; i += 1) {
    const pair = bare.slice(i, i + 2);
    const ligature = LIGATURE_OF.get(pair);
    if (ligature) {
      parts.push(
        `(?:${anyAccent(pair[0]!)}${anyAccent(pair[1]!)}|[${ligature}])`,
      );
      i += 1;
    } else {
      parts.push(anyAccent(bare[i]!));
    }
  }
  return new RegExp(parts.join(""), "i");
}
