import type { SupabaseClient } from "@supabase/supabase-js";

/* A tiny stand-in for the Supabase query builder, for unit tests.
   Each awaited query is handed to `handler`, which returns { data, error }. */

export interface Query {
  table: string;
  action: "select" | "insert" | "update" | "delete" | "upsert";
  payload?: unknown;
  filters: [string, string, unknown][];
  columns?: string;
}

type Result = { data: unknown; error: { message: string; code?: string } | null };

export function fakeSupabase(
  handler: (q: Query) => Result | Promise<Result>,
  rpc: (fn: string, args: Record<string, unknown>) => Result | Promise<Result> = () => ({ data: null, error: null }),
) {
  const calls: Query[] = [];
  const rpcCalls: { fn: string; args: Record<string, unknown> }[] = [];

  function from(table: string) {
    const q: Query = { table, action: "select", filters: [] };
    const builder: Record<string, unknown> = {};
    const chain = (fn: (...a: unknown[]) => void) => (...a: unknown[]) => {
      fn(...a);
      return builder;
    };
    Object.assign(builder, {
      select: chain((cols) => {
        if (q.action === "select") q.columns = cols as string;
      }),
      insert: chain((p) => Object.assign(q, { action: "insert", payload: p })),
      upsert: chain((p) => Object.assign(q, { action: "upsert", payload: p })),
      update: chain((p) => Object.assign(q, { action: "update", payload: p })),
      delete: chain(() => Object.assign(q, { action: "delete" })),
      eq: chain((c, v) => q.filters.push([c as string, "eq", v])),
      in: chain((c, v) => q.filters.push([c as string, "in", v])),
      order: chain(() => {}),
      limit: chain(() => {}),
      maybeSingle: chain(() => {}),
      single: chain(() => {}),
      then(resolve: (r: Result) => unknown, reject: (e: unknown) => unknown) {
        calls.push(q);
        return Promise.resolve(handler(q)).then(resolve, reject);
      },
    });
    return builder;
  }

  const client = {
    from,
    rpc: (fn: string, args: Record<string, unknown>) => {
      rpcCalls.push({ fn, args });
      return Promise.resolve(rpc(fn, args));
    },
  } as unknown as SupabaseClient;

  return { client, calls, rpcCalls };
}
