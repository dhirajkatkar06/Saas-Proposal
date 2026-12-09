"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { CheckCircle2, Download, PenLine, Loader2, ExternalLink } from "lucide-react";
import type { ProposalContent } from "@/lib/proposal-types";

interface ClientProposalViewProps {
  id: string;
  proposal: ProposalContent;
  initialStatus: string;
  initialApprovedBy: string | null;
  initialApprovedAt: string | null;
  paymentLink: string | null;
  isWhiteLabel?: boolean;
}

export default function ClientProposalView({
  id,
  proposal,
  initialStatus,
  initialApprovedBy,
  initialApprovedAt,
  paymentLink,
  isWhiteLabel = false,
}: ClientProposalViewProps) {
  const [status, setStatus] = useState(initialStatus);
  const [approvedBy, setApprovedBy] = useState(initialApprovedBy);
  const [approvedAt, setApprovedAt] = useState(initialApprovedAt);
  const [signerName, setSignerName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isWon = status === "won";

  useEffect(() => {
    fetch(`/api/proposals/${id}/view`, { method: "POST" }).catch(() => {});
  }, [id]);

  const handleApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch(`/api/proposals/${id}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ signerName }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not approve proposal");
      }
      setStatus("won");
      setApprovedBy(data.approvedBy);
      setApprovedAt(data.approvedAt);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Approval failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-xl border border-slate-200 px-5 py-3 no-print">
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-medium text-slate-500">
              Prepared by <strong className="text-slate-900">{proposal.preparedBy}</strong>
            </span>
            {isWon && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Approved
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download PDF
          </button>
        </div>

        {/* Proposal Document */}
        <article className="print-document bg-white rounded-2xl border border-slate-200 shadow-sm p-8 sm:p-10 space-y-7 text-slate-800">
          <header className="border-b border-slate-200 pb-6 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div>
              {proposal.logoUrl && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={proposal.logoUrl}
                  alt={`${proposal.preparedBy} logo`}
                  className="h-11 max-w-[180px] object-contain mb-3"
                />
              )}
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                Project Proposal &amp; Scope of Work
              </p>
              <h1 className="text-2xl font-bold text-slate-900 mt-1">
                {proposal.title}
              </h1>
              <p className="text-sm text-slate-500 mt-2">
                Prepared for{" "}
                <strong className="text-slate-800">{proposal.preparedFor}</strong>{" "}
                by{" "}
                <strong className="text-slate-800">{proposal.preparedBy}</strong>
              </p>
            </div>
            <div className="sm:text-right shrink-0">
              <p className="text-xs text-slate-500">{proposal.date}</p>
              <p className="text-xs uppercase tracking-wider text-slate-500 mt-2">
                Total Investment
              </p>
              <p className="text-2xl font-bold text-slate-900">
                {proposal.totalBudget}
              </p>
            </div>
          </header>

          <section>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 mb-2">
              1. Executive Summary
            </h2>
            <p className="text-sm leading-relaxed text-slate-700">
              {proposal.executiveSummary}
            </p>
          </section>

          <section>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 mb-2">
              2. Project Objectives
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700">
              {proposal.objectives.map((obj, idx) => (
                <li key={idx}>{obj}</li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 mb-3">
              3. Scope of Work &amp; Deliverables
            </h2>
            <div className="space-y-3">
              {proposal.scopeOfWork.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5"
                >
                  <h3 className="text-sm font-semibold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 mb-2">
              4. Out of Scope (Boundary Protection)
            </h2>
            <ul className="list-disc pl-5 space-y-1 text-xs text-slate-600">
              {proposal.outOfScope.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 mb-3">
              5. Milestones &amp; Payment Schedule
            </h2>
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-700 font-semibold">
                  <tr>
                    <th className="py-2.5 px-3">Phase</th>
                    <th className="py-2.5 px-3">Deliverable</th>
                    <th className="py-2.5 px-3">Timeline</th>
                    <th className="py-2.5 px-3 text-right">Payment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {proposal.milestones.map((m, idx) => (
                    <tr key={idx}>
                      <td className="py-2.5 px-3 font-medium text-slate-900">
                        {m.phase}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">
                        {m.deliverable}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">
                        {m.timeline}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold text-slate-900">
                        {m.paymentPercent}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-slate-600 mt-3">{proposal.paymentTerms}</p>
          </section>

          <section className="border-t border-slate-200 pt-5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 mb-2">
              6. Next Steps
            </h2>
            <ol className="list-decimal pl-5 space-y-1 text-xs text-slate-700">
              {proposal.nextSteps.map((step, idx) => (
                <li key={idx}>{step}</li>
              ))}
            </ol>
          </section>

          <footer className="border-t border-slate-100 pt-4 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
            <span>
              &copy; {new Date().getFullYear()} {proposal.preparedBy} &bull; Confidential Proposal Prepared for {proposal.preparedFor}
            </span>
            {!isWhiteLabel && (
              <Link
                href="/"
                className="hover:text-indigo-600 transition no-print"
              >
                Powered by ScopeCraft
              </Link>
            )}
          </footer>
        </article>

        {/* Client Approve & Sign Card */}
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 no-print">
          {isWon ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold">
                    Proposal Approved &amp; Signed
                  </h3>
                  <p className="text-xs text-emerald-700 mt-1">
                    Signed by <strong>{approvedBy}</strong>
                    {approvedAt
                      ? ` on ${new Date(approvedAt).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })}`
                      : ""}
                    .
                  </p>
                </div>
              </div>
              {paymentLink && (
                <a
                  href={paymentLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-4 py-2.5 text-xs shrink-0"
                >
                  Pay Kickoff Deposit
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          ) : (
            <form onSubmit={handleApprove} className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <PenLine className="w-4 h-4 text-indigo-600" />
                  Approve &amp; Sign Proposal
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  By signing below, you confirm the Scope of Work, Timeline, and{" "}
                  {proposal.totalBudget} investment.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  required
                  minLength={2}
                  value={signerName}
                  onChange={(e) => setSignerName(e.target.value)}
                  placeholder="Type your full name to sign"
                  className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold px-5 py-2.5 text-sm cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Approving...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      Approve Proposal
                    </>
                  )}
                </button>
              </div>

              {error && (
                <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg p-2.5">
                  {error}
                </p>
              )}
            </form>
          )}
        </section>
      </div>
    </div>
  );
}

