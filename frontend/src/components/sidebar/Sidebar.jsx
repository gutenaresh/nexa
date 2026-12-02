

import React, { useEffect, useState } from "react";
import api from "../../api/axios";
import { useNavigate, useLocation, Link } from "react-router-dom";
import {
  LayoutDashboard,
  Wallet,
  ArrowDownToLine,
  ArrowUpFromLine,
  Activity,
  Package,
  PiggyBank,
  HandCoins,
  ArrowLeftRight,
  UserRoundCheck,
  UserPlus,
  Orbit,
  Users,
  FileBarChart,
  Bell,
  Headset,
  UserRound,
  LogOut,
  X,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const SidebarLink = ({ item, active, onClick }) => {
  const Icon = item.icon;

  return (
    <Link
      to={item.path}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`group mx-2 flex min-h-[50px] w-[calc(100%-16px)] min-w-0 items-center gap-3 rounded-[14px] border px-3 transition-all duration-200 ${
        active
          ? "border-violet-400/15 bg-[#1b1c28] text-[#f3f1ff] shadow-[inset_0_1px_0_rgba(255,255,255,.04)]"
          : "border-transparent text-[#9298b0] hover:border-white/[0.06] hover:bg-white/[0.035] hover:text-white"
      }`}
    >
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] ${
          active
            ? "bg-violet-500/10 text-[#a78bfa]"
            : "text-[#9298b0] group-hover:text-[#c4b5fd]"
        }`}
      >
        <Icon size={20} strokeWidth={2.1} />
      </span>

      <span className="min-w-0 flex-1 truncate text-[14px] font-semibold tracking-[-0.02em] sm:text-[15px]">
        {item.label}
      </span>

      {item.badge && (
        <span className="ml-auto shrink-0 rounded-full bg-gradient-to-r from-pink-400 to-cyan-400 px-2.5 py-1 text-[9px] font-extrabold uppercase leading-none text-[#111322]">
          {item.badge}
        </span>
      )}

      {active && (
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400 shadow-[0_0_10px_rgba(167,139,250,.7)]" />
      )}
    </Link>
  );
};

const Sidebar = ({ user, isOpen, setIsOpen }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [notifCount, setNotifCount] = useState(0);

  useEffect(() => {
    let mounted = true;

    const fetchNotifCount = async () => {
      if (!user?.userId) return;
      try {
        const res = await api.get(
          `/admin/notifications/count/${encodeURIComponent(user.userId)}?t=${Date.now()}`
        );
        if (mounted) setNotifCount(Number(res.data?.count || 0));
      } catch (error) {
        console.warn("Notification count unavailable:", error);
      }
    };

    fetchNotifCount();
    const interval = window.setInterval(fetchNotifCount, 15000);

    return () => {
      mounted = false;
      window.clearInterval(interval);
    };
  }, [user?.userId]);

  useEffect(() => {
    if (isOpen && window.innerWidth < 1024) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  // Close only after route navigation, not when the drawer opens.
  useEffect(() => {
    if (window.innerWidth < 1024) setIsOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  const closeOnMobile = () => {
    if (window.innerWidth < 1024) setIsOpen(false);
  };

  const handleLogout = () => {
    setIsOpen(false);
    logout();
    navigate("/login");
  };

  const sections = [
    {
      title: "Main",
      items: [
        { label: "Overview", path: "/dashboard", icon: LayoutDashboard },
        { label: "Wallet", path: "/wallet-history", icon: Wallet },
        { label: "Deposit", path: "/deposit-history", icon: ArrowDownToLine },
        { label: "Withdraw", path: "/withdrawals", icon: ArrowUpFromLine },
        { label: "My Transfers", path: "/my-transfers", icon: ArrowLeftRight },
        { label: "Activity", path: "/transaction-details", icon: Activity },
      ],
    },

       {
      title: "Network",
      items: [
        { label: "Direct Team", path: "/direct-team", icon: UserRoundCheck },
        { label: "Team", path: "/all-team", icon: Users },
                { label: "Global Team", path: "/global-team", icon: Orbit },
        { label: "Reports", path: "/daily-roi", icon: FileBarChart },
      ],
    },
    {
      title: "Package",
      items: [
        { label: "Packages", path: "/my-packages", icon: Package },
        { label: "Activate a member", path: "/topup-details", icon: UserPlus },
      ],
    },
    {
      title: "Earnings",
      items: [
        { label: "Direct Income", path: "/direct-income", icon: HandCoins },
        { label: "Level Income", path: "/level-income", icon: PiggyBank },
      ],
    },
 
    {
      title: "Account",
      items: [
        {
          label: "Notifications",
          path: "/notifications",
          icon: Bell,
          badge: notifCount > 0 ? String(notifCount > 99 ? "99+" : notifCount) : null,
        },
        // { label: "Support", path: "/support", icon: Headset },
        { label: "Profile", path: "/profile", icon: UserRound },
      ],
    },
  ];

  const isActive = (path) => {
    if (location.pathname === path) return true;
    return path !== "/dashboard" && location.pathname.startsWith(`${path}/`);
  };

  return (
    <>
      {/* The top navbar stays visible; the dim overlay starts beneath it. */}
      <button
        type="button"
        aria-label="Close sidebar overlay"
        onClick={() => setIsOpen(false)}
        className={`fixed inset-x-0 bottom-0 top-[72px] z-[65] bg-[#050611]/75 backdrop-blur-[2px] transition-opacity duration-300 lg:hidden ${
          isOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <aside
        aria-label="Nexa Global navigation"
        aria-hidden={!isOpen && typeof window !== "undefined" && window.innerWidth < 1024}
        className={`fixed left-0 top-[72px] z-[70] flex h-[calc(100dvh-72px)] w-[min(340px,calc(100vw-56px))] min-w-0 flex-col overflow-hidden border-r border-white/[0.08] bg-[#090a12] text-white shadow-[18px_0_55px_rgba(0,0,0,.48)] transition-transform duration-300 ease-out lg:top-16 lg:h-[calc(100vh-4rem)] lg:w-[300px] lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="pointer-events-none absolute -right-24 top-20 h-64 w-64 rounded-full bg-violet-600/[0.08] blur-3xl" />
        <div className="pointer-events-none absolute -left-24 bottom-32 h-56 w-56 rounded-full bg-cyan-500/[0.05] blur-3xl" />

        {/* Compact brand strip below the app's fixed top navbar */}
        <div className="relative flex min-h-[76px] shrink-0 items-center justify-between border-b border-white/[0.07] px-4 sm:px-5">
          <Link
            to="/dashboard"
            onClick={closeOnMobile}
            className="flex min-w-0 items-center gap-3"
            aria-label="Nexa Global dashboard"
          >
            <span className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[13px] border border-violet-400/50 bg-gradient-to-br from-[#272052] to-[#11162c] shadow-[0_0_20px_rgba(124,92,255,.14)]">
              <span className="bg-gradient-to-br from-cyan-300 via-blue-400 to-violet-300 bg-clip-text text-[24px] font-black leading-none text-transparent">
                N
              </span>
              <span className="absolute right-[6px] top-[6px] h-1.5 w-1.5 rounded-full bg-pink-400" />
            </span>
            <span className="truncate text-[19px] font-extrabold tracking-[-0.055em] text-white">
              NEXA <span className="text-violet-400">Global</span>
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label="Close menu"
            className="ml-2 shrink-0 rounded-xl border border-white/[0.08] bg-white/[0.035] p-2 text-slate-400 transition hover:bg-white/[0.08] hover:text-white lg:hidden"
          >
            <X size={17} />
          </button>
        </div>

        <div className="relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-0.5 py-5 [scrollbar-width:thin] [scrollbar-color:rgba(148,163,184,.28)_transparent]">
          <nav aria-label="Member navigation" className="space-y-6 pb-5">
            {sections.map((section) => (
              <section key={section.title} className="min-w-0">
                <h2 className="mb-2 px-5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#737990]">
                  {section.title}
                </h2>
                <div className="space-y-1">
                  {section.items.map((item) => (
                    <SidebarLink
                      key={item.path}
                      item={item}
                      active={isActive(item.path)}
                      onClick={closeOnMobile}
                    />
                  ))}
                </div>
              </section>
            ))}
          </nav>
        </div>

        <div className="relative shrink-0 border-t border-white/[0.07] bg-[#0b0c15] px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3">
          <div className="mb-3 flex min-w-0 items-center gap-3 px-1">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 text-xs font-extrabold text-white">
              {(user?.name || user?.userId || "N").slice(0, 2).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-100">
                {user?.name || "Nexa Member"}
              </p>
              <p className="truncate text-[10px] text-slate-500">
                {user?.userId ? `User ID · ${user.userId}` : "Member account"}
              </p>
            </div>
            <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_9px_rgba(52,211,153,.55)]" />
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="flex min-h-[43px] w-full items-center gap-3 rounded-[13px] border border-rose-400/15 bg-rose-500/[0.055] px-3.5 text-sm font-semibold text-rose-300 transition hover:border-rose-400/30 hover:bg-rose-500/[0.12] hover:text-rose-200"
          >
            <LogOut size={18} />
            Logout
          </button>
          <p className="mt-2.5 text-center text-[9px] font-semibold uppercase tracking-[0.16em] text-[#555b70]">
            NEXA GLOBAL · MEMBER AREA
          </p>
        </div>
      </aside>
    </>
  );
};
export default Sidebar;