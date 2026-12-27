// The files of the exports of Spotify, told by the names Spotify gives them.
const isExtendedHistory = (name: string) =>
  /^Streaming_History_Audio.*\.json$/.test(name);

// The podcasts and the audiobooks have their own files, unlike in the extended
// history.
const isAccountData = (name: string) =>
  /^(StreamingHistory(_(music|podcast|audiobook)_)?\d*|Playlist.*|YourLibrary)\.json$/.test(
    name,
  );

type Named = Pick<File, "name" | "size">;

const isOfExport = ({ name }: Named) =>
  isExtendedHistory(name) || isAccountData(name);

// What the files chosen hold for an import.
export const contentOf = (files: Named[]) => ({
  extendedHistory: files.filter(({ name }) => isExtendedHistory(name)).length,
  accountData: files.filter(({ name }) => isAccountData(name)).length,
});

// The files chosen before with those just chosen, from another folder for
// instance: only those an import reads, each once.
export function withFiles<T extends Named>(chosen: T[], added: T[]) {
  // Two exports asked for at different times share names, not sizes
  const keyOf = ({ name, size }: T) => `${name} ${size}`;
  return [
    ...new Map(
      [...chosen, ...added.filter(isOfExport)].map((file) => [
        keyOf(file),
        file,
      ]),
    ).values(),
  ];
}
