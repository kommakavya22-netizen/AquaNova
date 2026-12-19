import React, { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  LogOut,
  Menu,
  RotateCcw,
  X,
} from 'lucide-react';
import { useAquaNova } from '../../context/AquaNovaContext';
import { AquaNovaMark, ConfirmDialog } from './StatusDisplay';

export interface NavItem {
  label: string;
  to: string;
  icon: React.ReactNode;
}

interface DashboardLayoutProps {
  title: string;
  breadcrumb: string;
  navItems: NavItem[];
  primaryAction?: React.ReactNode;
  children: React.ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  title,
  breadcrumb,
  navItems,
  primaryAction,
  children,
}) => {
  const { currentUser, logout, notifications, markNotificationRead, markAllNotificationsRead, resetDemo } =
    useAquaNova();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const relevantNotifications = useMemo(() => {
    if (!currentUser) return [];
    return notifications.filter(
      (n) =>
        (n.targetRole === currentUser.role || n.targetRole === 'ALL') &&
        (!n.targetUserId || n.targetUserId === currentUser.id)
    );
  }, [notifications, currentUser]);

  const unreadCount = relevantNotifications.filter((n) => !n.read).length;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const roleDisplayName =
    currentUser?.role === 'COORDINATOR'
      ? 'Service Coordinator'
      : currentUser?.role === 'TECHNICIAN'
        ? 'Field Technician'
        : 'Citizen Reporter';

  return (
    <div className="min-h-screen bg-[#F4F8FB] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#071B2B] text-white border-r border-[#102C40] z-30">
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#102C40]">
          <Link to="/" className="focus:outline-none">
            <AquaNovaMark dark />
          </Link>
        </div>

        <div className="px-4 py-4 border-b border-[#102C40]">
          <p className="text-xs font-medium text-[#00D6B5]">{roleDisplayName}</p>
          <p className="text-sm font-semibold text-white truncate mt-0.5">
            {currentUser?.fullName}
          </p>
          <p className="text-xs text-slate-400 truncate">{currentUser?.area}</p>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const active =
              location.pathname === item.to ||
              (item.to !== '/' && location.pathname.startsWith(item.to) && item.to.split('/').length > 2);
            const exactActive = location.pathname === item.to;
            const isSelected = exactActive || (active && item.to !== '/citizen' && item.to !== '/coordinator' && item.to !== '/technician');
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  isSelected
                    ? 'bg-[#00B4D8] text-[#071B2B] font-semibold'
                    : 'text-slate-300 hover:bg-[#102C40] hover:text-white'
                }`}
              >
                <span className="shrink-0">{item.icon}</span>
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#102C40] space-y-1.5">
          <button
            type="button"
            onClick={() => setResetConfirmOpen(true)}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-[#102C40] hover:text-white transition-colors"
          >
            <RotateCcw className="w-4 h-4 shrink-0" />
            <span>Sync Server Records</span>
          </button>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-300 hover:bg-[#102C40] hover:text-white transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#071B2B]/60"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#071B2B] text-white flex flex-col h-full z-10">
            <div className="h-16 px-5 flex items-center justify-between border-b border-[#102C40]">
              <AquaNovaMark dark />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-1.5 rounded-lg text-slate-300 hover:bg-[#102C40]"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="px-4 py-3 border-b border-[#102C40]">
              <p className="text-xs font-medium text-[#00D6B5]">{roleDisplayName}</p>
              <p className="text-sm font-semibold text-white">{currentUser?.fullName}</p>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
              {navItems.map((item) => {
                const isSelected = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                      isSelected
                        ? 'bg-[#00B4D8] text-[#071B2B] font-semibold'
                        : 'text-slate-300 hover:bg-[#102C40] hover:text-white'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
            <div className="p-3 border-t border-[#102C40]">
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-300 hover:bg-[#102C40] hover:text-white"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 bg-white border-b border-[#DCE6EE] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#152D3C] hover:bg-[#F4F8FB]"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-slate-500 truncate">{breadcrumb}</p>
              <h1 className="font-display text-base sm:text-lg font-bold text-[#071B2B] truncate">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative p-2 rounded-lg border border-[#DCE6EE] text-[#152D3C] hover:bg-[#F4F8FB] transition-colors"
                aria-label="View notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-mono font-semibold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setNotifOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-[#DCE6EE] rounded-xl shadow-xl z-20 overflow-hidden">
                    <div className="px-4 py-3 border-b border-[#DCE6EE] flex items-center justify-between">
                      <span className="font-display text-sm font-bold text-[#071B2B]">
                        Notifications ({unreadCount} unread)
                      </span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllNotificationsRead}
                          className="text-xs font-medium text-[#00B4D8] hover:underline"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-[#EFF4F8]">
                      {relevantNotifications.length === 0 ? (
                        <p className="p-4 text-xs text-slate-500 text-center">
                          No notifications right now.
                        </p>
                      ) : (
                        relevantNotifications.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              markNotificationRead(n.id);
                              setNotifOpen(false);
                            }}
                            className={`w-full text-left px-4 py-3 hover:bg-[#F4F8FB] transition-colors ${
                              !n.read ? 'bg-[#00B4D8]/5' : ''
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs font-semibold text-[#071B2B]">{n.title}</p>
                              <span className="text-[11px] font-mono text-slate-400 shrink-0">
                                {new Date(n.createdAt).toLocaleDateString()}
                              </span>
                            </div>
                            <p className="text-xs text-[#152D3C]/75 mt-1">{n.message}</p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {primaryAction}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      <ConfirmDialog
        open={resetConfirmOpen}
        title="Synchronize Live Records?"
        description="Reloads the latest municipal water-loss reports, work orders, and technician statuses from the backend database."
        confirmLabel="Sync Now"
        onConfirm={() => {
          void resetDemo().finally(() => setResetConfirmOpen(false));
        }}
        onCancel={() => setResetConfirmOpen(false)}
      />
    </div>
  );
};
