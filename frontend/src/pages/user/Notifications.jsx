import React, { useEffect, useMemo, useState } from "react";
import api from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import {
  Bell,
  BellRing,
  Wallet,
  ArrowDownToLine,
  Gift,
  ShieldCheck,
  Info,
  Clock3,
  Inbox,
} from "lucide-react";

const TYPE_STYLES = {
  deposit: {
    label: "Deposit",
    icon: Wallet,
    accent: "emerald",
    iconClass: "border-emerald-300/20 bg-emerald-300/10 text-emerald-300",
    badgeClass: "border-emerald-300/20 bg-emerald-300/10 text-emerald-200",
    railClass: "bg-emerald-400",
  },
  withdraw: {
    label: "Withdrawal",
    icon: ArrowDownToLine,
    accent: "rose",
    iconClass: "border-rose-300/20 bg-rose-300/10 text-rose-300",
    badgeClass: "border-rose-300/20 bg-rose-300/10 text-rose-200",
    railClass: "bg-rose-400",
  },
  bonus: {
    label: "Bonus",
    icon: Gift,
    accent: "violet",
    iconClass: "border-violet-300/20 bg-violet-300/10 text-violet-300",
    badgeClass: "border-violet-300/20 bg-violet-300/10 text-violet-200",
    railClass: "bg-violet-400",
  },
  system: {
    label: "System",
    icon: ShieldCheck,
    accent: "cyan",
    iconClass: "border-cyan-300/20 bg-cyan-300/10 text-cyan-300",
    badgeClass: "border-cyan-300/20 bg-cyan-300/10 text-cyan-200",
    railClass: "bg-cyan-400",
  },
};

const getNotificationStyle = (type) => {
  const key = String(type || "system").toLowerCase();
  return TYPE_STYLES[key] || {
    label: key ? key.replace(/_/g, " ") : "Notification",
    icon: Info,
    iconClass: "border-slate-300/15 bg-slate-300/10 text-slate-300",
    badgeClass: "border-slate-300/15 bg-slate-300/10 text-slate-200",
    railClass: "bg-slate-400",
  };
};

const formatDateTime = (value) => {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return date.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const Notifications = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const loadNotifications = async () => {
      if (!user?.userId) {
        if (isMounted) {
          setNotifications([]);
          setLoading(false);
        }
        return;
      }

      setLoading(true);
      setError("");

      try {
        const [notificationsResult] = await Promise.allSettled([
          api.get("/admin/notifications/user"),
          api.post(`/admin/notifications/mark-read/${user.userId}`),
        ]);

        if (!isMounted) return;

        if (notificationsResult.status !== "fulfilled") {
          throw notificationsResult.reason;
        }

        const responseData = notificationsResult.value?.data;
        const records = Array.isArray(responseData) ? responseData : [];
        const userNotifications = records.filter(
          (notification) =>
            notification.target === "all" || notification.target === "newUsers"
        );

        setNotifications(userNotifications);
      } catch (err) {
        console.error("Error loading notifications:", err);
        if (isMounted) {
          setNotifications([]);
          setError("Unable to load notifications. Please try again.");
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadNotifications();

    return () => {
      isMounted = false;
    };
  }, [user?.userId]);

  const notificationCount = useMemo(() => notifications.length, [notifications]);

  if (!user) return null;

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-[#080b14] px-3 pb-12 pt-5 font-sans text-white sm:px-5 sm:pt-7 lg:px-8">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-36 top-20 h-80 w-80 rounded-full bg-violet-500/[0.09] blur-[120px]" />
        <div className="absolute -right-32 top-1/3 h-96 w-96 rounded-full bg-cyan-400/[0.07] blur-[130px]" />
      </div>

      <div className="relative mx-auto max-w-5xl">
        {/* Compact page heading — no hero section */}
        <div className="mb-6 flex flex-col gap-4 border-b border-white/[0.08] pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-violet-300/20 bg-violet-300/[0.09] text-violet-200 shadow-[0_0_28px_rgba(139,92,246,0.10)]">
              <BellRing size={20} />
            </span>
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-cyan-300/75">
                Account updates
              </p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                Notifications
              </h1>
              <p className="mt-1 text-xs text-slate-400">
                Important updates and activity for your account
              </p>
            </div>
          </div>

          <div className="inline-flex w-fit items-center gap-2 rounded-xl border border-cyan-300/15 bg-cyan-300/[0.06] px-3.5 py-2.5">
            <Bell size={14} className="text-cyan-300" />
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              Total updates
            </span>
            <span className="min-w-6 rounded-md bg-cyan-300/10 px-1.5 py-0.5 text-center text-xs font-bold tabular-nums text-cyan-200">
              {notificationCount}
            </span>
          </div>
        </div>

        <section className="overflow-hidden rounded-2xl border border-white/[0.09] bg-[#0d1320]/90 shadow-[0_20px_60px_rgba(0,0,0,0.28)] backdrop-blur-xl">
          <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-4 sm:px-5">
            <div>
              <h2 className="text-sm font-semibold text-slate-100">Your activity feed</h2>
              <p className="mt-1 text-[11px] text-slate-500">
                Latest announcements and account notifications
              </p>
            </div>
            <span className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-slate-400">
              IST time
            </span>
          </div>

          {loading ? (
            <div className="flex min-h-56 flex-col items-center justify-center px-4 py-12 text-center">
              <span className="mb-3 h-7 w-7 animate-spin rounded-full border-2 border-violet-300/20 border-t-cyan-300" />
              <p className="text-xs font-medium text-slate-400">Loading notifications...</p>
            </div>
          ) : error ? (
            <div className="px-4 py-14 text-center sm:px-6">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-300/15 bg-rose-300/[0.07] text-rose-300">
                <Info size={21} />
              </div>
              <p className="text-sm font-semibold text-slate-200">Something went wrong</p>
              <p className="mt-1 text-xs text-rose-200/75">{error}</p>
            </div>
          ) : notifications.length === 0 ? (
            <div className="px-4 py-16 text-center sm:px-6">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-300/15 bg-cyan-300/[0.06] text-cyan-200/75">
                <Inbox size={25} />
              </div>
              <p className="text-sm font-semibold text-slate-200">No notifications yet</p>
              <p className="mt-1 text-xs text-slate-500">
                New account updates will appear here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.055]">
              {notifications.map((notification, index) => {
                const style = getNotificationStyle(notification.type);
                const Icon = style.icon;

                return (
                  <article
                    key={notification._id || `${notification.createdAt || "notice"}-${index}`}
                    className="group relative flex gap-3 px-4 py-4 transition-colors duration-200 hover:bg-white/[0.025] sm:gap-4 sm:px-5 sm:py-5"
                  >
                    <span className={`absolute bottom-4 left-0 top-4 w-[3px] rounded-r-full ${style.railClass}`} />

                    <span className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${style.iconClass}`}>
                      <Icon size={18} />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`inline-flex rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.12em] ${style.badgeClass}`}>
                          {style.label}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] text-slate-500">
                          <Clock3 size={11} />
                          {formatDateTime(notification.createdAt)}
                        </span>
                      </div>

                      <h3 className="mt-2 break-words text-sm font-semibold leading-5 text-slate-100 sm:text-[15px]">
                        {notification.title || "Notification"}
                      </h3>
                      <p className="mt-1.5 whitespace-pre-wrap break-words text-xs leading-6 text-slate-400 sm:text-sm">
                        {notification.message || "No additional details provided."}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
};

export default Notifications;
