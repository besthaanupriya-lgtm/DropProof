import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Droplets,
  LayoutDashboard,
  ClipboardList,
  Truck,
  Database,
  AlertTriangle,
  ShieldCheck,
  UserCircle,
  LogOut,
  Menu,
  X,
  PackageCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getRoleLabel } from '../utilities/format';

function getNavItems(role) {
  if (role === 'supplier') {
    return [
      { to: '/supplier/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/supplier/orders', label: 'Order Requests', icon: ClipboardList },
      { to: '/deliveries', label: 'Deliveries', icon: PackageCheck },
      { to: '/supplier/vehicles', label: 'Fleet & Drivers', icon: Truck },
      { to: '/disputes', label: 'Disputes', icon: AlertTriangle },
      { to: '/profile', label: 'Profile', icon: UserCircle },
    ];
  }
  if (role === 'admin') {
    return [
      { to: '/admin/dashboard', label: 'Platform Overview', icon: ShieldCheck },
      { to: '/deliveries', label: 'All Deliveries', icon: PackageCheck },
      { to: '/disputes', label: 'All Disputes', icon: AlertTriangle },
      { to: '/profile', label: 'Profile', icon: UserCircle },
    ];
  }
  return [
    { to: '/apartment/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/apartment/orders', label: 'Water Orders', icon: ClipboardList },
    { to: '/deliveries', label: 'Deliveries', icon: PackageCheck },
    { to: '/apartment/tanks', label: 'Tanks', icon: Database },
    { to: '/disputes', label: 'Disputes', icon: AlertTriangle },
    { to: '/profile', label: 'Profile', icon: UserCircle },
  ];
}

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = getNavItems(user?.role);
  const orgLabel =
    user?.organization?.name || user?.supplier?.companyName || 'DropProof Platform';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-navy-900 text-white">
      <div className="flex items-center justify-between px-5 py-5 border-b border-navy-800">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-emerald-500 flex items-center justify-center shadow-sm">
            <Droplets className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="font-bold text-base tracking-tight leading-none">DropProof</p>
            <p className="text-[10px] text-emerald-400 font-medium tracking-wide mt-1">
              VERIFICATION PLATFORM
            </p>
          </div>
        </div>
        <button
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden rounded-lg p-1.5 text-navy-300 hover:bg-navy-800 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-4 py-3 border-b border-navy-800/80">
        <p className="text-[10px] uppercase tracking-wider text-navy-400 font-semibold">Workspace</p>
        <p className="text-sm font-semibold text-white truncate mt-0.5">{orgLabel}</p>
        <span className="inline-block mt-1 rounded bg-navy-800 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
          {getRoleLabel(user?.role)}
        </span>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-navy-200 hover:bg-navy-800 hover:text-white'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t border-navy-800">
        <div className="flex items-center gap-3 px-2 py-2 mb-2">
          <div className="h-8 w-8 rounded-full bg-navy-700 text-emerald-300 flex items-center justify-center text-xs font-bold shrink-0">
            {user?.name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate">{user?.name}</p>
            <p className="text-[11px] text-navy-300 truncate">{user?.email}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 rounded-lg bg-navy-800 px-3 py-2 text-xs font-semibold text-navy-100 hover:bg-rose-600 hover:text-white transition"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f4f7fb]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 fixed inset-y-0 left-0 z-30">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="w-64 shrink-0 shadow-xl">{renderSidebarContent()}</div>
          <div
            className="flex-1 bg-navy-950/60"
            onClick={() => setSidebarOpen(false)}
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-lg p-2 text-navy-800 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <p className="text-xs sm:text-sm text-slate-500 font-medium hidden sm:block">
              Every Litre Claimed. <span className="text-navy-900 font-semibold">Every Litre Accounted For.</span>
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Live Database Connected
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
