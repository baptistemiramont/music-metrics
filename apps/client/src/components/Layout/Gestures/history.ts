// The place of the page in the history of the browser tab, as the router
// numbers it.
export function historyIndex(): number | undefined {
  return window.history.state?.idx;
}
