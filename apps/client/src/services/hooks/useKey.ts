import { useEffect, useEffectEvent } from "react";

export function useKey(key: string, callback: () => void) {
  const onKey = useEffectEvent(callback);

  useEffect(() => {
    function handler(event: KeyboardEvent) {
      if (event.key !== key) {
        return;
      }
      event.preventDefault();
      onKey();
    }

    document.addEventListener("keydown", handler);

    return () => {
      document.removeEventListener("keydown", handler);
    };
  }, [key]);
}
