import React from 'react';
import { Link } from 'react-router-dom';
import { Droplets, ShieldCheck, Calculator, FileCheck2 } from 'lucide-react';

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-slate-50">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex flex-col justify-between bg-navy-900 text-white p-12 relative overflow-hidden">
        <div className="absolute -top-24 -right-24 h-80 w-80 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="absolute bottom-0 left-0 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl" />

        <div className="relative">
          <Link to="/" className="inline-flex items-center gap-3">
            <div className="h-11 w-11 rounded-xl bg-emerald-500 flex items-center justify-center shadow-lg">
              <Droplets className="h-6 w-6 text-white" />
            </div>
            <div>
              <p className="text-xl font-bold tracking-tight">DropProof</p>
              <p className="text-[11px] text-emerald-400 font-semibold tracking-widest uppercase">
                Water Delivery Verification
              </p>
            </div>
          </Link>
        </div>

        <div className="relative space-y-6 my-auto">
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight">
            Every Litre Claimed.
            <br />
            <span className="text-emerald-400">Every Litre Accounted For.</span>
          </h1>
          <p className="text-navy-200 text-base leading-relaxed max-w-md">
            A shared, evidence-backed platform helping Indian apartment communities and tanker suppliers verify deliveries transparently and resolve discrepancies cleanly.
          </p>

          <div className="space-y-3.5 pt-2">
            {[
              {
                icon: ShieldCheck,
                title: 'OTP-Verified Gate Arrivals',
                desc: 'Confirm tanker arrival before unloading begins.',
              },
              {
                icon: Calculator,
                title: 'Tank Geometry Engine',
                desc: 'Automatic rectangular & cylindrical volume estimates from before/after depths.',
              },
              {
                icon: FileCheck2,
                title: 'Structured Dispute Resolution',
                desc: 'Compare ordered, declared, estimated & accepted litres with photo evidence.',
              },
            ].map(({ icon: Icon, title: t, desc }) => (
              <div key={t} className="flex items-start gap-3">
                <div className="h-9 w-9 rounded-lg bg-navy-800 border border-navy-700 flex items-center justify-center shrink-0">
                  <Icon className="h-4 w-4 text-emerald-400" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{t}</p>
                  <p className="text-xs text-navy-300">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-xs text-navy-400">
          Note: Tank volume calculations provide estimated values from manual depth readings — not certified physical measurements.
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="flex flex-col items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <Link to="/" className="lg:hidden inline-flex items-center gap-2.5 mb-8">
            <div className="h-9 w-9 rounded-xl bg-emerald-500 flex items-center justify-center">
              <Droplets className="h-5 w-5 text-white" />
            </div>
            <span className="text-lg font-bold text-navy-900">DropProof</span>
          </Link>

          <div className="mb-7">
            <h2 className="text-2xl font-bold text-navy-900 tracking-tight">{title}</h2>
            {subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}
          </div>

          <div className="dp-card p-6 sm:p-7">{children}</div>
        </div>
      </div>
    </div>
  );
}
