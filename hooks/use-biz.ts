"use client";

import { useCallback, useMemo } from "react";
import { useStoredState } from "./use-stored-state";
import { normalize } from "@/lib/biz/normalize";
import { buildSales } from "@/lib/biz/sales-data";
import { buildService } from "@/lib/biz/service-data";
import type { BizData, BizKind, Rec } from "@/lib/biz/types";

/** Only the person's edits are stored; the demo seed is rebuilt on each load. */
type Edits = Record<string, Record<string, Rec>>;
const EMPTY: Edits = {};
const seeds: Partial<Record<BizKind, BizData>> = {};

export const bizKey = (kind: BizKind) => `evoq-routego:biz:${kind}`;

export function useBiz(kind: BizKind) {
  const [edits, setEdits] = useStoredState<Edits>(bizKey(kind), EMPTY);
  const data = useMemo(() => {
    const seed = (seeds[kind] ??= kind === "sales" ? buildSales() : buildService());
    return Object.fromEntries(
      Object.entries(seed).map(([collection, rows]) => {
        const changed = edits[collection] ?? {};
        const known = new Set(rows.map((r) => r.id));
        const added = Object.values(changed).filter((r) => !known.has(r.id));
        return [collection, [...added.reverse(), ...rows.map((r) => changed[r.id] ?? r)].filter((r) => !r.deleted)];
      }),
    ) as BizData;
  }, [kind, edits]);
  const save = useCallback((collection: string, rec: Rec) => setEdits({ ...edits, [collection]: { ...edits[collection], [rec.id]: normalize(collection, rec, data) } }), [data, edits, setEdits]);
  return { data, save, edits, reset: () => setEdits(EMPTY) };
}

export type Biz = ReturnType<typeof useBiz>;
