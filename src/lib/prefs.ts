import { useEffect, useState } from "react";

/** Reader preferences, kept in this browser only. */
export interface ReaderPrefs {
  /** Text size step: 0 small … 3 extra large. */
  size: 0 | 1 | 2 | 3;
  width: "narrow" | "standard" | "wide";
  density: "comfortable" | "compact";
  /** Show the outline rail on wide screens. */
  outline: boolean;
}
export const DEFAULT_PREFS: ReaderPrefs = { size: 1, width: "standard", density: "comfortable", outline: true };
const KEY = "nf-reader";

function read(): ReaderPrefs {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return {
      size: [0, 1, 2, 3].includes(v.size) ? v.size : DEFAULT_PREFS.size,
      width: ["narrow", "standard", "wide"].includes(v.width) ? v.width : DEFAULT_PREFS.width,
      density: ["comfortable", "compact"].includes(v.density) ? v.density : DEFAULT_PREFS.density,
      outline: typeof v.outline === "boolean" ? v.outline : DEFAULT_PREFS.outline,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function usePrefs(): [ReaderPrefs, (p: Partial<ReaderPrefs>) => void] {
  const [prefs, set] = useState(read);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(prefs));
    } catch {
      /* storage may be unavailable */
    }
  }, [prefs]);
  return [prefs, (p) => set((old) => ({ ...old, ...p }))];
}
