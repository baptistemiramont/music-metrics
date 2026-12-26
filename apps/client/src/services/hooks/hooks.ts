import { useMediaQuery } from "@mui/material";
import { MouseEvent, TouchEvent, useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import { loadOrNote } from "../failedCalls";
import { isMissing } from "../offline";
import { selectUser } from "../redux/modules/user/selector";
import { UnboxPromise } from "../types";
import { useNavigate } from "./useNavigate";

// A response with the request it answers: the call and its arguments.
interface Answer<D> {
  request: unknown[];
  data: D;
}

// The call and its arguments as an effect compares them, a date by its time:
// a period read from the link gives new ones at each render.
function requestOf(call: unknown, args: unknown[]): unknown[] {
  return [...args, call].map((value) =>
    value instanceof Date ? value.getTime() : value,
  );
}

// Whether the answer, or the failure, is to this request, compared as the
// dependencies of an effect are.
function answers<A extends { request: unknown[] }>(
  answer: A | null,
  request: unknown[],
): answer is A {
  return (
    answer !== null &&
    answer.request.length === request.length &&
    answer.request.every((value, i) => Object.is(value, request[i]))
  );
}

// A request that failed, with its error.
interface Failure {
  request: unknown[];
  error: unknown;
}

// The latest answer to the request while it is on, kept as the next one loads
// and forgotten as it goes off. A response to a request replaced since is
// dropped. A request that fails is noted, to be asked again: told is whether the
// page tells it by itself.
function useAnswer<D>(
  request: unknown[],
  on: boolean,
  ask: () => Promise<{ data: D }>,
  told = false,
): { answer: Answer<D> | null; failure: Failure | null } {
  const [answer, setAnswer] = useState<Answer<D> | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  if (!on && answer !== null) {
    setAnswer(null);
  }

  useEffect(() => {
    if (!on) {
      return undefined;
    }
    let replaced = false;
    const stop = loadOrNote(async () => {
      setFailure(null);
      try {
        const result = await ask();
        if (!replaced) {
          setAnswer({ request, data: result.data });
        }
      } catch (error) {
        if (!replaced) {
          setFailure({ request, error });
        }
        throw error;
      }
    }, told);
    return () => {
      replaced = true;
      stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, ...request]);

  return { answer, failure };
}

// The data of the call, null until it answers and again as soon as its
// arguments change. A response to arguments changed since is dropped.
export function useAPI<Fn extends (...ags: any[]) => Promise<{ data: D }>, D>(
  call: Fn,
  ...args: Parameters<Fn>
): null | UnboxPromise<ReturnType<Fn>>["data"] {
  const request = requestOf(call, args);
  const { answer } = useAnswer(request, true, () => call(...args));
  return answers(answer, request) ? answer.data : null;
}

// The data of the call a whole page stands on, as useAPI gives it, and how the
// call failed: the page has to show it, in place of its data.
export function usePageAPI<
  Fn extends (...ags: any[]) => Promise<{ data: D }>,
  D,
>(
  call: Fn,
  ...args: Parameters<Fn>
): {
  data: null | UnboxPromise<ReturnType<Fn>>["data"];
  // missing: the server has nothing there, and would answer the same again
  failure: { missing: boolean } | null;
} {
  const request = requestOf(call, args);
  const { answer, failure } = useAnswer(
    request,
    true,
    () => call(...args),
    true,
  );
  return {
    data: answers(answer, request) ? answer.data : null,
    failure: answers(failure, request)
      ? { missing: isMissing(failure.error) }
      : null,
  };
}

// The data of the call while the condition holds, null as soon as it does
// not. As its arguments change, it keeps the former data while it loads.
export function useConditionalAPI<
  Fn extends (...ags: any[]) => Promise<{ data: D }>,
  D,
>(
  condition: boolean,
  call: Fn,
  ...args: Parameters<Fn>
): [null | UnboxPromise<ReturnType<Fn>>["data"], boolean] {
  const request = requestOf(call, args);
  const { answer } = useAnswer(request, condition, () => call(...args));
  if (!condition) {
    return [null, false];
  }
  return [answer?.data ?? null, !answers(answer, request)];
}

// Loads the items of the given ids, all of them again as soon as one is
// missing. fetchByIds is meant to be a method of api, the same on every render.
export function useLoadByIds<T extends { id: string }>(
  ids: string[],
  fetchByIds: (ids: string[]) => Promise<{ data: T[] }>,
) {
  const [items, setItems] = useState<Record<string, T>>({});

  const loaded = ids.length === 0 || ids.every((id) => id in items);

  useEffect(() => {
    if (loaded) {
      return undefined;
    }
    return loadOrNote(async () => {
      const { data } = await fetchByIds(ids);
      setItems(
        data.reduce<Record<string, T>>((acc, curr) => {
          acc[curr.id] = curr;
          return acc;
        }, {}),
      );
    });
  }, [fetchByIds, items, ids, loaded]);

  return { items, loaded };
}

export function useNavigateAndSearch() {
  const navigate = useNavigate();
  const [query] = useSearchParams();

  return (url: string, params: Record<string, string | undefined>) => {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        query.set(key, value);
      }
    });
    navigate(`${url}?${query.toString()}`);
  };
}

export function useIsGuest() {
  const user = useSelector(selectUser);

  return !!user?.isGuest;
}

export function useMobile(): [boolean, boolean] {
  return [
    useMediaQuery("(max-width: 960px)"),
    useMediaQuery("(max-width: 1250px)"),
  ];
}

export function useLongPress(callback: () => void, ms = 300) {
  const currentTimeout = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  // Whether the touch going on was held long enough to press
  const pressed = useRef(false);

  function stop() {
    document.removeEventListener("scroll", stop);
    clearTimeout(currentTimeout.current);
    currentTimeout.current = undefined;
  }

  function start(event: TouchEvent<HTMLDivElement>) {
    document.addEventListener("scroll", stop);
    event.preventDefault();
    event.stopPropagation();
    clearTimeout(currentTimeout.current);
    pressed.current = false;
    currentTimeout.current = setTimeout(() => {
      pressed.current = true;
      callback();
    }, ms);
  }

  // The click that ends a long press is not a click on the item
  function swallow(event: MouseEvent<HTMLDivElement>) {
    if (pressed.current) {
      pressed.current = false;
      event.preventDefault();
      event.stopPropagation();
    }
  }

  return { onTouchStart: start, onTouchEnd: stop, onClickCapture: swallow };
}

export function useBooleanState(): [boolean, () => void, () => void] {
  const [open, setOpen] = useState(false);

  const onOpen = () => setOpen(true);
  const onClose = () => setOpen(false);

  return [open, onOpen, onClose];
}
