// An ISRC is 12 uppercase letters and digits (ISO 3901). Labels also send it
// lowercase or with the hyphens of its printed form (SE-5VF-18-00736), and
// stored ISRCs are compared as plain strings, so every ISRC read from Spotify
// goes through here.
export const normalizeIsrc = (isrc: string | null | undefined) =>
  isrc?.toUpperCase().replace(/[^A-Z0-9]/g, "") || undefined;

export const isrcOf = (
  track: { external_ids?: { isrc?: string } } | null | undefined,
) => normalizeIsrc(track?.external_ids?.isrc);
