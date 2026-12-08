import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, ArrowUpRight, Award, Gift, Heart, LayoutDashboard, LogOut, Package, Settings, Sparkles, UserCircle, type LucideIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../../context/useAuth';
import { usePoints } from '../../../context/PointsContext';
import { useWishlist } from '../../../context/WishlistContext';
import { myTier, type TierInfo } from '../../../services/shopApi';

const TIER_TONE: Record<string, string> = {
  Bronze: 'bg-[#f1e2d6] text-[#7a4a2a]', Silver: 'bg-[#e6e8ec] text-[#475060]', Gold: 'bg-[#fbeaa8] text-[#6f5200]', Platinum: 'bg-[#e4d7ee] text-[#3a1f4d]',
};

interface HeaderUserMenuProps {
  textColor: string;
  hoverBgColor: string;
  isDarkPage: boolean;
  cartItemCount: number;
}

export const HeaderUserMenu: React.FC<HeaderUserMenuProps> = ({
  textColor,
  hoverBgColor,
  isDarkPage,
  cartItemCount
}) => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const { totalPoints } = usePoints();
  const { getWishlistCount } = useWishlist();
  const [tier, setTier] = useState<TierInfo | null>(null);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const toggleUserMenu = useCallback(() => {
    setShowUserMenu(prev => !prev);
  }, []);

  const handleLogout = useCallback(async () => {
    try {
      await logout();
      setShowUserMenu(false);
      navigate('/');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  }, [logout, navigate]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setShowUserMenu(false);
      }
    };

    if (showUserMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showUserMenu]);

  // Load the customer's level the first time the menu opens, and let Escape close it
  useEffect(() => {
    if (!showUserMenu) return;
    if (!tier) myTier().then(setTier).catch(() => undefined);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setShowUserMenu(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [showUserMenu, tier]);

  const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.email || '';
  const close = () => setShowUserMenu(false);

  const initials = (fullName.split(/[\s@]+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('') || '?').toUpperCase();
  const wishCount = getWishlistCount();

  const links: { to: string; label: string; icon: LucideIcon; badge?: number }[] = [
    { to: '/orders', label: 'My orders', icon: Package },
    { to: '/wishlist', label: 'Wishlist', icon: Heart, badge: wishCount },
    { to: '/profile', label: 'Profile', icon: UserCircle },
    { to: '/client-center', label: 'Client Center', icon: Sparkles },
    { to: '/settings', label: 'Settings', icon: Settings },
    ...(user?.role === 'admin' ? [{ to: '/admin', label: 'Admin Dashboard', icon: LayoutDashboard }] : []),
  ];

  return (
    <div className="relative" ref={userMenuRef}>
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className={`
          hidden sm:flex items-center gap-2 px-3 py-2 rounded-full transition-all ${textColor} ${hoverBgColor}
        `}
        onClick={toggleUserMenu}
        aria-label="User menu"
        aria-haspopup="menu"
        aria-expanded={showUserMenu}
      >
        <User size={16} className="sm:w-[18px] sm:h-[18px] [filter:drop-shadow(0px_0px_1px_rgba(255,255,255,0.5))]" />
        <span className="text-sm font-medium max-w-[10rem] truncate">
          {user?.firstName ? `${user.firstName}${user.lastName ? ` ${user.lastName}` : ''}` : user?.email}
        </span>
      </motion.button>

      {/* User Menu Dropdown: white, plum type and hairlines, like the rest of the shop */}
      <AnimatePresence>
        {showUserMenu && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="absolute right-0 z-[100] mt-3 max-h-[calc(100dvh-5.5rem)] w-80 overflow-y-auto rounded-2xl bg-white text-left text-[#211527] shadow-[0_30px_60px_-15px_rgba(0,0,0,0.45)] ring-1 ring-[#211527]/10"
          >
            <div className="bg-gradient-to-br from-[#f6f3f8] to-[#f2ceff]/40 px-5 py-5">
              <div className="flex items-center gap-3">
                <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#211527] text-base font-bold tracking-wide text-white">{initials}</span>
                <div className="min-w-0">
                  <p className="truncate text-lg font-extrabold leading-tight">{fullName}</p>
                  <p className="truncate text-xs text-[#6b5a73]">{user?.email}</p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                {user?.role === 'admin' ? (
                  <span className="rounded-full bg-[#211527] px-3 py-1 text-white">Administrator</span>
                ) : (
                  <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 ${TIER_TONE[tier?.tier ?? 'Bronze']}`}>
                    <Award size={12} aria-hidden /> {tier?.tier ?? 'Member'}
                  </span>
                )}
                <span className="rounded-full bg-white/80 px-3 py-1 text-[#513a5c] ring-1 ring-[#211527]/10">{totalPoints} points</span>
              </div>
            </div>

            {cartItemCount > 0 && (
              <Link to="/checkout" onClick={close} className="flex items-center justify-between bg-[#211527] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-[#33203f]">
                Checkout · {cartItemCount} {cartItemCount === 1 ? 'item' : 'items'}
                <ArrowUpRight size={16} aria-hidden />
              </Link>
            )}

            <nav aria-label="Your account" role="menu" className="p-2">
              {links.map(({ to, label, icon: Icon, badge }) => (
                <Link
                  key={to}
                  to={to}
                  role="menuitem"
                  onClick={close}
                  className="group/row flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors hover:bg-[#f3eff5] focus-visible:bg-[#f3eff5] focus-visible:outline-none"
                >
                  <Icon size={17} aria-hidden className="text-[#6b5a73] transition group-hover/row:text-[#211527]" />
                  <span className="flex-1">{label}</span>
                  {badge ? <span className="rounded-full bg-[#211527] px-2 py-0.5 text-[11px] font-bold leading-4 text-white">{badge}</span> : null}
                </Link>
              ))}
            </nav>

            {user?.role !== 'admin' && (
              <Link to="/profile#rewards" onClick={close} className="mx-2 mb-2 flex items-center gap-3 rounded-xl bg-[#f2ceff]/50 px-3 py-3 transition hover:bg-[#f2ceff]/80">
                <Gift size={18} aria-hidden className="shrink-0 text-[#211527]" />
                <span className="text-xs leading-snug"><span className="block text-sm font-bold">Refer a friend</span>Share your link and win an Apple Watch</span>
              </Link>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-3 border-t border-[#211527]/10 px-5 py-3.5 text-left text-sm font-semibold text-[#6b5a73] transition-colors hover:bg-[#f3eff5] hover:text-[#211527]"
            >
              <LogOut size={16} aria-hidden /> Sign out
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};



