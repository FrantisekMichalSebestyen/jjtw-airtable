const AIRTABLE_BASE_URL = "https://api.airtable.com/v0";

export class AirtableError extends Error {
  status: number;
  body: unknown;
  constructor(message: string, status: number, body: unknown) {
    super(message);
    this.status = status;
    this.body = body;
  }
}

function token(): string {
  const key = process.env.AIRTABLE_API_KEY;
  if (!key) {
    throw new AirtableError(
      "AIRTABLE_API_KEY is not set. Add it to .env.local.",
      500,
      null,
    );
  }
  return key;
}

export async function airtableFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const res = await fetch(`${AIRTABLE_BASE_URL}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token()}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
    cache: "no-store",
  });
  const text = await res.text();
  const body = text ? safeJson(text) : null;
  if (!res.ok) {
    const message =
      (body && typeof body === "object" && "error" in body
        ? JSON.stringify((body as { error: unknown }).error)
        : res.statusText) || "Airtable request failed";
    throw new AirtableError(message, res.status, body);
  }
  return body as T;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export type AirtableBase = {
  id: string;
  name: string;
  permissionLevel: string;
};

export type AirtableField = {
  id: string;
  name: string;
  type: string;
  description?: string;
  options?: Record<string, unknown>;
};

export type AirtableTable = {
  id: string;
  name: string;
  primaryFieldId: string;
  description?: string;
  fields: AirtableField[];
};

export type AirtableRecord = {
  id: string;
  createdTime: string;
  fields: Record<string, unknown>;
};

export type ListResponse<T> = {
  records?: T[];
  bases?: T[];
  tables?: T[];
  offset?: string;
};
