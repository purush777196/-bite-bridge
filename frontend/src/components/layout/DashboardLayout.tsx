'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bell,
  CheckCheck,
  ChevronRight,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Search,
  ShieldAlert,
  Sun,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { useAuthStore } from '@/stores/authStore';
import { usePlatformStore } from '@/stores/platformStore';
import { ROLE_LABELS, ROLE_ROUTES } from '@/constants';
import { DEMO_ACCOUNTS_META } from '@/mocks';
import type { UserRole } from '@/types';
import { cn, getInitials, getRelativeTime } from '@/utils';

export interface SidebarNavItem {
  id: string;
  label: string;
  icon: ReactNode;
  badge?: string | number;
}

interface DashboardLayoutProps {
  requiredRole: UserRole;
  title: string;
  subtitle?: string;
  navItems: SidebarNavItem[];
  activeTab: string;
  onTabChange: (tabId: string) => void;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  headerActions?: ReactNode;
  children: ReactNode;
}

export function DashboardLayout({
  requiredRole,
  title,
  subtitle,
  navItems,
  activeTab,
  onTabChange,
  searchQuery,
  onSearchChange,
  headerActions,
  children,
}: DashboardLayoutProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isAuthenticated, hasHydrated, theme, toggleTheme, loginAsRole, logout } = useAuthStore();
  const { notifications, markNotificationRead, markAllNotificationsRead, resetDemoState } = usePlatformStore();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => {
    if (!hasHydrated) return;
    if (!isAuthenticated || !user) {
      router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
      return;
    }
    if (user.role !== requiredRole) {
      router.replace(`/unauthorized?expected=${requiredRole}&current=${user.role}`);
    }
  }, [hasHydrated, isAuthenticated, user, requiredRole, router, pathname]);

  if (!hasHydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FFF7ED] dark:bg-[#0B1120]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-orange-200 border-t-[#F97316]" />
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">Loading BiteBridge Workspace...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user || user.role !== requiredRole) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FFF7ED] p-6 dark:bg-[#0B1120]">
        <div className="max-w-md rounded-2xl border border-orange-100 bg-white p-6 text-center shadow-lg dark:border-slate-800 dark:bg-slate-900">
          <ShieldAlert className="mx-auto h-10 w-10 text-[#F97316]" />
          <h2 className="mt-3 font-heading text-lg font-bold text-slate-900 dark:text-white">Verifying Role Access</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Redirecting you based on your active demo session...
          </p>
        </div>
      </div>
    );
  }

  const userNotifs = notifications.filter((n) => n.userId === user.id || n.type === 'system_alert');
  const unreadCount = userNotifs.filter((n) => !n.isRead).length;
  const activeTabLabel = navItems.find((item) => item.id === activeTab)?.label ?? 'Overview';

  const SidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-orange-100 px-4 dark:border-slate-800">
        {!collapsed ? <BrandLogo size="sm" showTagline /> : <BrandLogo size="sm" className="[&_span:last-child]:hidden" />}
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-label="Toggle sidebar width"
          className="hidden rounded-lg p-1.5 text-slate-400 hover:bg-orange-50 hover:text-slate-700 lg:inline-flex dark:hover:bg-slate-800"
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close sidebar"
          className="rounded-lg p-1.5 text-slate-400 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {!collapsed && (
        <div className="mx-3 mt-3 rounded-xl border border-orange-100 bg-orange-50/70 px-3 py-2 dark:border-slate-800 dark:bg-slate-800/70">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#F97316]">Demo Role Active</p>
          <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">{ROLE_LABELS[requiredRole]}</p>
        </div>
      )}

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Dashboard navigation">
        {navItems.map((item) => {
          const isActive = item.id === activeTab;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onTabChange(item.id);
                setMobileOpen(false);
              }}
              title={collapsed ? item.label : undefined}
              className={cn(
                'flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition',
                isActive
                  ? 'bg-[#F97316] text-white shadow-sm shadow-orange-500/25'
                  : 'text-slate-600 hover:bg-orange-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
              )}
            >
              <span className="flex items-center gap-3 min-w-0">
                <span className="shrink-0">{item.icon}</span>
                {!collapsed && <span className="truncate">{item.label}</span>}
              </span>
              {!collapsed && item.badge !== undefined && Number(item.badge) > 0 && (
                <span
                  className={cn(
                    'rounded-full px-2 py-0.5 text-[11px] font-bold',
                    isActive ? 'bg-white/25 text-white' : 'bg-orange-100 text-[#F97316] dark:bg-orange-500/20'
                  )}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-orange-100 p-3 dark:border-slate-800">
        {!collapsed && (
          <button
            type="button"
            onClick={() => {
              resetDemoState();
              toast.success('All mock platform data restored to initial defaults.');
            }}
            className="mb-2 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Demo Data
          </button>
        )}
        <Link
          href="/"
          className="flex items-center justify-center rounded-xl border border-orange-200 py-2 text-xs font-semibold text-slate-700 transition hover:bg-orange-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          {collapsed ? 'Home' : 'Back to Public Site'}
        </Link>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#FFF7ED] dark:bg-[#0B1120]">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden shrink-0 border-r border-orange-100 bg-white transition-all duration-200 lg:block dark:border-slate-800 dark:bg-slate-900',
          collapsed ? 'w-[74px]' : 'w-64'
        )}
      >
        <div className="sticky top-0 h-screen">{SidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/60" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 w-72 bg-white dark:bg-slate-900">{SidebarContent}</aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-orange-100 bg-white/90 px-4 py-3 backdrop-blur-md sm:px-6 dark:border-slate-800 dark:bg-slate-900/90">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open menu"
                className="rounded-xl border border-orange-100 p-2 text-slate-700 lg:hidden dark:border-slate-700 dark:text-slate-200"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <span>BiteBridge</span>
                  <ChevronRight className="h-3 w-3" />
                  <span>{ROLE_LABELS[requiredRole]}</span>
                  <ChevronRight className="h-3 w-3" />
                  <span className="font-semibold text-[#F97316]">{activeTabLabel}</span>
                </div>
                <h1 className="font-heading text-lg font-bold text-slate-900 sm:text-xl dark:text-white">{title}</h1>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {onSearchChange && (
                <div className="relative hidden md:block">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={searchQuery ?? ''}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder="Quick search..."
                    className="w-52 rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-sm outline-none focus:border-[#F97316] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              )}

              {headerActions}

              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle theme"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-orange-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4 text-[#FACC15]" /> : <Moon className="h-4 w-4" />}
              </button>

              {/* Notifications Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((v) => !v);
                    setProfileOpen(false);
                  }}
                  aria-label="Notifications"
                  className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-orange-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F97316] px-1 text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-orange-100 bg-white p-3 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                      <span className="font-heading text-sm font-semibold text-slate-900 dark:text-white">Notifications</span>
                      <button
                        type="button"
                        onClick={() => markAllNotificationsRead(user.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#F97316] hover:underline"
                      >
                        <CheckCheck className="h-3.5 w-3.5" /> Mark all read
                      </button>
                    </div>
                    <div className="mt-2 max-h-72 space-y-2 overflow-y-auto">
                      {userNotifs.length === 0 ? (
                        <p className="py-6 text-center text-xs text-slate-400">You&apos;re all caught up!</p>
                      ) : (
                        userNotifs.slice(0, 6).map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => markNotificationRead(n.id)}
                            className={cn(
                              'w-full rounded-xl p-2.5 text-left transition',
                              n.isRead ? 'bg-slate-50/70 dark:bg-slate-800/40' : 'bg-orange-50/80 dark:bg-orange-500/10'
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-slate-900 dark:text-white">{n.title}</span>
                              <span className="text-[10px] text-slate-400">{getRelativeTime(n.createdAt)}</span>
                            </div>
                            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{n.message}</p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Profile & Demo Role Switcher */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen((v) => !v);
                    setNotifOpen(false);
                  }}
                  className="flex items-center gap-2 rounded-xl border border-orange-200 bg-orange-50/80 px-2.5 py-1.5 text-sm font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F97316] text-xs font-bold text-white">
                    {getInitials(user.name)}
                  </span>
                  <span className="hidden text-left sm:block">
                    <span className="block max-w-[120px] truncate text-xs font-semibold">{user.name}</span>
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400">{ROLE_LABELS[user.role]}</span>
                  </span>
                </button>

                {profileOpen && (
                  <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-orange-100 bg-white p-2.5 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                    <div className="border-b border-slate-100 px-2 pb-2 dark:border-slate-800">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Switch Demo Role</p>
                      <p className="text-[11px] text-slate-500">Test cross-dashboard order flow</p>
                    </div>
                    <div className="mt-1.5 max-h-60 space-y-1 overflow-y-auto">
                      {DEMO_ACCOUNTS_META.map((acc) => (
                        <button
                          key={acc.role}
                          type="button"
                          onClick={() => {
                            loginAsRole(acc.role);
                            setProfileOpen(false);
                            toast.success(`Switched to ${ROLE_LABELS[acc.role]} (${acc.name})`);
                            router.push(ROLE_ROUTES[acc.role]);
                          }}
                          className={cn(
                            'flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs transition',
                            acc.role === user.role
                              ? 'bg-orange-50 font-semibold text-[#F97316] dark:bg-orange-500/15'
                              : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800'
                          )}
                        >
                          <span>{ROLE_LABELS[acc.role]}</span>
                          <span className="text-[10px] text-slate-400">{acc.badge}</span>
                        </button>
                      ))}
                    </div>
                    <div className="mt-2 border-t border-slate-100 pt-2 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => {
                          logout();
                          router.push('/login');
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                      >
                        <LogOut className="h-3.5 w-3.5" /> Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
          {subtitle && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
