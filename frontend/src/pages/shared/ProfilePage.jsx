import React from 'react';
import { UserCircle, Building2, Mail, Phone, Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { PageHeader } from '../../components/ui/StatCard';
import { getRoleLabel, formatDateTime } from '../../utilities/format';

export default function ProfilePage() {
  const { user } = useAuth();

  return (
    <div className="max-w-2xl">
      <PageHeader title="Account Profile" description="Your active DropProof identity and organization linkage." />

      <div className="dp-card p-6 space-y-5">
        <div className="flex items-center gap-4 pb-5 border-b border-slate-100">
          <div className="h-14 w-14 rounded-2xl bg-navy-900 text-emerald-400 flex items-center justify-center text-xl font-bold">
            {user?.name?.charAt(0)?.toUpperCase() || <UserCircle className="h-7 w-7" />}
          </div>
          <div>
            <h2 className="text-xl font-bold text-navy-900">{user?.name}</h2>
            <span className="inline-block mt-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
              {getRoleLabel(user?.role)}
            </span>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 text-sm">
          <div className="rounded-lg bg-slate-50 p-3.5">
            <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5" /> Email
            </p>
            <p className="font-semibold text-navy-900 mt-1">{user?.email}</p>
          </div>
          <div className="rounded-lg bg-slate-50 p-3.5">
            <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5" /> Phone
            </p>
            <p className="font-semibold text-navy-900 mt-1">{user?.phone || 'Not provided'}</p>
          </div>
          <div className="rounded-lg bg-slate-50 p-3.5">
            <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5" /> Organization / Supplier
            </p>
            <p className="font-semibold text-navy-900 mt-1">
              {user?.organization?.name || user?.supplier?.companyName || 'Platform Administration'}
            </p>
          </div>
          <div className="rounded-lg bg-slate-50 p-3.5">
            <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5" /> Last Sign-In
            </p>
            <p className="font-semibold text-navy-900 mt-1">{formatDateTime(user?.lastLoginAt)}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
