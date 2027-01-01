import React from 'react';
import { Link } from 'react-router-dom';
import {
  Droplets,
  ArrowRight,
  ShieldCheck,
  Calculator,
  Camera,
  Scale,
  Building2,
  Truck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getDefaultRouteForRole } from '../utilities/format';

export default function LandingPage() {
  const { isAuthenticated, user } = useAuth();

  return (
    <div className="min-h-screen bg-white text-navy-900">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-emerald-600 flex items-center justify-center">
              <Droplets className="h-5 w-5 text-white" />
            </div>
            <span className="text-lg font-bold tracking-tight">DropProof</span>
          </div>
          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Link to={getDefaultRouteForRole(user.role)} className="dp-btn-primary">
                Open Dashboard <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="dp-btn-secondary">
                  Sign In
                </Link>
                <Link to="/register" className="dp-btn-primary">
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="bg-navy-900 text-white py-20 sm:py-24 px-4 sm:px-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.18),transparent_45%)]" />
        <div className="max-w-7xl mx-auto relative grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full bg-navy-800 border border-navy-700 px-3.5 py-1.5 text-xs font-semibold text-emerald-400">
              Built for Indian Apartment Communities & Bulk Water Suppliers
            </span>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.1]">
              Every Litre Claimed.
              <br />
              <span className="text-emerald-400">Every Litre Accounted For.</span>
            </h1>
            <p className="text-navy-200 text-base sm:text-lg max-w-2xl leading-relaxed">
              Replace separate paper registers with a shared digital verification log. DropProof compares ordered, supplier-declared, estimated received, and customer-accepted water quantities with photographic evidence and structured dispute resolution.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link to="/register" className="dp-btn-primary px-6 py-3 text-base">
                Create Free Account <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-lg border border-navy-600 bg-navy-800 px-6 py-3 text-base font-semibold text-white hover:bg-navy-700 transition"
              >
                Try Demo Accounts
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl bg-white text-navy-900 p-6 shadow-2xl border border-slate-200 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase">Sample Reconciliation</p>
                  <p className="text-base font-bold text-navy-900">DLV-261225-DEMO · Block A Sump</p>
                </div>
                <span className="rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">
                  15% Shortfall
                </span>
              </div>
              <div className="space-y-3 text-xs">
                {[
                  { label: 'Ordered', val: '12,000 L', w: '100%', c: 'bg-navy-800' },
                  { label: 'Supplier Declared', val: '12,000 L', w: '100%', c: 'bg-sky-600' },
                  { label: 'Estimated Received (Δ0.51 m)', val: '10,200 L', w: '85%', c: 'bg-rose-600' },
                  { label: 'Customer Accepted', val: '10,200 L', w: '85%', c: 'bg-emerald-600' },
                ].map((row) => (
                  <div key={row.label}>
                    <div className="flex justify-between font-semibold mb-1">
                      <span className="text-slate-600">{row.label}</span>
                      <span>{row.val}</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                      <div className={`h-full rounded-full ${row.c}`} style={{ width: row.w }} />
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-slate-500 bg-slate-50 rounded-lg p-2.5">
                Formula: 5m × 4m × 0.51m × 1000 = 10,200 L estimated (manual reading estimate, not a certified measurement).
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Core Capabilities */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 max-w-7xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-3xl font-bold tracking-tight">End-to-End Delivery Accountability</h2>
          <p className="text-slate-500 mt-2">
            Designed around the real workflow of apartment RWAs and tanker fleet operators.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              icon: ShieldCheck,
              title: 'OTP Arrival Check',
              desc: 'Generate a 6-digit arrival OTP hashed in MongoDB to confirm tanker presence before unloading.',
            },
            {
              icon: Calculator,
              title: 'Tank Volume Engine',
              desc: 'Supports rectangular and vertical cylindrical tanks with strict boundary and negative-reading checks.',
            },
            {
              icon: Camera,
              title: 'Evidence Uploads',
              desc: 'Attach authenticated dipstick, meter, tanker plate, and delivery slip photos securely.',
            },
            {
              icon: Scale,
              title: 'Dispute Resolution',
              desc: 'Structured claim, supplier response, credit/top-up proposal, and full audit log trail.',
            },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="dp-card p-6">
              <div className="h-11 w-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-4">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="font-bold text-navy-900">{title}</h3>
              <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>

        {/* Role Overview */}
        <div className="mt-14 grid md:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-7 flex gap-4">
            <div className="h-11 w-11 rounded-xl bg-navy-900 text-white flex items-center justify-center shrink-0">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-navy-900">For Apartment RWAs</h3>
              <p className="text-sm text-slate-600 mt-1">
                Configure sumps & overhead tanks, place tanker orders, share gate OTPs, record before/after depths, detect shortfalls automatically, and raise evidence-backed disputes.
              </p>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-emerald-50/50 p-7 flex gap-4">
            <div className="h-11 w-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <Truck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-navy-900">For Tanker Suppliers</h3>
              <p className="text-sm text-slate-600 mt-1">
                Manage fleet & drivers, accept orders with declared volumes, verify arrival OTPs, review shared reading history, and respond transparently to discrepancy claims.
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 py-8 px-4 text-center text-xs text-slate-500">
        DropProof — Built with MongoDB, Express.js, React.js & Node.js for the Frigga Cloud Labs Software Developer Intern Assessment.
      </footer>
    </div>
  );
}
