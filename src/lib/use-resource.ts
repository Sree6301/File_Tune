"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { errorText } from "./api";

type State<T> = { data: T | null; error: string; loading: boolean };

/**
 * Loads data for a screen. `reload` keeps the old data visible while the new data arrives,
 * and a reply that comes back after the inputs changed is ignored.
 */
export function useResource<T>(load: () => Promise<T>, deps: readonly unknown[]) {
  const [state, setState] = useState<State<T>>({ data: null, error: "", loading: true });
  const turn = useRef(0);
  // The caller lists what `load` depends on, exactly like useEffect.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(load, deps);

  const reload = useCallback(async () => {
    const mine = ++turn.current;
    setState((s) => ({ ...s, loading: true, error: "" }));
    try {
      const data = await run();
      if (mine === turn.current) setState({ data, error: "", loading: false });
    } catch (e) {
      if (mine === turn.current) setState((s) => ({ ...s, error: errorText(e), loading: false }));
    }
  }, [run]);

  useEffect(() => {
    setState({ data: null, error: "", loading: true });
    void reload();
    return () => {
      turn.current++;
    };
  }, [reload]);

  return { ...state, reload };
}
