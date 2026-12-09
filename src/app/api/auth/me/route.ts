import { NextResponse } from "next/server";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db";
import { proposals, usageLogs } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || !db) {
    return NextResponse.json({ user: null, proposals: [], monthlyUsed: 0 });
  }

  const startOfMonth = new Date();
  startOfMonth.setUTCDate(1);
  startOfMonth.setUTCHours(0, 0, 0, 0);

  const [savedRows, usageRows] = await Promise.all([
    db
      .select({
        id: proposals.id,
        createdAt: proposals.createdAt,
        status: proposals.status,
        approvedBy: proposals.approvedBy,
        approvedAt: proposals.approvedAt,
        viewCount: proposals.viewCount,
        lastViewedAt: proposals.lastViewedAt,
        paymentLink: proposals.paymentLink,
        content: proposals.contentJson,
      })
      .from(proposals)
      .where(eq(proposals.userId, user.id))
      .orderBy(desc(proposals.createdAt))
      .limit(30),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(usageLogs)
      .where(
        and(
          eq(usageLogs.userId, user.id),
          gte(usageLogs.createdAt, startOfMonth)
        )
      ),
  ]);

  return NextResponse.json({
    user,
    proposals: savedRows,
    monthlyUsed: usageRows[0]?.count ?? 0,
  });
}

