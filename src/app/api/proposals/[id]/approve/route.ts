import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { proposals } from "@/db/schema";

const ApproveSchema = z.object({
  signerName: z
    .string()
    .trim()
    .min(2, "Please enter your full name to approve")
    .max(120),
});

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!db) {
    return NextResponse.json(
      { error: "Database not configured" },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "Proposal not found" }, { status: 404 });
  }

  try {
    const body = await req.json();
    const parsed = ApproveSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid signer name" },
        { status: 400 }
      );
    }

    const existing = await db
      .select({ id: proposals.id, status: proposals.status })
      .from(proposals)
      .where(eq(proposals.id, id))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json({ error: "Proposal not found" }, { status: 404 });
    }

    if (existing[0].status === "won") {
      return NextResponse.json(
        { error: "This proposal has already been approved" },
        { status: 409 }
      );
    }

    const now = new Date();
    await db
      .update(proposals)
      .set({
        status: "won",
        approvedBy: parsed.data.signerName,
        approvedAt: now,
        updatedAt: now,
      })
      .where(eq(proposals.id, id));

    return NextResponse.json({
      ok: true,
      status: "won",
      approvedBy: parsed.data.signerName,
      approvedAt: now.toISOString(),
    });
  } catch (err) {
    console.error("Approve proposal error:", err);
    return NextResponse.json(
      { error: "Failed to approve proposal" },
      { status: 500 }
    );
  }
}

