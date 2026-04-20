import { airtableFetch, AirtableTable } from "@/lib/airtable";
import { errorResponse } from "@/lib/http";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ baseId: string }> },
) {
  try {
    const { baseId } = await ctx.params;
    const data = await airtableFetch<{ tables: AirtableTable[] }>(
      `/meta/bases/${encodeURIComponent(baseId)}/tables`,
    );
    return Response.json({ tables: data.tables ?? [] });
  } catch (err) {
    return errorResponse(err);
  }
}
