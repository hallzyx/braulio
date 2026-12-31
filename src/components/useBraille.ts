"use client";

import { useEffect, useState } from "react";
import type { Cell } from "@/lib/braille";

/** Runs a translation when `job` changes. `job` must be memoized. */
export function useBraille(job: (() => Promise<Cell[][]>) | null) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ job: unknown; attempt: number; cells: Cell[][] | null } | null>(null);

  useEffect(() => {
    if (!job) return;
    let current = true;
    const done = (cells: Cell[][] | null) => { if (current) setResult({ job, attempt, cells }); };
    job().then(done, (error) => {
      console.error(error);
      done(null);
    });
    return () => { current = false; };
  }, [job, attempt]);

  // A result for an earlier job is stale.
  const settled = result && result.job === job && result.attempt === attempt ? result : null;
  return { cells: settled?.cells ?? null, failed: settled !== null && settled.cells === null, retry: () => setAttempt(attempt + 1) };
}
