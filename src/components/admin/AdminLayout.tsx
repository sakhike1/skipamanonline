import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { ExternalLink, LogOut } from 'lucide-react';
import { useAuth } from '../../context/useAuth';
import { adminApi } from '../../services/adminApi';
import { useLoad } from './ui';

const NAV = [
  { to: '/admin', label: 'Overview', end: true },
  { to: '/admin/orders', label: 'Orders' },
  { to: '/admin/products', label: 'Products' },
  { to: '/admin/tickets', label: 'Requests' },
  { to: '/admin/subscribers', label: 'Newsletter' },
];

const round =
  'grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white text-[#211527] ring-1 ring-[#211527]/10 transition hover:bg-[#211527] hover:text-white';

const AdminLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  // Orders waiting for someone: unpaid ones to chase and paid ones to start
  const { data: orders } = useLoad(adminApi.orders, 30000);
  const waiting = orders?.filter((o) => o.status === 'PENDING_PAYMENT' || o.status === 'PAID').length ?? 0;

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#f4f1f6] text-[#211527]">
      <header className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-4 sm:px-6">
        <p className="mr-auto text-2xl font-black tracking-tighter">
          SKIPAMAN <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#6b4a7a]">Admin</span>
        </p>
        <nav aria-label="Admin" className="order-last flex w-full gap-2 overflow-x-auto pb-1 lg:order-none lg:w-auto lg:pb-0">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                `whitespace-nowrap rounded-full px-5 py-3 text-sm font-semibold transition ${
                  isActive ? 'bg-[#211527] text-white' : 'bg-white text-[#211527] ring-1 ring-[#211527]/10 hover:ring-[#211527]/40'
                }`
              }
            >
              {n.label}
              {n.label === 'Orders' && waiting > 0 && (
                <span className="ml-2 rounded-full bg-[#ff8a3d] px-2 py-0.5 text-xs font-bold text-[#211527]">
                  {waiting}
                  <span className="sr-only"> waiting</span>
                </span>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-2 lg:ml-auto">
          <span className="hidden max-w-[14rem] truncate text-xs text-[#6b5a73] xl:inline">{user?.email}</span>
          <a href="/" target="_blank" rel="noopener noreferrer" className={round} aria-label="View storefront" title="View storefront">
            <ExternalLink size={17} aria-hidden />
          </a>
          <button type="button" onClick={() => void handleLogout()} className={round} aria-label="Sign out" title="Sign out">
            <LogOut size={17} aria-hidden />
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pb-16 pt-2 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
};

export default AdminLayout;
