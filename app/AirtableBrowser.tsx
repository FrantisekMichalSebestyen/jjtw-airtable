"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type Base = { id: string; name: string; permissionLevel: string };
type Field = {
  id: string;
  name: string;
  type: string;
  options?: Record<string, unknown>;
};
type Table = {
  id: string;
  name: string;
  primaryFieldId: string;
  fields: Field[];
};
type Row = {
  id: string;
  createdTime: string;
  fields: { [key: string]: unknown };
};

const EDITABLE_TYPES = new Set([
  "singleLineText",
  "multilineText",
  "richText",
  "email",
  "url",
  "phoneNumber",
  "number",
  "percent",
  "currency",
  "rating",
  "duration",
  "checkbox",
  "singleSelect",
  "multipleSelects",
  "date",
  "dateTime",
]);

export default function AirtableBrowser() {
  const [bases, setBases] = useState<Base[]>([]);
  const [baseId, setBaseId] = useState<string>("");
  const [tables, setTables] = useState<Table[]>([]);
  const [tableId, setTableId] = useState<string>("");
  const [records, setRecords] = useState<Row[]>([]);
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading("bases");
    setError(null);
    fetch("/api/bases")
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) throw new Error(data.error ?? "Failed to load bases");
        return data.bases as Base[];
      })
      .then((b) => {
        if (cancelled) return;
        setBases(b);
      })
      .catch((e) => {
        if (!cancelled) setError(e.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!baseId) {
      setTables([]);
      setTableId("");
      return;
    }
    let cancelled = false;
    setLoading("tables");
    setError(null);
    fetch(`/api/bases/${baseId}/tables`)
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) throw new Error(data.error ?? "Failed to load tables");
        return data.tables as Table[];
      })
      .then((t) => {
        if (cancelled) return;
        setTables(t);
        setTableId(t[0]?.id ?? "");
      })
      .catch((e) => {
        if (!cancelled) setError(e.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(null);
      });
    return () => {
      cancelled = true;
    };
  }, [baseId]);

  const loadRecords = useCallback(() => {
    if (!baseId || !tableId) {
      setRecords([]);
      return;
    }
    let cancelled = false;
    setLoading("records");
    setError(null);
    fetch(`/api/bases/${baseId}/tables/${tableId}/records`)
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) throw new Error(data.error ?? "Failed to load records");
        return data.records as Row[];
      })
      .then((r) => {
        if (cancelled) return;
        setRecords(r);
      })
      .catch((e) => {
        if (!cancelled) setError(e.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(null);
      });
    return () => {
      cancelled = true;
    };
  }, [baseId, tableId]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const currentTable = useMemo(
    () => tables.find((t) => t.id === tableId),
    [tables, tableId],
  );

  const handleSave = useCallback(
    async (recordId: string, fieldName: string, value: unknown) => {
      if (!baseId || !tableId) return;
      const prev = records;
      setRecords((rs) =>
        rs.map((r) =>
          r.id === recordId
            ? { ...r, fields: { ...r.fields, [fieldName]: value } }
            : r,
        ),
      );
      try {
        const res = await fetch(
          `/api/bases/${baseId}/tables/${tableId}/records/${recordId}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ fields: { [fieldName]: value } }),
          },
        );
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Failed to save");
        setRecords((rs) =>
          rs.map((r) => (r.id === recordId ? (data.record as Row) : r)),
        );
      } catch (e) {
        setError(e instanceof Error ? e.message : "Save failed");
        setRecords(prev);
      }
    },
    [baseId, tableId, records],
  );

  return (
    <div className="flex-1 flex flex-col">
      <div className="flex flex-wrap gap-3 items-end px-6 py-4 border-b border-black/10 dark:border-white/10">
        <label className="flex flex-col text-xs gap-1">
          <span className="text-black/60 dark:text-white/60">Base</span>
          <select
            className="min-w-56 border border-black/15 dark:border-white/20 rounded px-2 py-1 bg-white dark:bg-zinc-900"
            value={baseId}
            onChange={(e) => setBaseId(e.target.value)}
            disabled={loading === "bases"}
          >
            <option value="">
              {loading === "bases" ? "Loading…" : "Select a base"}
            </option>
            {bases.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col text-xs gap-1">
          <span className="text-black/60 dark:text-white/60">Table</span>
          <select
            className="min-w-56 border border-black/15 dark:border-white/20 rounded px-2 py-1 bg-white dark:bg-zinc-900"
            value={tableId}
            onChange={(e) => setTableId(e.target.value)}
            disabled={!baseId || loading === "tables"}
          >
            <option value="">
              {loading === "tables" ? "Loading…" : "Select a table"}
            </option>
            {tables.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="h-8 self-end px-3 border border-black/15 dark:border-white/20 rounded text-sm hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-50"
          onClick={loadRecords}
          disabled={!tableId || loading === "records"}
        >
          {loading === "records" ? "Loading…" : "Refresh"}
        </button>
        {error && (
          <div className="basis-full text-sm text-red-600 dark:text-red-400">
            {error}
          </div>
        )}
      </div>

      {currentTable ? (
        <DataGrid
          table={currentTable}
          records={records}
          onSave={handleSave}
          loading={loading === "records"}
        />
      ) : (
        <div className="flex-1 flex items-center justify-center text-black/50 dark:text-white/50 text-sm p-8">
          {loading === "bases"
            ? "Loading bases…"
            : bases.length === 0
              ? "No bases found. Make sure your token has schema.bases:read scope and has access to at least one base."
              : "Select a base and table to view records."}
        </div>
      )}
    </div>
  );
}

function DataGrid({
  table,
  records,
  onSave,
  loading,
}: {
  table: Table;
  records: Row[];
  onSave: (recordId: string, fieldName: string, value: unknown) => void;
  loading: boolean;
}) {
  return (
    <div className="flex-1 overflow-auto">
      <table className="min-w-full text-sm border-collapse">
        <thead className="sticky top-0 bg-zinc-50 dark:bg-zinc-900 z-10">
          <tr>
            <th className="text-left font-medium text-xs uppercase tracking-wide text-black/50 dark:text-white/50 px-3 py-2 border-b border-black/10 dark:border-white/10 w-20">
              Record
            </th>
            {table.fields.map((f) => (
              <th
                key={f.id}
                className="text-left font-medium text-xs uppercase tracking-wide text-black/50 dark:text-white/50 px-3 py-2 border-b border-black/10 dark:border-white/10 whitespace-nowrap"
                title={f.type}
              >
                <div className="flex items-center gap-2">
                  <span className="normal-case text-black dark:text-white text-sm font-semibold">
                    {f.name}
                  </span>
                  <span className="text-[10px] text-black/40 dark:text-white/40">
                    {f.type}
                  </span>
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {records.length === 0 && !loading && (
            <tr>
              <td
                colSpan={table.fields.length + 1}
                className="px-3 py-8 text-center text-black/50 dark:text-white/50"
              >
                No records.
              </td>
            </tr>
          )}
          {records.map((r) => (
            <tr
              key={r.id}
              className="border-b border-black/5 dark:border-white/5 hover:bg-black/2 dark:hover:bg-white/2"
            >
              <td className="px-3 py-1 text-xs font-mono text-black/50 dark:text-white/50 whitespace-nowrap">
                {r.id}
              </td>
              {table.fields.map((f) => (
                <td
                  key={f.id}
                  className="px-3 py-1 align-top border-l border-black/5 dark:border-white/5"
                >
                  <Cell
                    field={f}
                    value={r.fields[f.name]}
                    onSave={(v) => onSave(r.id, f.name, v)}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Cell({
  field,
  value,
  onSave,
}: {
  field: Field;
  value: unknown;
  onSave: (value: unknown) => void;
}) {
  const editable = EDITABLE_TYPES.has(field.type);

  if (!editable) {
    return (
      <span
        className="text-black/60 dark:text-white/60"
        title="Read-only field type"
      >
        {formatReadOnly(value)}
      </span>
    );
  }

  if (field.type === "checkbox") {
    return (
      <input
        type="checkbox"
        checked={Boolean(value)}
        onChange={(e) => onSave(e.target.checked)}
      />
    );
  }

  if (field.type === "singleSelect") {
    const options =
      (field.options?.choices as { id: string; name: string }[] | undefined) ??
      [];
    return (
      <select
        className="bg-transparent border border-transparent hover:border-black/15 dark:hover:border-white/20 rounded px-1 py-0.5 text-sm"
        value={typeof value === "string" ? value : ""}
        onChange={(e) => onSave(e.target.value || null)}
      >
        <option value="">—</option>
        {options.map((c) => (
          <option key={c.id} value={c.name}>
            {c.name}
          </option>
        ))}
      </select>
    );
  }

  if (field.type === "multipleSelects") {
    const current = Array.isArray(value) ? (value as string[]) : [];
    return (
      <MultiSelectCell
        field={field}
        current={current}
        onSave={(v) => onSave(v)}
      />
    );
  }

  return (
    <TextCell
      field={field}
      value={value}
      onSave={onSave}
    />
  );
}

function TextCell({
  field,
  value,
  onSave,
}: {
  field: Field;
  value: unknown;
  onSave: (value: unknown) => void;
}) {
  const initial = valueToInputString(value);
  const [draft, setDraft] = useState(initial);

  useEffect(() => {
    setDraft(initial);
  }, [initial]);

  const commit = () => {
    if (draft === initial) return;
    const parsed = parseByType(draft, field.type);
    onSave(parsed);
  };

  const inputType =
    field.type === "number" ||
    field.type === "percent" ||
    field.type === "currency" ||
    field.type === "rating" ||
    field.type === "duration"
      ? "number"
      : field.type === "email"
        ? "email"
        : field.type === "url"
          ? "url"
          : field.type === "date"
            ? "date"
            : field.type === "dateTime"
              ? "datetime-local"
              : "text";

  if (field.type === "multilineText" || field.type === "richText") {
    return (
      <textarea
        className="w-full min-w-[180px] bg-transparent border border-transparent hover:border-black/15 dark:hover:border-white/20 focus:border-black/30 dark:focus:border-white/30 rounded px-1 py-0.5 resize-y"
        rows={2}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
      />
    );
  }

  return (
    <input
      type={inputType}
      className="w-full min-w-[120px] bg-transparent border border-transparent hover:border-black/15 dark:hover:border-white/20 focus:border-black/30 dark:focus:border-white/30 rounded px-1 py-0.5"
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter" && inputType !== "datetime-local") {
          (e.currentTarget as HTMLInputElement).blur();
        }
      }}
    />
  );
}

function MultiSelectCell({
  field,
  current,
  onSave,
}: {
  field: Field;
  current: string[];
  onSave: (value: string[]) => void;
}) {
  const options =
    (field.options?.choices as { id: string; name: string }[] | undefined) ??
    [];
  const toggle = (name: string) => {
    const next = current.includes(name)
      ? current.filter((n) => n !== name)
      : [...current, name];
    onSave(next);
  };
  return (
    <div className="flex flex-wrap gap-1 max-w-xs">
      {options.map((c) => {
        const active = current.includes(c.name);
        return (
          <button
            key={c.id}
            type="button"
            onClick={() => toggle(c.name)}
            className={`text-xs rounded px-2 py-0.5 border ${
              active
                ? "bg-black text-white dark:bg-white dark:text-black border-black dark:border-white"
                : "border-black/15 dark:border-white/20 text-black/70 dark:text-white/70"
            }`}
          >
            {c.name}
          </button>
        );
      })}
    </div>
  );
}

function valueToInputString(value: unknown): string {
  if (value == null) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean")
    return String(value);
  return JSON.stringify(value);
}

function parseByType(draft: string, type: string): unknown {
  if (draft === "") return null;
  if (
    type === "number" ||
    type === "percent" ||
    type === "currency" ||
    type === "rating" ||
    type === "duration"
  ) {
    const n = Number(draft);
    return Number.isNaN(n) ? draft : n;
  }
  return draft;
}

function formatReadOnly(value: unknown): string {
  if (value == null) return "";
  if (Array.isArray(value)) {
    return value
      .map((v) =>
        typeof v === "object" && v && "name" in v
          ? String((v as { name: unknown }).name)
          : typeof v === "object"
            ? JSON.stringify(v)
            : String(v),
      )
      .join(", ");
  }
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}
