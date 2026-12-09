"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Sparkles,
  Download,
  Copy,
  Check,
  FileText,
  ShieldCheck,
  Loader2,
  Trash2,
  LogIn,
  LogOut,
  Crown,
  X,
  Link2,
  Eye,
  ImagePlus,
} from "lucide-react";
import {
  CURRENCIES,
  TONES,
  type Currency,
  type ProposalContent,
  type Tone,
} from "@/lib/proposal-types";

interface SavedProposal {
  id: string;
  createdAt: string;
  status?: string;
  approvedBy?: string | null;
  viewCount?: number;
  lastViewedAt?: string | null;
  paymentLink?: string | null;
  content: ProposalContent;
}

interface UserProfile {
  id: string;
  email: string;
  name: string | null;
  planTier: string;
  subscriptionStatus: string;
}

interface ProposalBuilderProps {
  proCheckoutUrl: string;
  lifetimeCheckoutUrl: string;
}

const STORAGE_KEY = "scopecraft_saved_proposals_v1";
const LOGO_STORAGE_KEY = "scopecraft_saved_logo_v1";
const FREE_LIMIT = 2;

const SAMPLE_INPUT = {
  senderName: "Apex Digital Studio",
  serviceType: "Next.js SaaS Web App & Stripe Integration",
  clientName: "Northstar Logistics Inc.",
  projectSummary:
    "- Build customer dashboard with role-based login\n- Integrate automated invoice & shipment tracking\n- Mobile-responsive UI with dark mode\n- Deploy to Vercel with CI/CD",
  timeline: "4 Weeks",
  budget: "3,500",
  currency: "USD" as Currency,
  tone: "Professional" as Tone,
};

export default function ProposalBuilder({
  proCheckoutUrl,
  lifetimeCheckoutUrl,
}: ProposalBuilderProps) {
  const [senderName, setSenderName] = useState(SAMPLE_INPUT.senderName);
  const [serviceType, setServiceType] = useState(SAMPLE_INPUT.serviceType);
  const [clientName, setClientName] = useState(SAMPLE_INPUT.clientName);
  const [projectSummary, setProjectSummary] = useState(SAMPLE_INPUT.projectSummary);
  const [timeline, setTimeline] = useState(SAMPLE_INPUT.timeline);
  const [budget, setBudget] = useState(SAMPLE_INPUT.budget);
  const [currency, setCurrency] = useState<Currency>(SAMPLE_INPUT.currency);
  const [tone, setTone] = useState<Tone>(SAMPLE_INPUT.tone);
  const [paymentLink, setPaymentLink] = useState("");
  const [logoUrl, setLogoUrl] = useState("");

  const [proposal, setProposal] = useState<ProposalContent | null>(null);
  const [activeProposalId, setActiveProposalId] = useState<string | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);
  const [savedList, setSavedList] = useState<SavedProposal[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [usingFallback, setUsingFallback] = useState(false);

  // Auth & Paywall state
  const [user, setUser] = useState<UserProfile | null>(null);
  const [monthlyUsed, setMonthlyUsed] = useState(0);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("register");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authName, setAuthName] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [paywallOpen, setPaywallOpen] = useState(false);

  const loadAccountData = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me");
      if (!res.ok) return;
      const data = await res.json();
      if (data.user) {
        setUser(data.user);
        setMonthlyUsed(data.monthlyUsed ?? 0);
        setSavedList(data.proposals ?? []);
        if (data.proposals?.length > 0) {
          setProposal((prev) => prev ?? data.proposals[0].content);
          setActiveProposalId((prev) => prev ?? data.proposals[0].id);
        }
      } else {
        setUser(null);
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed: SavedProposal[] = JSON.parse(raw);
          setSavedList(parsed);
          if (parsed.length > 0) {
            setProposal((prev) => prev ?? parsed[0].content);
          }
        }
      }
    } catch {
      // Ignore load errors
    }
  }, []);

  useEffect(() => {
    try {
      const savedLogo = localStorage.getItem(LOGO_STORAGE_KEY);
      if (savedLogo) setLogoUrl(savedLogo);
    } catch {
      // Ignore storage errors
    }
    loadAccountData();
  }, [loadAccountData]);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxH = 96;
        const maxW = 280;
        const scale = Math.min(maxW / img.width, maxH / img.height, 1);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/png");
        setLogoUrl(dataUrl);
        try {
          localStorage.setItem(LOGO_STORAGE_KEY, dataUrl);
        } catch {
          // Ignore storage errors
        }
      };
      if (typeof reader.result === "string") {
        img.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveLogo = () => {
    setLogoUrl("");
    try {
      localStorage.removeItem(LOGO_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const persistLocal = (list: SavedProposal[]) => {
    setSavedList(list);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch {
      // Ignore storage errors
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);

    try {
      const endpoint =
        authMode === "register" ? "/api/auth/register" : "/api/auth/login";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: authEmail,
          password: authPassword,
          name: authMode === "register" ? authName : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Authentication failed");
      }

      setAuthModalOpen(false);
      setAuthPassword("");
      await loadAccountData();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Auth error");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setMonthlyUsed(0);
    setSavedList([]);
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderName,
          serviceType,
          clientName,
          projectSummary,
          timeline,
          budget,
          currency,
          tone,
          paymentLink,
          logoUrl,
        }),
      });

      const data = await res.json();
      if (res.status === 401 && data.code === "AUTH_REQUIRED") {
        setAuthMode("register");
        setAuthModalOpen(true);
        return;
      }
      if (res.status === 402 && data.code === "PAYWALL_LIMIT") {
        setPaywallOpen(true);
        return;
      }
      if (!res.ok) {
        throw new Error(data.error || "Could not generate proposal");
      }

      setProposal(data.proposal);
      setActiveProposalId(data.id ?? null);
      setUsingFallback(Boolean(data.usingFallback));

      const newItem: SavedProposal = {
        id: data.id || crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        status: "draft",
        content: data.proposal,
      };

      if (user) {
        setSavedList((prev) => [newItem, ...prev]);
        setMonthlyUsed((prev) => prev + 1);
      } else {
        persistLocal([newItem, ...savedList].slice(0, 15));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const handleCopyText = async () => {
    if (!proposal) return;
    const text = [
      `# ${proposal.title}`,
      `Prepared for: ${proposal.preparedFor} | Prepared by: ${proposal.preparedBy} | Date: ${proposal.date}`,
      `Total Investment: ${proposal.totalBudget} (${proposal.currency})`,
      "",
      "## Executive Summary",
      proposal.executiveSummary,
      "",
      "## Objectives",
      ...proposal.objectives.map((o) => `- ${o}`),
      "",
      "## Scope of Work",
      ...proposal.scopeOfWork.map((s) => `- **${s.title}**: ${s.description}`),
      "",
      "## Out of Scope",
      ...proposal.outOfScope.map((o) => `- ${o}`),
      "",
      "## Milestones & Payment Schedule",
      ...proposal.milestones.map(
        (m) => `- ${m.phase} (${m.timeline}) — ${m.deliverable} [${m.paymentPercent}%]`
      ),
      "",
      "## Payment Terms",
      proposal.paymentTerms,
      "",
      "## Next Steps",
      ...proposal.nextSteps.map((n, i) => `${i + 1}. ${n}`),
    ].join("\n");

    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyClientLink = async () => {
    if (!activeProposalId) return;
    const url = `${window.location.origin}/p/${activeProposalId}`;
    await navigator.clipboard.writeText(url);
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2000);
  };

  const handleDeleteSaved = async (id: string) => {
    if (user) {
      await fetch(`/api/proposals/${id}`, { method: "DELETE" });
      setSavedList((prev) => prev.filter((item) => item.id !== id));
    } else {
      persistLocal(savedList.filter((item) => item.id !== id));
    }
  };

  const isPaid =
    user && (user.planTier === "pro" || user.planTier === "lifetime");
  const remainingFree = user
    ? Math.max(0, FREE_LIMIT - monthlyUsed)
    : Math.max(0, 1 - savedList.length);

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Account Status Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 bg-white rounded-xl border border-slate-200 px-4 py-2.5 no-print">
        {user ? (
          <>
            <div className="flex items-center gap-2.5 text-xs">
              <span className="font-medium text-slate-800">
                {user.name || user.email}
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold ${
                  isPaid
                    ? "bg-amber-100 text-amber-800"
                    : "bg-slate-100 text-slate-700"
                }`}
              >
                {isPaid && <Crown className="w-3 h-3" />}
                {user.planTier.toUpperCase()}
              </span>
              {!isPaid && (
                <span className="text-slate-500">
                  {remainingFree} free left this month
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {!isPaid && (
                <button
                  type="button"
                  onClick={() => setPaywallOpen(true)}
                  className="rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-3 py-1.5 cursor-pointer"
                >
                  Upgrade to Pro
                </button>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1 text-xs text-slate-600 hover:text-slate-900 px-2 py-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="text-xs text-slate-600">
              Try 1 free proposal instantly, or sign in to save proposals to the cloud (2 free/month).
            </p>
            <button
              type="button"
              onClick={() => {
                setAuthMode("login");
                setAuthModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              Sign In / Create Account
            </button>
          </>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Panel: 5-Field Generator + Saved History */}
        <div className="lg:col-span-5 space-y-6 no-print">
          <form
            onSubmit={handleGenerate}
            className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-indigo-600" />
                Project Details
              </h2>
              <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700">
                {isPaid ? "Unlimited Pro" : `${remainingFree} free left`}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Your Name / Agency
                </label>
                <input
                  type="text"
                  required
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="e.g. Apex Studio"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Client Name
                </label>
                <input
                  type="text"
                  required
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="e.g. Acme Corp"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Service Type
              </label>
              <input
                type="text"
                required
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="e.g. Shopify Store Redesign, SEO Audit"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Key Deliverables / Bullet Points
              </label>
              <textarea
                rows={4}
                required
                value={projectSummary}
                onChange={(e) => setProjectSummary(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="- Build landing page&#10;- Connect payment gateway&#10;- Mobile optimization"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Timeline
                </label>
                <input
                  type="text"
                  required
                  value={timeline}
                  onChange={(e) => setTimeline(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="4 Weeks"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Budget
                </label>
                <input
                  type="text"
                  required
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="2,500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Currency
                </label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as Currency)}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Proposal Tone
              </label>
              <div className="grid grid-cols-3 gap-2">
                {TONES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTone(t)}
                    className={`py-1.5 px-3 rounded-lg text-xs font-medium border transition ${
                      tone === t
                        ? "bg-indigo-600 text-white border-indigo-600"
                        : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Your Logo <span className="text-slate-400">(optional, appears on PDF &amp; link)</span>
              </label>
              <div className="flex items-center gap-3">
                <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <ImagePlus className="w-3.5 h-3.5 text-indigo-600" />
                  {logoUrl ? "Change Logo" : "Upload Logo"}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                </label>
                {logoUrl && (
                  <div className="flex items-center gap-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={logoUrl}
                      alt="Uploaded logo"
                      className="h-8 max-w-[120px] object-contain rounded border border-slate-200 bg-white p-0.5"
                    />
                    <button
                      type="button"
                      onClick={handleRemoveLogo}
                      className="text-xs text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Deposit / Payment Link <span className="text-slate-400">(optional)</span>
              </label>
              <input
                type="url"
                value={paymentLink}
                onChange={(e) => setPaymentLink(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="https://buy.stripe.com/... or PayPal/Razorpay link"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Shown as a &quot;Pay Kickoff Deposit&quot; button right after your client approves.
              </p>
            </div>

            {error && (
              <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg p-2.5">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-semibold py-3 px-4 text-sm transition shadow-sm cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Generating Proposal & SOW...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Generate Proposal in 15s
                </>
              )}
            </button>

            {usingFallback && (
              <p className="text-[11px] text-slate-500 text-center">
                Running in instant template mode. Add <code className="font-mono">GEMINI_API_KEY</code> in <code className="font-mono">.env.local</code> for live AI writing.
              </p>
            )}
          </form>

          {/* Saved Proposals */}
          {savedList.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">
                {user ? "Cloud Saved Proposals" : "Recent Proposals"} ({savedList.length})
              </h3>
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {savedList.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-100 hover:bg-slate-50"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setProposal(item.content);
                        setActiveProposalId(user ? item.id : null);
                      }}
                      className="text-left flex-1 min-w-0 cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs font-medium text-slate-900 truncate">
                          {item.content.title}
                        </p>
                        {item.status === "won" && (
                          <span className="shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                            WON
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 flex flex-wrap items-center gap-x-2">
                        <span>{item.content.totalBudget} • {item.content.date}</span>
                        {user && typeof item.viewCount === "number" && (
                          <span className="inline-flex items-center gap-0.5 text-indigo-600 font-medium">
                            <Eye className="w-3 h-3" />
                            {item.viewCount} {item.viewCount === 1 ? "view" : "views"}
                          </span>
                        )}
                        {item.approvedBy && (
                          <span className="text-emerald-700 font-medium">
                            • Signed by {item.approvedBy}
                          </span>
                        )}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSaved(item.id)}
                      aria-label="Delete proposal"
                      className="text-slate-400 hover:text-red-600 p-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Panel: Live Editable Proposal Document & PDF Export */}
        <div className="lg:col-span-7">
          {proposal ? (
            <div className="space-y-4">
              {/* Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-xl border border-slate-200 px-4 py-3 no-print">
                <span className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Click any text below to edit before exporting
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {user && activeProposalId && (
                    <button
                      type="button"
                      onClick={handleCopyClientLink}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 text-xs font-semibold text-indigo-700 cursor-pointer"
                    >
                      {linkCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          Client Link Copied
                        </>
                      ) : (
                        <>
                          <Link2 className="w-3.5 h-3.5" />
                          Copy Client Link
                        </>
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleCopyText}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy Text
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download PDF
                  </button>
                </div>
              </div>

              {/* Printable / Editable Document */}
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
                    <h1
                      contentEditable
                      suppressContentEditableWarning
                      className="text-2xl font-bold text-slate-900 mt-1 outline-none focus:bg-indigo-50/40 rounded"
                    >
                      {proposal.title}
                    </h1>
                    <p className="text-sm text-slate-500 mt-2">
                      Prepared for <strong className="text-slate-800">{proposal.preparedFor}</strong> by{" "}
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
                  <p
                    contentEditable
                    suppressContentEditableWarning
                    className="text-sm leading-relaxed text-slate-700 outline-none focus:bg-indigo-50/40 rounded"
                  >
                    {proposal.executiveSummary}
                  </p>
                </section>

                <section>
                  <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 mb-2">
                    2. Project Objectives
                  </h2>
                  <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700">
                    {proposal.objectives.map((obj, idx) => (
                      <li
                        key={idx}
                        contentEditable
                        suppressContentEditableWarning
                        className="outline-none focus:bg-indigo-50/40 rounded"
                      >
                        {obj}
                      </li>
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
                        <h3
                          contentEditable
                          suppressContentEditableWarning
                          className="text-sm font-semibold text-slate-900 outline-none focus:bg-indigo-50/40 rounded"
                        >
                          {item.title}
                        </h3>
                        <p
                          contentEditable
                          suppressContentEditableWarning
                          className="text-xs text-slate-600 mt-1 leading-relaxed outline-none focus:bg-indigo-50/40 rounded"
                        >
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
                      <li
                        key={idx}
                        contentEditable
                        suppressContentEditableWarning
                        className="outline-none focus:bg-indigo-50/40 rounded"
                      >
                        {item}
                      </li>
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
                  <p
                    contentEditable
                    suppressContentEditableWarning
                    className="text-xs text-slate-600 mt-3 outline-none focus:bg-indigo-50/40 rounded"
                  >
                    {proposal.paymentTerms}
                  </p>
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
                  {!isPaid && (
                    <span className="no-print">Created with ScopeCraft</span>
                  )}
                </footer>
              </article>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="text-base font-semibold text-slate-900">
                Your Client-Ready Proposal Appears Here
              </h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto">
                Fill in the 5 project fields on the left (or use the pre-filled sample) and click{" "}
                <strong>Generate Proposal in 15s</strong> to see the live editable SOW &amp; PDF.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Auth Modal */}
      {authModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md p-6 relative space-y-4">
            <button
              type="button"
              onClick={() => setAuthModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                {authMode === "register"
                  ? "Create your free account"
                  : "Sign in to ScopeCraft"}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Save proposals to the cloud and get 2 free AI proposals every month.
              </p>
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-3">
              {authMode === "register" && (
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Name (optional)
                  </label>
                  <input
                    type="text"
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    placeholder="Your name"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  placeholder="you@example.com"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  placeholder="At least 6 characters"
                />
              </div>

              {authError && (
                <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg p-2">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 text-sm cursor-pointer"
              >
                {authLoading
                  ? "Please wait..."
                  : authMode === "register"
                  ? "Create Free Account"
                  : "Sign In"}
              </button>
            </form>

            <p className="text-xs text-center text-slate-500">
              {authMode === "register" ? (
                <>
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => setAuthMode("login")}
                    className="text-indigo-600 font-semibold cursor-pointer"
                  >
                    Sign in
                  </button>
                </>
              ) : (
                <>
                  New here?{" "}
                  <button
                    type="button"
                    onClick={() => setAuthMode("register")}
                    className="text-indigo-600 font-semibold cursor-pointer"
                  >
                    Create free account
                  </button>
                </>
              )}
            </p>
          </div>
        </div>
      )}

      {/* Paywall Modal */}
      {paywallOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md p-6 relative space-y-4">
            <button
              type="button"
              onClick={() => setPaywallOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <Crown className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Unlock Unlimited Proposals
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                You&apos;ve reached the 2 free proposals/month limit. Upgrade to generate unlimited client proposals &amp; SOWs.
              </p>
            </div>
            <div className="space-y-2.5 pt-1">
              <a
                href={proCheckoutUrl}
                className="block w-full text-center rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 text-sm"
              >
                Upgrade to Pro — $15/month
              </a>
              <a
                href={lifetimeCheckoutUrl}
                className="block w-full text-center rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2.5 text-sm"
              >
                Claim Early-Bird Lifetime — $49 once
              </a>
            </div>
            <p className="text-[11px] text-center text-slate-500">
              Use the same email ({user?.email}) at checkout for instant activation.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
