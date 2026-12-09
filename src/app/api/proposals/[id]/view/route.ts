import { NextRequest, NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { proposals } from "@/db/schema";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!db) {
    return NextResponse.json({ ok: false });
  }

  const { id } = await context.params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ ok: false }, { status: 404 });
  }

  try {
    await db
      .update(proposals)
      .set({
        viewCount: sql`${proposals.viewCount} + 1`,
        lastViewedAt: new Date(),
      })
      .where(eq(proposals.id, id));

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.warn("View tracking failed:", err);
    return NextResponse.json({ ok: false });
  }
}

