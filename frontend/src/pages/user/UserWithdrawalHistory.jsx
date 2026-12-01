import React, { useEffect, useMemo, useState } from "react";
import api from "../../api/axios";

const CREDIT_TYPES = ["success", "approved"];

const money = (value) =>
  `$${Number(value || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const dateLabel = (value, withTime = false) => {
  if (!value) return "Date unavailable";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return date.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(withTime
      ? { hour: "2-digit", minute: "2-digit", hour12: true }
      : {}),
  });
};

function UserWithdrawalHistory() {
  const [withdrawals, setWithdrawals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);

  const itemsPerPage = 10;

  const storedUser = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  }, []);

  // Keep the user ID as a string; IDs such as GW5977060 are not numeric.
  const userId = String(storedUser?.userId || "").trim();
  const isLeader = String(storedUser?.role || "").toLowerCase() === "leader";

  // Fetch withdrawal history.
  useEffect(() => {
    let isMounted = true;

    const fetchWithdrawals = async () => {
      if (!userId) {
        console.error(
          "Withdrawal history: User ID not found in localStorage",
          storedUser
        );

        if (isMounted) {
          setWithdrawals([]);
          setLoading(false);
        }
        return;
      }

      try {
        if (isMounted) setLoading(true);

        const res = await api.get(
          `/wallet/withdrawals/${encodeURIComponent(userId)}?t=${Date.now()}`
        );

        console.log("Withdrawal history API response:", res.data);

        // Backend response expected: { withdrawals: [...] }.
        const records = Array.isArray(res.data?.withdrawals)
          ? res.data.withdrawals
          : [];

        if (isMounted) setWithdrawals(records);
      } catch (error) {
        console.error(
          "Error fetching withdrawal history:",
          error.response?.data || error.message || error
        );

        if (isMounted) setWithdrawals([]);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchWithdrawals();

    return () => {
      isMounted = false;
    };
  }, [userId]);

  // Preserve the existing 5-second grouping and historical Leader calculation.
  const grouped = useMemo(() => {
    const sorted = [...withdrawals].sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );

    const groups = [];
    const thresholdMs = 5000;
    const cutoffTime = new Date("2026-07-13T16:00:00+05:30").getTime();

    for (const item of sorted) {
      const itemTime = new Date(item.createdAt).getTime();
      const isNewLogic = itemTime >= cutoffTime;

      const itemGross = isNewLogic
        ? Number(item.grossAmount || 0)
        : Number(item.grossAmount || 0) * 2;

      const itemCrypto = Number(item.netAmount || 0);
      const itemTopup = isNewLogic
        ? itemGross - itemCrypto
        : Number(item.netAmount || 0);

      const lastGroup = groups[groups.length - 1];
      const lastEntryTime = lastGroup
        ? new Date(
            lastGroup.entries[lastGroup.entries.length - 1].createdAt
          ).getTime()
        : 0;

      if (lastGroup && itemTime - lastEntryTime <= thresholdMs) {
        lastGroup.entries.push(item);
        lastGroup.rawGross += itemGross;
        lastGroup.rawCryptoNet += itemCrypto;
        lastGroup.rawTopupNet += itemTopup;

        const status = String(item.status || "").toLowerCase();

        if (status === "pending") {
          lastGroup.status = "pending";
        } else if (status === "rejected" && lastGroup.status !== "pending") {
          lastGroup.status = "rejected";
        }
      } else {
        groups.push({
          _id: item._id,
          createdAt: item.createdAt,
          entries: [item],
          rawGross: itemGross,
          rawCryptoNet: itemCrypto,
          rawTopupNet: itemTopup,
          walletAddress: item.walletAddress,
          status: item.status || "pending",
          isNewLogic,
        });
      }
    }

    groups.forEach((group) => {
      if (isLeader && !group.isNewLogic) {
        const roundedGross = Math.floor(group.rawGross / 10) * 10;
        group.totalGross = roundedGross;
      } else {
        group.totalGross = group.rawGross;
      }

      // Preserve the existing 10% withdrawal fee calculation.
      group.withdrawalFee = group.totalGross * 0.10;
      group.totalNet = group.totalGross - group.withdrawalFee;
    });

    return groups.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [withdrawals, isLeader]);

  const totalAmount = useMemo(
    () =>
      grouped.reduce((sum, group) => {
        const status = String(group.status || "").toLowerCase();
        return CREDIT_TYPES.includes(status) ? sum + group.totalNet : sum;
      }, 0),
    [grouped]
  );

  const pendingCount = grouped.filter(
    (group) => String(group.status || "").toLowerCase() === "pending"
  ).length;

  const rejectedCount = grouped.filter((group) =>
    ["rejected", "failed"].includes(String(group.status || "").toLowerCase())
  ).length;

  const approvedCount = grouped.filter((group) =>
    CREDIT_TYPES.includes(String(group.status || "").toLowerCase())
  ).length;

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();

    return grouped.filter((group) => {
      const status = String(group.status || "").toLowerCase();
      const matchesStatus = statusFilter === "all" || status === statusFilter;

      const searchable = [
        status,
        group.totalGross,
        group.rawCryptoNet,
        group.rawTopupNet,
        group.walletAddress,
        dateLabel(group.createdAt),
      ]
        .join(" ")
        .toLowerCase();

      return matchesStatus && (!term || searchable.includes(term));
    });
  }, [grouped, search, statusFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / itemsPerPage));
  const page = Math.min(currentPage, totalPages);
  const startIdx = (page - 1) * itemsPerPage;
  const pageItems = filtered.slice(startIdx, startIdx + itemsPerPage);

  const statusAppearance = (status) => {
    const value = String(status || "unknown").toLowerCase();

    if (["success", "approved"].includes(value)) {
      return "border-emerald-400/25 bg-emerald-400/10 text-emerald-300";
    }
    if (value === "pending") {
      return "border-amber-300/25 bg-amber-300/10 text-amber-200";
    }
    if (["rejected", "failed"].includes(value)) {
      return "border-rose-400/25 bg-rose-400/10 text-rose-300";
    }
    return "border-slate-400/20 bg-slate-400/10 text-slate-300";
  };

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-[#080812] px-3 pb-12 pt-20 font-sans text-white sm:px-6 sm:pt-24 lg:px-10">
      <div className="pointer-events-none absolute -left-40 top-10 h-96 w-96 rounded-full bg-violet-600/10 blur-[110px]" />
      <div className="pointer-events-none absolute -right-40 top-72 h-96 w-96 rounded-full bg-cyan-500/[0.08] blur-[110px]" />

      <div className="relative mx-auto max-w-7xl">
        {/* Compact page title; the previous large intro/statement banner is removed. */}
        <div className="mb-6 flex flex-col gap-3 border-b border-white/[0.08] pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-violet-300/20 bg-violet-400/10 text-xl text-violet-200 shadow-[0_0_28px_rgba(139,92,246,0.12)]">
              ↗
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                Withdrawal History
              </h1>
              <p className="mt-1 text-xs text-slate-400">
                Your payout records and transaction status
              </p>
            </div>
          </div>
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-cyan-300/15 bg-cyan-300/[0.06] px-3 py-2 text-[11px] font-medium text-cyan-200">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-300" />
            Times shown in IST
          </div>
        </div>

        {/* Overview cards */}
        <section className="mb-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="col-span-2 overflow-hidden rounded-2xl border border-violet-300/20 bg-gradient-to-br from-violet-500/[0.16] via-[#151326] to-[#101321] p-4 shadow-[0_12px_40px_rgba(0,0,0,0.18)] sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-violet-200/75">
                  Successfully withdrawn
                </p>
                <p className="mt-3 break-all text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  {money(totalAmount)}
                </p>
                <p className="mt-2 text-[11px] text-slate-400">
                  Approved and successful requests only
                </p>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-violet-200/15 bg-violet-200/10 text-lg text-violet-100">
                $
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#111321]/90 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                Total Requests
              </p>
              <span className="text-sm text-cyan-300">▤</span>
            </div>
            <p className="mt-3 text-3xl font-bold text-white">{grouped.length}</p>
            <p className="mt-1 text-[11px] text-slate-500">Grouped records</p>
          </div>

          <div className="rounded-2xl border border-amber-300/15 bg-[#111321]/90 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                Pending
              </p>
              <span className="text-sm text-amber-300">◷</span>
            </div>
            <p className="mt-3 text-3xl font-bold text-amber-200">{pendingCount}</p>
            <p className="mt-1 text-[11px] text-slate-500">Awaiting processing</p>
          </div>

          <div className="rounded-2xl border border-emerald-300/15 bg-[#111321]/90 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                Approved
              </p>
              <span className="text-sm text-emerald-300">✓</span>
            </div>
            <p className="mt-3 text-3xl font-bold text-emerald-200">{approvedCount}</p>
            <p className="mt-1 text-[11px] text-slate-500">Completed requests</p>
          </div>

          <div className="rounded-2xl border border-rose-300/15 bg-[#111321]/90 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                Rejected
              </p>
              <span className="text-sm text-rose-300">×</span>
            </div>
            <p className="mt-3 text-3xl font-bold text-rose-200">{rejectedCount}</p>
            <p className="mt-1 text-[11px] text-slate-500">Unsuccessful requests</p>
          </div>
        </section>

        {/* Search and status filters */}
        <section className="mb-5 rounded-2xl border border-white/[0.08] bg-[#111321]/90 p-4 sm:p-5">
          <div className="mb-4 flex flex-col gap-1">
            <h2 className="text-base font-semibold text-white">Transaction Records</h2>
            <p className="text-xs text-slate-500">
              Search by amount, date, status or wallet address
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_190px]">
            <label className="relative block">
              <span className="sr-only">Search withdrawals</span>
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg text-slate-500">
                ⌕
              </span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search amount, date, wallet..."
                className="w-full rounded-xl border border-white/10 bg-[#090d18] py-3.5 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-violet-400/60 focus:ring-2 focus:ring-violet-500/10"
              />
            </label>

            <label className="block">
              <span className="sr-only">Filter by status</span>
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#090d18] px-4 py-3.5 text-sm font-medium text-slate-200 outline-none transition focus:border-violet-400/60 focus:ring-2 focus:ring-violet-500/10"
              >
                <option value="all">All statuses</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="success">Success</option>
                <option value="rejected">Rejected</option>
                <option value="failed">Failed</option>
              </select>
            </label>
          </div>
        </section>

        {/* Withdrawal records */}
        <section className="space-y-3">
          {loading ? (
            <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-white/[0.08] bg-[#111321]/70 text-sm text-slate-300">
              <span className="mb-4 h-9 w-9 animate-spin rounded-full border-2 border-violet-300/20 border-t-violet-300" />
              Loading withdrawal history...
            </div>
          ) : pageItems.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/10 bg-[#111321]/60 px-5 py-16 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-violet-300/15 bg-violet-300/[0.07] text-2xl text-violet-200">
                ↗
              </div>
              <p className="font-semibold text-slate-200">No withdrawal records found</p>
              <p className="mt-2 text-sm text-slate-500">
                Try changing the search text or selected status.
              </p>
            </div>
          ) : (
            pageItems.map((group, index) => (
              <article
                key={group._id || `${startIdx}-${index}`}
                className="overflow-hidden rounded-2xl border border-white/[0.08] bg-gradient-to-br from-[#151629] to-[#0e1220] transition duration-200 hover:border-violet-300/25"
              >
                <div className="grid gap-4 p-4 sm:p-5 lg:grid-cols-[175px_minmax(0,1fr)_220px] lg:items-center">
                  {/* Date and status */}
                  <div className="flex items-center justify-between gap-3 lg:block">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-slate-500">
                        Payout Date
                      </p>
                      <p className="mt-2 text-sm font-semibold text-white">
                        {dateLabel(group.createdAt)}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {dateLabel(group.createdAt, true).split(", ").slice(-1)[0]}
                      </p>
                    </div>
                    <span
                      className={`inline-flex shrink-0 rounded-full border px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] lg:mt-3 ${statusAppearance(
                        group.status
                      )}`}
                    >
                      {group.status || "Unknown"}
                    </span>
                  </div>

                  {/* Amount breakdown */}
                  <div className="grid grid-cols-3 gap-2 rounded-xl border border-white/[0.06] bg-black/15 px-3 py-4 sm:px-4">
                    <div className="min-w-0">
                      <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-slate-500 sm:text-[10px]">
                        Withdrawal
                      </p>
                      <p className="mt-2 break-all text-sm font-bold text-white sm:text-base">
                        {money(group.totalGross)}
                      </p>
                    </div>
                    <div className="min-w-0 border-l border-white/[0.08] pl-2 sm:pl-4">
                      <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-slate-500 sm:text-[10px]">
                        10% Fee
                      </p>
                      <p className="mt-2 break-all text-sm font-bold text-rose-300 sm:text-base">
                        -{money(group.withdrawalFee)}
                      </p>
                    </div>
                    <div className="min-w-0 border-l border-white/[0.08] pl-2 sm:pl-4">
                      <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-slate-500 sm:text-[10px]">
                        You Receive
                      </p>
                      <p className="mt-2 break-all text-sm font-bold text-emerald-300 sm:text-base">
                        {money(group.totalNet)}
                      </p>
                    </div>
                  </div>

                  {/* Wallet destination */}
                  <div className="min-w-0 rounded-xl border border-cyan-300/[0.09] bg-cyan-300/[0.03] p-3.5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-slate-500">
                      Destination Wallet
                    </p>
                    <p className="mt-2 break-all font-mono text-[11px] leading-5 text-slate-300">
                      {group.walletAddress || "Not provided"}
                    </p>
                    {group.entries.length > 1 && (
                      <p className="mt-2 text-[10px] text-cyan-200/70">
                        Combined {group.entries.length} requests within 5 seconds
                      </p>
                    )}
                  </div>
                </div>
                <div className="h-px bg-gradient-to-r from-violet-400/40 via-cyan-300/20 to-transparent" />
              </article>
            ))
          )}
        </section>

        {/* Pagination */}
        {!loading && filtered.length > 0 && (
          <footer className="mt-5 flex flex-col gap-4 rounded-2xl border border-white/[0.07] bg-[#111321]/70 px-4 py-4 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <p>
              Showing{" "}
              <span className="font-semibold text-white">
                {startIdx + 1}–{Math.min(startIdx + itemsPerPage, filtered.length)}
              </span>{" "}
              of <span className="font-semibold text-white">{filtered.length}</span> records
            </p>

            <div className="flex items-center gap-2 self-end sm:self-auto">
              <button
                type="button"
                onClick={() => setCurrentPage((value) => Math.max(1, value - 1))}
                disabled={page === 1}
                className="rounded-xl border border-white/10 px-4 py-2.5 font-semibold text-slate-300 transition hover:border-violet-300/40 hover:bg-violet-300/[0.06] hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
              >
                Previous
              </button>
              <span className="min-w-[68px] text-center font-semibold text-white">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() =>
                  setCurrentPage((value) => Math.min(totalPages, value + 1))
                }
                disabled={page >= totalPages}
                className="rounded-xl border border-white/10 px-4 py-2.5 font-semibold text-slate-300 transition hover:border-violet-300/40 hover:bg-violet-300/[0.06] hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
              >
                Next
              </button>
            </div>
          </footer>
        )}
      </div>
    </main>
  );
}

export default UserWithdrawalHistory;
