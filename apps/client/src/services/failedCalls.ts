// The calls whose data the page shown lacks, for one message to tell them and
// one button to ask them again.
import { useSyncExternalStore } from "react";

// How to ask each one again, and whether its failure was told: by the page
// itself, or by a message closed since.
const calls = new Map<() => void, boolean>();
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

// Notes a call that failed, until the function returned is called: once it is
// asked again, or its data is no longer needed.
export function noteFailedCall(retry: () => void, told = false) {
  calls.set(retry, told);
  notify();
  return () => {
    calls.delete(retry);
    notify();
  };
}

// Loads what the page needs, and notes the load each time it fails, to be asked
// again: isTold is whether the page tells this error by itself. Returns how to
// stop, once the page no longer needs it.
export function loadOrNote(
  load: () => Promise<unknown>,
  isTold: (error: unknown) => boolean = () => false,
) {
  let stopped = false;
  let forget: (() => void) | undefined;
  const ask = () => {
    forget?.();
    forget = undefined;
    load().catch((error) => {
      console.error(error);
      if (!stopped) {
        forget = noteFailedCall(ask, isTold(error));
      }
    });
  };
  ask();
  return () => {
    stopped = true;
    forget?.();
  };
}

export function retryFailedCalls() {
  // Each one leaves the list as it is asked again
  [...calls.keys()].forEach((retry) => retry());
}

// Told, a failure is not told again: the next one is.
export function closeFailedCalls() {
  calls.forEach((_, retry) => calls.set(retry, true));
  notify();
}

export function hasUntoldFailure() {
  return [...calls.values()].includes(false);
}

export function useUntoldFailure() {
  return useSyncExternalStore((listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, hasUntoldFailure);
}
