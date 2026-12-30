// The word of an address that carries the token of a public link.
export const TOKEN_WORD = "token";

// The tab keeps the token of the public link it shows the account of under
// this key, so that a reload, or an address typed in it, still shows that
// account. A new tab opens without it, unless it copies another. Also named in
// landing/landing.js.
export const KEPT_TOKEN_KEY = "publicToken";

// The token of the public link a page opens on: the one of its address, else
// the one its tab kept.
export function openingToken(
  address: URLSearchParams,
  kept: string | undefined,
) {
  return address.get(TOKEN_WORD) ?? kept ?? null;
}

// The token sent, when the account that answered is the one of its link. The
// server answers for the session, or for no one, once the account replaced or
// removed its link: the tab then forgets the token rather than keep it.
export function recognizedToken(
  sent: string | null,
  answered: { publicToken: string | null } | null,
) {
  return sent !== null && answered?.publicToken === sent ? sent : null;
}
