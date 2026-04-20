import { AirtableError } from "./airtable";

export function errorResponse(err: unknown): Response {
  if (err instanceof AirtableError) {
    return Response.json(
      { error: err.message, details: err.body },
      { status: err.status },
    );
  }
  const message = err instanceof Error ? err.message : "Unknown error";
  return Response.json({ error: message }, { status: 500 });
}
