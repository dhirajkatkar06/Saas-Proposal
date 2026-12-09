import { NextRequest, NextResponse } from "next/server";
import { and, eq, gte, sql } from "drizzle-orm";
import { ProposalInputSchema } from "@/lib/proposal-types";
import { generateProposalWithAI } from "@/lib/proposal-generator";
import { db } from "@/db";
import { proposals, usageLogs } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

const FREE_MONTHLY_LIMIT = 2;
const DEMO_COOKIE = "scopecraft_demo_count";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = ProposalInputSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid proposal inputs",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const user = await getCurrentUser();
    const isPaid =
      user && (user.planTier === "pro" || user.planTier === "lifetime");

    if (user && db) {
      if (!isPaid) {
        const startOfMonth = new Date();
        startOfMonth.setUTCDate(1);
        startOfMonth.setUTCHours(0, 0, 0, 0);

        const usageRows = await db
          .select({ count: sql<number>`count(*)::int` })
          .from(usageLogs)
          .where(
            and(
              eq(usageLogs.userId, user.id),
              gte(usageLogs.createdAt, startOfMonth)
            )
          );

        const monthlyUsed = usageRows[0]?.count ?? 0;
        if (monthlyUsed >= FREE_MONTHLY_LIMIT) {
          return NextResponse.json(
            {
              error:
                "You've used your 2 free proposals this month. Upgrade to Pro for unlimited proposals.",
              code: "PAYWALL_LIMIT",
            },
            { status: 402 }
          );
        }
      }
    } else {
      // Anonymous visitor: allow 1 free try-before-signup preview
      const demoCount = Number(req.cookies.get(DEMO_COOKIE)?.value ?? "0");
      if (demoCount >= 1) {
        return NextResponse.json(
          {
            error:
              "Create a free account to save proposals and get 2 free generations every month.",
            code: "AUTH_REQUIRED",
          },
          { status: 401 }
        );
      }
    }

    const { proposal, modelUsed } = await generateProposalWithAI(parsed.data);

    let savedId: string | null = null;
    if (db) {
      try {
        if (user) {
          const inserted = await db
            .insert(proposals)
            .values({
              userId: user.id,
              title: proposal.title,
              clientName: parsed.data.clientName,
              serviceType: parsed.data.serviceType,
              currency: parsed.data.currency,
              totalAmount: proposal.totalBudget,
              paymentLink: parsed.data.paymentLink || null,
              contentJson: proposal,
            })
            .returning({ id: proposals.id });
          savedId = inserted[0]?.id ?? null;
        }

        await db.insert(usageLogs).values({
          userId: user?.id ?? null,
          action: "generate_proposal",
          modelUsed,
        });
      } catch (dbErr) {
        console.warn("DB save skipped:", dbErr);
      }
    }

    const res = NextResponse.json({
      id: savedId,
      proposal,
      modelUsed,
      usingFallback: modelUsed === "template-fallback",
    });

    if (!user) {
      const prev = Number(req.cookies.get(DEMO_COOKIE)?.value ?? "0");
      res.cookies.set(DEMO_COOKIE, String(prev + 1), {
        httpOnly: true,
        sameSite: "lax",
        maxAge: 60 * 60 * 24 * 30,
        path: "/",
      });
    }

    return res;
  } catch (error) {
    console.error("Generate API error:", error);
    return NextResponse.json(
      { error: "Failed to generate proposal. Please try again." },
      { status: 500 }
    );
  }
}
