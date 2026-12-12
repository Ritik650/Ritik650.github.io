// DuckDB-WASM, loaded only when the playground is opened. The engine comes from jsDelivr (the
// version pinned in package.json); the tables are small Parquet files served with the site.
import * as duckdb from "@duckdb/duckdb-wasm";
import { Type, util } from "apache-arrow";

export type QueryResult = {
  columns: string[];
  numeric: boolean[];
  rows: unknown[][];
  total: number;
  ms: number;
};

export type Db = {
  query(sql: string): Promise<QueryResult>;
  version: string;
};

const MAX_ROWS = 500;

export async function openDb(tables: string[], onStep: (message: string) => void): Promise<Db> {
  onStep("Downloading DuckDB-WASM");
  const bundle = await duckdb.selectBundle(duckdb.getJsDelivrBundles());
  const workerUrl = URL.createObjectURL(
    new Blob([`importScripts("${bundle.mainWorker!}");`], { type: "text/javascript" }),
  );
  const worker = new Worker(workerUrl);
  const db = new duckdb.AsyncDuckDB(new duckdb.VoidLogger(), worker);
  onStep("Starting the database");
  await db.instantiate(bundle.mainModule, bundle.pthreadWorker);
  URL.revokeObjectURL(workerUrl);
  const conn = await db.connect();
  const version = await db.getVersion();

  onStep("Loading the tables");
  const base = import.meta.env.BASE_URL.replace(/\/?$/, "/");
  await Promise.all(
    tables.map(async (t) => {
      const res = await fetch(`${base}data/${t}.parquet`);
      if (!res.ok) throw new Error(`Could not load ${t} (${res.status})`);
      await db.registerFileBuffer(`${t}.parquet`, new Uint8Array(await res.arrayBuffer()));
    }),
  );
  for (const t of tables) {
    await conn.query(`CREATE OR REPLACE VIEW ${t} AS SELECT * FROM read_parquet('${t}.parquet')`);
  }

  return {
    version,
    async query(sql: string) {
      const started = performance.now();
      const table = await conn.query(sql);
      const ms = performance.now() - started;
      const fields = table.schema.fields;
      const columns = fields.map((f) => f.name);
      const numeric = fields.map((f) =>
        [Type.Int, Type.Float, Type.Decimal].includes(f.type.typeId as number),
      );
      const total = table.numRows;
      const rows: unknown[][] = [];
      const vectors = fields.map((_, i) => table.getChildAt(i));
      for (let r = 0; r < Math.min(total, MAX_ROWS); r++) {
        rows.push(
          fields.map((f, i) => {
            const v = vectors[i]?.get(r);
            return normalise(v, f.type);
          }),
        );
      }
      return { columns, numeric, rows, total, ms };
    },
  };
}

function normalise(v: unknown, type: { typeId: number; scale?: number; unit?: number }): unknown {
  if (v === null || v === undefined) return null;
  switch (type.typeId) {
    case Type.Decimal:
      return util.bigNumToNumber(v as Parameters<typeof util.bigNumToNumber>[0], type.scale ?? 0);
    case Type.Int:
      return typeof v === "bigint" ? Number(v) : v;
    case Type.Date:
      return new Date(Number(v)).toISOString().slice(0, 10);
    case Type.Timestamp:
      return new Date(Number(v)).toISOString().replace("T", " ").slice(0, 19);
    case Type.Bool:
    case Type.Float:
    case Type.Utf8:
    case Type.LargeUtf8:
      return v;
    default:
      if (typeof v === "bigint") return Number(v);
      if (typeof v === "object" && v && "toJSON" in v) return JSON.stringify((v as { toJSON(): unknown }).toJSON());
      return String(v);
  }
}
