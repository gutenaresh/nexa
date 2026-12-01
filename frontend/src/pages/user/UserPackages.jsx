import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Loader2,
  Package,
  RefreshCw,
  Wallet,
} from "lucide-react";
import api from "../../api/axios";
import { useAuth } from "../../context/AuthContext";

const UserPackages = () => {
  const { user, token } = useAuth();
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchRealPackages = async () => {
    if (!user?.userId || !token) {
      setPackages([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");
      const res = await api.get(`/package/user/${user.userId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const packageData =
        res.data?.data || res.data?.packages || res.data || [];
      setPackages(Array.isArray(packageData) ? packageData : []);
    } catch (err) {
      console.error("Failed to fetch packages:", err);
      setPackages([]);
      setError("Unable to load your packages. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRealPackages();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.userId, token]);

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return "N/A";
    return date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatAmount = (value) => {
    const amount = Number(value);
    return Number.isFinite(amount)
      ? amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : "0.00";
  };

  const summary = useMemo(() => {
    const active = packages.filter(
      (pkg) => String(pkg.status || "").toLowerCase() === "active"
    ).length;
    const completed = packages.filter(
      (pkg) => String(pkg.status || "").toLowerCase() === "completed"
    ).length;
    const totalAmount = packages.reduce((sum, pkg) => {
      const amount = Number(pkg.packageAmount);
      return sum + (Number.isFinite(amount) ? amount : 0);
    }, 0);
    return { active, completed, totalAmount };
  }, [packages]);

  const getStatusStyle = (status) => {
    const value = String(status || "unknown").toLowerCase();
    if (value === "active") {
      return "border-emerald-400/25 bg-emerald-400/10 text-emerald-300";
    }
    if (value === "completed") {
      return "border-cyan-400/25 bg-cyan-400/10 text-cyan-300";
    }
    if (["pending", "processing"].includes(value)) {
      return "border-amber-400/25 bg-amber-400/10 text-amber-200";
    }
    return "border-white/10 bg-white/[0.06] text-slate-300";
  };

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-[#080b14] px-3 py-5 font-sans text-white sm:px-5 sm:py-7 md:px-8">
      <div className="pointer-events-none absolute -left-32 top-20 h-80 w-80 rounded-full bg-violet-600/[0.10] blur-[120px]" />
      <div className="pointer-events-none absolute -right-28 top-1/3 h-96 w-96 rounded-full bg-cyan-500/[0.07] blur-[130px]" />

      <div className="relative mx-auto max-w-6xl">
        {/* Compact page heading - no hero section */}
        <div className="mb-5 flex flex-col gap-3 border-b border-white/[0.08] pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-violet-400/20 bg-violet-400/10 text-violet-200">
              <Package size={21} />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                My <span className="text-cyan-300">Packages</span>
              </h1>
              <p className="mt-0.5 text-xs text-slate-400">
                View your purchased package details and status.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={fetchRealPackages}
            disabled={loading}
            className="inline-flex min-h-10 items-center justify-center gap-2 self-start rounded-xl border border-violet-300/20 bg-violet-400/10 px-4 py-2 text-sm font-semibold text-violet-100 transition hover:border-cyan-300/40 hover:bg-cyan-400/10 disabled:cursor-not-allowed disabled:opacity-50 sm:self-auto"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {/* Package summary */}
        <section className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl border border-violet-300/15 bg-[#111629]/90 p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">Total Packages</p>
              <Package size={17} className="text-violet-300" />
            </div>
            <p className="mt-3 text-2xl font-bold tabular-nums text-white">{packages.length}</p>
          </div>

          <div className="rounded-2xl border border-emerald-300/15 bg-[#101a1b]/90 p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">Active</p>
              <Activity size={17} className="text-emerald-300" />
            </div>
            <p className="mt-3 text-2xl font-bold tabular-nums text-emerald-300">{summary.active}</p>
          </div>

          <div className="rounded-2xl border border-cyan-300/15 bg-[#101a21]/90 p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">Completed</p>
              <CheckCircle2 size={17} className="text-cyan-300" />
            </div>
            <p className="mt-3 text-2xl font-bold tabular-nums text-cyan-300">{summary.completed}</p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111629]/90 p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">Package Amount</p>
              <Wallet size={17} className="text-violet-200" />
            </div>
            <p className="mt-3 break-all text-xl font-bold tabular-nums text-white">
              ${formatAmount(summary.totalAmount)}
            </p>
          </div>
        </section>

        {/* Simple package list */}
        <section className="overflow-hidden rounded-2xl border border-white/[0.09] bg-[#0e1422]/95 shadow-[0_18px_55px_rgba(0,0,0,0.25)]">
          <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] px-4 py-4 sm:px-5">
            <div>
              <h2 className="text-base font-semibold text-white">Package Details</h2>
              <p className="mt-1 text-xs text-slate-400">Your purchased packages</p>
            </div>
            <span className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs font-semibold text-slate-300">
              {packages.length} {packages.length === 1 ? "Package" : "Packages"}
            </span>
          </div>

          {error && (
            <div className="mx-4 mt-4 rounded-xl border border-rose-400/20 bg-rose-400/[0.07] px-4 py-3 text-sm text-rose-200 sm:mx-5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <span>{error}</span>
                <button
                  type="button"
                  onClick={fetchRealPackages}
                  className="font-semibold text-rose-100 underline underline-offset-4"
                >
                  Try again
                </button>
              </div>
            </div>
          )}

          {loading ? (
            <div className="flex min-h-56 flex-col items-center justify-center py-14">
              <Loader2 className="mb-3 animate-spin text-cyan-300" size={30} />
              <span className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                Loading packages...
              </span>
            </div>
          ) : packages.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2 sm:p-5 xl:grid-cols-3">
              {packages.map((pkg, index) => {
                const amount = Number(pkg.packageAmount) || 0;
                const status = String(pkg.status || "Unknown");
                const normalizedStatus = status.toLowerCase();

                return (
                  <article
                    key={pkg._id || `${pkg.startDate || "package"}-${index}`}
                    className="group rounded-xl border border-white/[0.09] bg-[#121a2b] p-4 transition duration-200 hover:border-cyan-300/25 hover:bg-[#151f33]"
                  >
                    <div className="mb-4 flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-violet-300/15 bg-violet-300/10 text-violet-200">
                          <Package size={19} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                            Package {index + 1}
                          </p>
                          <h3 className="mt-0.5 truncate text-sm font-semibold text-white">Package Details</h3>
                        </div>
                      </div>
                      <span className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-bold capitalize ${getStatusStyle(status)}`}>
                        {status}
                      </span>
                    </div>

                    <div className="rounded-xl border border-white/[0.07] bg-[#0b1120] p-3.5">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                        Package Amount
                      </p>
                      <p className="mt-1.5 text-2xl font-bold tabular-nums text-white">
                        ${formatAmount(amount)}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-3 border-t border-white/[0.07] pt-3">
                      <div className="flex items-center gap-2 text-slate-400">
                        <CalendarDays size={15} className="shrink-0 text-cyan-300" />
                        <span className="text-xs">Purchase Date</span>
                      </div>
                      <span className="text-xs font-semibold text-slate-200">{formatDate(pkg.startDate)}</span>
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-slate-400">
                        <Clock3 size={15} className="shrink-0 text-violet-300" />
                        <span className="text-xs">Package Status</span>
                      </div>
                      <span className={`text-xs font-semibold capitalize ${normalizedStatus === "active" ? "text-emerald-300" : normalizedStatus === "completed" ? "text-cyan-300" : "text-slate-300"}`}>
                        {status}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center px-4 py-14 text-center">
              <div className="mb-3 grid h-14 w-14 place-items-center rounded-2xl border border-violet-300/15 bg-violet-300/10 text-violet-200">
                <Package size={25} />
              </div>
              <p className="text-sm font-semibold text-white">No Packages Found</p>
              <p className="mt-1 max-w-sm text-xs leading-5 text-slate-400">
                Your purchased package details will appear here.
              </p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
};

export default UserPackages;
