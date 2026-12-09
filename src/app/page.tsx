import ProposalBuilder from "@/components/ProposalBuilder";
import { CheckCircle2, Globe, Zap } from "lucide-react";

export default function HomePage() {
  const proUrl = process.env.POLAR_PRO_CHECKOUT_URL || "#pricing";
  const lifetimeUrl = process.env.POLAR_LIFETIME_CHECKOUT_URL || "#pricing";

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Navbar */}
      <header className="border-b border-slate-200 bg-white/90 backdrop-blur sticky top-0 z-20 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-indigo-600 text-white font-bold text-sm flex items-center justify-center">
              S
            </span>
            <span className="font-bold text-slate-900 tracking-tight">
              ScopeCraft
            </span>
            <span className="hidden sm:inline-block text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
              AI Proposal &amp; SOW
            </span>
          </div>
          <nav className="flex items-center gap-4 text-sm">
            <a
              href="#builder"
              className="text-slate-600 hover:text-slate-900 font-medium"
            >
              Generator
            </a>
            <a
              href="#pricing"
              className="text-slate-600 hover:text-slate-900 font-medium"
            >
              Pricing
            </a>
            <a
              href="#pricing"
              className="rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-3.5 py-2 transition"
            >
              Get Pro
            </a>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="bg-white border-b border-slate-200 py-10 sm:py-12 no-print">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold">
            <Zap className="w-3.5 h-3.5" />
            Built for Freelancers &amp; Agencies in US, Canada, India &amp; Global
          </div>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-slate-900">
            Turn 5 Bullet Points Into a Winning Client Proposal in 15 Seconds
          </h1>
          <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto">
            Stop spending 2 hours writing Scope of Work documents. Generate
            structured deliverables, scope-creep boundaries, milestone tables,
            and clean PDFs instantly.
          </p>
        </div>
      </section>

      {/* Interactive App Workspace */}
      <main id="builder" className="flex-1">
        <ProposalBuilder
          proCheckoutUrl={proUrl}
          lifetimeCheckoutUrl={lifetimeUrl}
        />
      </main>

      {/* Pricing Section (Polar.sh Ready) */}
      <section
        id="pricing"
        className="bg-white border-t border-slate-200 py-14 no-print"
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10 space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
              Simple, Pay-Once or Monthly Pricing
            </h2>
            <p className="text-sm text-slate-600 flex items-center justify-center gap-1.5">
              <Globe className="w-4 h-4 text-indigo-600" />
              Global checkout powered by Polar.sh (USD, CAD, INR, MYR cards supported)
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Free */}
            <div className="rounded-2xl border border-slate-200 p-6 flex flex-col justify-between">
              <div>
                <h3 className="font-semibold text-slate-900">Starter</h3>
                <p className="text-3xl font-bold text-slate-900 mt-2">$0</p>
                <p className="text-xs text-slate-500 mt-1">Try it before you pay</p>
                <ul className="mt-5 space-y-2.5 text-sm text-slate-600">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    2 free proposals / month
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    Inline editor &amp; PDF export
                  </li>
                </ul>
              </div>
              <a
                href="#builder"
                className="mt-6 block text-center rounded-xl border border-slate-300 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Start Free Above
              </a>
            </div>

            {/* Pro Monthly */}
            <div className="rounded-2xl border-2 border-indigo-600 p-6 flex flex-col justify-between relative bg-indigo-50/20">
              <span className="absolute -top-3 right-5 bg-indigo-600 text-white text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
                Most Popular
              </span>
              <div>
                <h3 className="font-semibold text-slate-900">Pro Monthly</h3>
                <p className="text-3xl font-bold text-slate-900 mt-2">
                  $15<span className="text-sm font-normal text-slate-500">/mo</span>
                </p>
                <p className="text-xs text-slate-500 mt-1">Cancel anytime</p>
                <ul className="mt-5 space-y-2.5 text-sm text-slate-600">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0" />
                    Unlimited AI proposals &amp; SOWs
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0" />
                    Cloud sync across devices
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0" />
                    Multi-currency (USD, CAD, INR, MYR)
                  </li>
                </ul>
              </div>
              <a
                href={proUrl}
                className="mt-6 block text-center rounded-xl bg-indigo-600 hover:bg-indigo-700 py-2.5 text-sm font-semibold text-white"
              >
                Upgrade to Pro
              </a>
            </div>

            {/* Lifetime */}
            <div className="rounded-2xl border border-slate-200 p-6 flex flex-col justify-between">
              <div>
                <h3 className="font-semibold text-slate-900">Early-Bird Lifetime</h3>
                <p className="text-3xl font-bold text-slate-900 mt-2">
                  $49<span className="text-sm font-normal text-slate-500"> once</span>
                </p>
                <p className="text-xs text-slate-500 mt-1">Pay once, own forever</p>
                <ul className="mt-5 space-y-2.5 text-sm text-slate-600">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    Everything in Pro forever
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    All future proposal templates
                  </li>
                </ul>
              </div>
              <a
                href={lifetimeUrl}
                className="mt-6 block text-center rounded-xl bg-slate-900 hover:bg-slate-800 py-2.5 text-sm font-semibold text-white"
              >
                Claim Lifetime Deal
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
