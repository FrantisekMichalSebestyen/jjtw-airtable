import { airtableFetch, AirtableRecord } from "@/lib/airtable";
import { errorResponse } from "@/lib/http";

const MAX_PAGES = 5;

export async function GET(
  req: Request,
  ctx: { params: Promise<{ baseId: string; tableId: string }> },
) {
  try {
    const { baseId, tableId } = await ctx.params;
    const url = new URL(req.url);
    const pageSize = url.searchParams.get("pageSize") ?? "50";

    const all: AirtableRecord[] = [];
    let offset: string | undefined;
    for (let i = 0; i < MAX_PAGES; i++) {
      const qs = new URLSearchParams({ pageSize });
      if (offset) qs.set("offset", offset);
      const data = await airtableFetch<{
        records: AirtableRecord[];
        offset?: string;
      }>(
        `/${encodeURIComponent(baseId)}/${encodeURIComponent(
          tableId,
        )}?${qs.toString()}`,
      );
      all.push(...(data.records ?? []));
      if (!data.offset) {
        offset = undefined;
        break;
      }
      offset = data.offset;
    }

    return Response.json({ records: all, nextOffset: offset ?? null });
  } catch (err) {
    return errorResponse(err);
  }
}
