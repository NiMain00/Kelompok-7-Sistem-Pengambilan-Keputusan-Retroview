import { useCallback, useEffect, useState } from "react";
import { fetchJSON } from "./api";

/**
 * Ambil satu resource JSON. Data lama tetap ditampilkan saat memuat
 * ulang supaya halaman tidak berkedip.
 */
export function useResource(path) {
  const [state, setState] = useState({
    data: null,
    error: null,
    loading: Boolean(path),
  });
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    if (!path) return undefined;

    const controller = new AbortController();
    let active = true;

    setState((prev) => ({ data: prev.data, error: null, loading: true }));

    fetchJSON(path, { signal: controller.signal })
      .then((data) => {
        if (active) setState({ data, error: null, loading: false });
      })
      .catch((error) => {
        if (!active || error.name === "AbortError") return;
        setState((prev) => ({ data: prev.data, error, loading: false }));
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [path, nonce]);

  const reload = useCallback(() => setNonce((value) => value + 1), []);

  return { ...state, reload };
}
