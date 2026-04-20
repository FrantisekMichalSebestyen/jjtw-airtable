import { airtableFetch, AirtableBase } from "@/lib/airtable";
import { errorResponse } from "@/lib/http";

export async function GET() {
  try {
    const data = await airtableFetch<{ bases: AirtableBase[] }>(
      "/meta/bases",
    );
    return Response.json({ bases: data.bases ?? [] });
  } catch (err) {
    return errorResponse(err);
  }
}
