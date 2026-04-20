import { airtableFetch, AirtableRecord } from "@/lib/airtable";
import { errorResponse } from "@/lib/http";

export async function PATCH(
  req: Request,
  ctx: {
    params: Promise<{ baseId: string; tableId: string; recordId: string }>;
  },
) {
  try {
    const { baseId, tableId, recordId } = await ctx.params;
    const body = (await req.json()) as {
      fields: Record<string, unknown>;
      typecast?: boolean;
    };
    if (!body || typeof body.fields !== "object") {
      return Response.json(
        { error: "Body must include { fields: {...} }" },
        { status: 400 },
      );
    }
    const updated = await airtableFetch<AirtableRecord>(
      `/${encodeURIComponent(baseId)}/${encodeURIComponent(
        tableId,
      )}/${encodeURIComponent(recordId)}`,
      {
        method: "PATCH",
        body: JSON.stringify({
          fields: body.fields,
          typecast: body.typecast ?? true,
        }),
      },
    );
    return Response.json({ record: updated });
  } catch (err) {
    return errorResponse(err);
  }
}
