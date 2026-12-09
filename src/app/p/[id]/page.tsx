import { Suspense } from "react";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { db } from "@/db";
import { proposals, users } from "@/db/schema";
import ClientProposalView from "@/components/ClientProposalView";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const metadata: Metadata = {
  title: "Client Proposal — ScopeCraft",
};

async function ProposalLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!db || !UUID_RE.test(id)) {
    notFound();
  }

  const rows = await db
    .select({
      id: proposals.id,
      status: proposals.status,
      approvedBy: proposals.approvedBy,
      approvedAt: proposals.approvedAt,
      paymentLink: proposals.paymentLink,
      content: proposals.contentJson,
      ownerPlanTier: users.planTier,
    })
    .from(proposals)
    .leftJoin(users, eq(proposals.userId, users.id))
    .where(eq(proposals.id, id))
    .limit(1);

  const row = rows[0];
  if (!row) {
    notFound();
  }

  const isWhiteLabel =
    row.ownerPlanTier === "pro" || row.ownerPlanTier === "lifetime";

  return (
    <ClientProposalView
      id={row.id}
      proposal={row.content}
      initialStatus={row.status}
      initialApprovedBy={row.approvedBy}
      initialApprovedAt={row.approvedAt ? row.approvedAt.toISOString() : null}
      paymentLink={row.paymentLink}
      isWhiteLabel={isWhiteLabel}
    />
  );
}

export default function PublicProposalPage(context: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-500">
          Loading proposal...
        </div>
      }
    >
      <ProposalLoader params={context.params} />
    </Suspense>
  );
}
