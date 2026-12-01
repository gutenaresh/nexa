import React, { useEffect, useMemo, useState } from "react";
import api from "../../api/axios";
import { getUserId } from "../../utils/authUtils";
import {
  Search,
  DollarSign,
  ChevronLeft,
  ChevronRight,
  UserCircle,
  CalendarDays,
  RefreshCw,
  TrendingUp,
  ReceiptText,
  Users,
} from "lucide-react";

const DirectIncome = () => {
  const userId = getUserId();
  const [transactions, setTransactions] = useState([]);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [entriesPerPage, setEntriesPerPage] = useState(10);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDirectIncome = async () => {
    if (!userId) {
      setTransactions([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");
      const res = await api.get(
        `/transaction/transactions/${userId}?type=direct_income&t=${new Date().getTime()}`
      );

      const sorted = (Array.isArray(res.data) ? res.data : [])
        // Keep self-income excluded, as in the original page.
        .filter((txn) => String(txn.fromUserId) !== String(userId))
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      setTransactions(sorted);
    } catch (err) {
      console.error("Failed to fetch direct income", err);
      setTransactions([]);
      setError("Unable to load direct income records. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDirectIncome();
    // userId is the account identifier for this page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const filtered = useMemo(() => {
    const value = search.trim().toLowerCase();
    if (!value) return transactions;

    return transactions.filter(
      (txn) =>
        txn.description?.toLowerCase().includes(value) ||
        String(txn.fromUserId ?? "").toLowerCase().includes(value)
    );
  }, [transactions, search]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, entriesPerPage]);

  const totalIncome = useMemo(
    () =>
      transactions.reduce((sum, txn) => {
        const amount = Number(txn.amount);
        return sum + (Number.isFinite(amount) ? amount : 0);
      }, 0),
    [transactions]
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / entriesPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const indexOfFirst = (safePage - 1) * entriesPerPage;
  const indexOfLast = Math.min(indexOfFirst + entriesPerPage, filtered.length);
  const paginated = filtered.slice(indexOfFirst, indexOfLast);

  const formatMoney = (value) => {
    const amount = Number(value);
    return Number.isFinite(amount)
      ? amount.toLocaleString("en-US", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })
      : "0.00";
  };

  const formatDate = (value) => {
    if (!value) return "—";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    });
  };

  const getPackageAmount = (txn) =>
    Number(txn.package) > 0 ? Number(txn.package) : Number(txn.amount) * 10;

  const getCleanDescription = (txn) =>
    txn.description
      ? txn.description.replace(/\s*\(Leader\)/gi, "").trim()
      : "Direct income";

  const startPage = Math.max(1, safePage - 2);
  const endPage = Math.min(totalPages, startPage + 4);
  const pageNumbers = [];
  for (let page = Math.max(1, endPage - 4); page <= endPage; page += 1) {
    pageNumbers.push(page);
  }

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-[#080914] px-3 pb-10 pt-5 font-sans text-white sm:px-5 sm:pt-7 lg:px-8">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 top-24 h-96 w-96 rounded-full bg-violet-600/[0.09] blur-[125px]" />
        <div className="absolute -right-40 top-[35%] h-[30rem] w-[30rem] rounded-full bg-cyan-500/[0.07] blur-[135px]" />
      </div>

      <div className="relative mx-auto w-full max-w-7xl">
        {/* Compact page heading - no oversized hero section. */}
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-violet-300/20 bg-violet-300/[0.09] text-violet-200">
              <Users size={21} />
            </span>
            <div className="min-w-0">
              <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-cyan-300/75">
                Earnings · Referral network
              </p>
              <h1 className="mt-0.5 text-xl font-bold tracking-tight text-white sm:text-2xl">
                Direct Income
              </h1>
              <p className="mt-1 text-[11px] text-slate-400">
                Income generated from your direct referrals
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={fetchDirectIncome}
            disabled={loading}
            className="inline-flex min-h-10 items-center justify-center gap-2 self-start rounded-xl border border-white/10 bg-white/[0.04] px-4 text-xs font-semibold text-slate-200 transition hover:border-cyan-300/25 hover:bg-cyan-300/[0.07] hover:text-cyan-100 disabled:cursor-not-allowed disabled:opacity-50 sm:self-center"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {/* Summary cards */}
        <section className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <article className="relative overflow-hidden rounded-2xl border border-violet-300/15 bg-gradient-to-br from-violet-400/[0.10] via-[#141526] to-[#0d0e1b] p-4 sm:p-5">
            <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-violet-400/[0.08] blur-2xl" />
            <div className="relative flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-violet-200/65">
                  Total direct income
                </p>
                <p className="mt-2 text-2xl font-bold tabular-nums text-white">
                  ${formatMoney(totalIncome)}
                </p>
                <p className="mt-1 text-[10px] text-slate-500">All loaded income records</p>
              </div>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-violet-300/20 bg-violet-300/10 text-violet-200">
                <DollarSign size={20} />
              </span>
            </div>
          </article>

          <article className="relative overflow-hidden rounded-2xl border border-cyan-300/15 bg-gradient-to-br from-cyan-400/[0.08] via-[#111a25] to-[#0d0e1b] p-4 sm:p-5">
            <div className="relative flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-cyan-200/65">
                  Transactions
                </p>
                <p className="mt-2 text-2xl font-bold tabular-nums text-white">
                  {transactions.length.toLocaleString("en-IN")}
                </p>
                <p className="mt-1 text-[10px] text-slate-500">Direct-income entries</p>
              </div>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-300/20 bg-cyan-300/10 text-cyan-200">
                <ReceiptText size={20} />
              </span>
            </div>
          </article>

          <article className="relative overflow-hidden rounded-2xl border border-emerald-300/15 bg-gradient-to-br from-emerald-400/[0.07] via-[#121a20] to-[#0d0e1b] p-4 sm:p-5">
            <div className="relative flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-200/65">
                  Matching records
                </p>
                <p className="mt-2 text-2xl font-bold tabular-nums text-white">
                  {filtered.length.toLocaleString("en-IN")}
                </p>
                <p className="mt-1 text-[10px] text-slate-500">Based on current search</p>
              </div>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-300/20 bg-emerald-300/10 text-emerald-200">
                <TrendingUp size={20} />
              </span>
            </div>
          </article>
        </section>

        {error && (
          <div className="mb-4 rounded-xl border border-rose-300/15 bg-rose-400/[0.07] px-4 py-3 text-xs text-rose-200">
            {error}
          </div>
        )}

        {/* Transactions directory */}
        <section className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0e1120]/95 shadow-[0_22px_60px_rgba(0,0,0,.25)]">
          <div className="flex flex-col gap-3 border-b border-white/[0.07] p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-sm font-bold text-white sm:text-base">Income transactions</h2>
              <p className="mt-1 text-[10px] text-slate-500">
                Search and review your direct-income history
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <label className="flex items-center gap-2 text-[10px] text-slate-500">
                <span className="whitespace-nowrap">Rows</span>
                <select
                  value={entriesPerPage}
                  onChange={(event) => setEntriesPerPage(Number(event.target.value))}
                  className="h-10 rounded-xl border border-white/10 bg-[#090b16] px-3 text-xs font-semibold text-slate-200 outline-none transition focus:border-cyan-300/35"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </label>

              <label className="relative block min-w-0 sm:w-72">
                <span className="sr-only">Search direct income</span>
                <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search user ID or details..."
                  className="h-10 w-full rounded-xl border border-white/10 bg-[#090b16] pl-10 pr-3 text-xs text-white outline-none transition placeholder:text-slate-600 focus:border-violet-300/40 focus:ring-2 focus:ring-violet-400/10"
                />
              </label>
            </div>
          </div>

          {/* Desktop table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[820px] border-collapse text-left">
              <thead>
                <tr className="border-b border-white/[0.07] bg-white/[0.025] text-[9px] uppercase tracking-[0.16em] text-slate-500">
                  <th className="px-5 py-4 text-center font-bold">No.</th>
                  <th className="px-5 py-4 font-bold">Date</th>
                  <th className="px-5 py-4 font-bold">From user</th>
                  <th className="px-5 py-4 text-center font-bold">Package</th>
                  <th className="px-5 py-4 text-center font-bold">Income</th>
                  <th className="px-5 py-4 font-bold">Description</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-16 text-center">
                      <span className="mx-auto mb-3 block h-7 w-7 animate-spin rounded-full border-2 border-violet-300/20 border-t-cyan-300" />
                      <span className="text-xs text-slate-400">Loading direct-income records...</span>
                    </td>
                  </tr>
                ) : paginated.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-16 text-center">
                      <span className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-white/[0.08] bg-white/[0.025] text-slate-500">
                        <ReceiptText size={20} />
                      </span>
                      <p className="text-sm font-semibold text-slate-300">No direct income records found</p>
                      <p className="mt-1 text-xs text-slate-500">Try another user ID or description.</p>
                    </td>
                  </tr>
                ) : (
                  paginated.map((txn, index) => {
                    const packageAmount = getPackageAmount(txn);
                    const cleanDescription = getCleanDescription(txn);
                    return (
                      <tr
                        key={txn._id || index}
                        className="border-b border-white/[0.045] transition-colors hover:bg-violet-300/[0.035]"
                      >
                        <td className="px-5 py-4 text-center text-xs tabular-nums text-slate-500">
                          {indexOfFirst + index + 1}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-400">
                          <span className="inline-flex items-center gap-2">
                            <CalendarDays size={14} className="text-slate-500" />
                            {formatDate(txn.createdAt)}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-xs font-semibold text-slate-200">
                          <span className="inline-flex items-center gap-2">
                            <UserCircle size={16} className="text-violet-300" />
                            {txn.fromUserId || "N/A"}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-center">
                          <span className="inline-flex rounded-lg border border-violet-300/20 bg-violet-300/[0.08] px-3 py-1.5 text-[11px] font-semibold tabular-nums text-violet-100">
                            ${formatMoney(packageAmount)}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-center text-sm font-bold tabular-nums text-emerald-300">
                          + ${formatMoney(txn.amount)}
                        </td>
                        <td className="max-w-[260px] px-5 py-4 text-xs text-slate-400">
                          <span className="block truncate" title={cleanDescription}>
                            {cleanDescription}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile transaction cards */}
          <div className="grid gap-3 p-3 md:hidden">
            {loading ? (
              <div className="py-14 text-center">
                <span className="mx-auto mb-3 block h-7 w-7 animate-spin rounded-full border-2 border-violet-300/20 border-t-cyan-300" />
                <span className="text-xs text-slate-400">Loading direct-income records...</span>
              </div>
            ) : paginated.length === 0 ? (
              <div className="rounded-xl border border-white/[0.06] bg-black/10 px-4 py-12 text-center">
                <ReceiptText size={22} className="mx-auto mb-3 text-slate-500" />
                <p className="text-sm font-semibold text-slate-300">No direct income records found</p>
                <p className="mt-1 text-xs text-slate-500">Try another search.</p>
              </div>
            ) : (
              paginated.map((txn, index) => {
                const packageAmount = getPackageAmount(txn);
                const cleanDescription = getCleanDescription(txn);
                return (
                  <article
                    key={txn._id || index}
                    className="rounded-xl border border-white/[0.08] bg-gradient-to-br from-white/[0.045] to-white/[0.015] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,.035)]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[9px] font-bold uppercase tracking-[0.15em] text-slate-500">From user</p>
                        <p className="mt-1 flex items-center gap-2 break-all text-sm font-semibold text-slate-100">
                          <UserCircle size={16} className="shrink-0 text-violet-300" />
                          {txn.fromUserId || "N/A"}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-lg border border-emerald-300/20 bg-emerald-300/[0.08] px-3 py-1.5 text-xs font-bold tabular-nums text-emerald-300">
                        + ${formatMoney(txn.amount)}
                      </span>
                    </div>
                    <div className="my-4 h-px bg-white/[0.07]" />
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-500">Package</p>
                        <p className="mt-1 text-sm font-semibold tabular-nums text-violet-100">
                          ${formatMoney(packageAmount)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-500">Date</p>
                        <p className="mt-1 text-sm text-slate-300">{formatDate(txn.createdAt)}</p>
                      </div>
                    </div>
                    <div className="mt-4 border-t border-white/[0.06] pt-3">
                      <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-500">Description</p>
                      <p className="mt-1 break-words text-xs leading-5 text-slate-400">{cleanDescription}</p>
                    </div>
                    <p className="mt-3 text-right text-[9px] tabular-nums text-slate-600">
                      #{indexOfFirst + index + 1}
                    </p>
                  </article>
                );
              })
            )}
          </div>

          {/* Pagination */}
          {!loading && filtered.length > 0 && (
            <footer className="flex flex-col gap-3 border-t border-white/[0.07] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <p className="text-[10px] text-slate-500">
                Showing{" "}
                <span className="font-semibold text-slate-200">{indexOfFirst + 1}–{indexOfLast}</span>
                {" "}of{" "}
                <span className="font-semibold text-slate-200">{filtered.length}</span> entries
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                  disabled={safePage === 1}
                  className="inline-flex h-9 items-center gap-1 rounded-lg border border-white/10 px-3 text-[10px] font-semibold text-slate-300 transition hover:border-violet-300/30 hover:bg-violet-300/[0.06] disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <ChevronLeft size={14} /> Previous
                </button>
                {pageNumbers.map((page) => (
                  <button
                    type="button"
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    aria-current={safePage === page ? "page" : undefined}
                    className={`h-9 min-w-9 rounded-lg border px-3 text-[10px] font-bold transition ${
                      safePage === page
                        ? "border-violet-300/35 bg-violet-300/[0.12] text-violet-100"
                        : "border-white/10 text-slate-400 hover:border-white/20 hover:text-white"
                    }`}
                  >
                    {page}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                  disabled={safePage === totalPages}
                  className="inline-flex h-9 items-center gap-1 rounded-lg border border-white/10 px-3 text-[10px] font-semibold text-slate-300 transition hover:border-cyan-300/30 hover:bg-cyan-300/[0.06] disabled:cursor-not-allowed disabled:opacity-30"
                >
                  Next <ChevronRight size={14} />
                </button>
              </div>
            </footer>
          )}
        </section>
      </div>
    </main>
  );
};

export default DirectIncome;
