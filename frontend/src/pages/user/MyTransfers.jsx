import React, { useEffect, useState, useCallback, useMemo } from "react";
import api from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  ArrowRightLeft,
  ArrowUpRight,
  ArrowDownLeft,
  Wallet,
  RefreshCw,
  Send,
  Download,
} from "lucide-react";

const formatAmount = (value) => {
  const amount = Number(value);
  return Number.isFinite(amount)
    ? amount.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    : "0.00";
};

const formatDateTime = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return { date: "Date unavailable", time: "" };
  return {
    date: date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    }),
    time: date.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
      timeZone: "Asia/Kolkata",
    }),
  };
};

const MyTransfers = () => {
  const { user } = useAuth();
  const [transfers, setTransfers] = useState([]);
  const [view, setView] = useState("sent");
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const userId = user?.userId;

  const fetchTransfers = useCallback(async () => {
    if (!userId) {
      setTransfers([]);
      setLoading(false);
      setError("User account was not found. Please sign in again.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      const res = await api.get(
        `/wallet/history/${encodeURIComponent(userId)}?t=${Date.now()}`
      );

      let rawData = [];
      if (res.data && Array.isArray(res.data.history)) {
        rawData = res.data.history;
      } else if (Array.isArray(res.data)) {
        rawData = res.data;
      }

      // Only show main Wallet P2P transfers.
      const p2pData = rawData.filter(
        (transaction) =>
          String(transaction.type || "").toLowerCase() === "transfer"
      );

      // Normalize the API records for the sent / received views.
      const formattedData = p2pData.map((transaction) => {
        const amountValue =
          transaction.amount ?? transaction.grossAmount ?? 0;
        const amount = Number(
          amountValue && typeof amountValue === "object" && amountValue.$numberDecimal
            ? amountValue.$numberDecimal
            : amountValue
        );
        const safeAmount = Number.isFinite(amount) ? amount : 0;

        const isSender =
          String(transaction.fromUserId) === String(userId) ||
          (!transaction.fromUserId && String(transaction.userId) === String(userId));
        const isReceiver = String(transaction.toUserId) === String(userId);

        return {
          ...transaction,
          amt: Math.abs(safeAmount),
          isSent: isSender && !isReceiver ? true : isReceiver ? false : true,
          partyId:
            isSender && !isReceiver
              ? transaction.toUserId
              : transaction.fromUserId || transaction.userId,
          dateObj: transaction.createdAt || transaction.date || new Date(),
        };
      });

      // Preserve the existing duplicate-removal window (10 seconds).
      const uniqueData = formattedData.reduce((accumulator, current) => {
        const isDuplicate = accumulator.find(
          (item) =>
            item.amt === current.amt &&
            item.isSent === current.isSent &&
            String(item.partyId || "") === String(current.partyId || "") &&
            Math.abs(
              new Date(item.dateObj).getTime() - new Date(current.dateObj).getTime()
            ) < 10000
        );

        if (!isDuplicate) accumulator.push(current);
        return accumulator;
      }, []);

      const sortedData = uniqueData.sort(
        (a, b) => new Date(b.dateObj).getTime() - new Date(a.dateObj).getTime()
      );
      setTransfers(sortedData);
    } catch (fetchError) {
      console.error("Failed to fetch transfers", fetchError);
      setTransfers([]);
      setError(
        fetchError.response?.data?.message ||
          "Unable to load transfer history. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchTransfers();
  }, [fetchTransfers]);

  const sentTransfers = useMemo(
    () => transfers.filter((transaction) => transaction.isSent),
    [transfers]
  );
  const receivedTransfers = useMemo(
    () => transfers.filter((transaction) => !transaction.isSent),
    [transfers]
  );
  const filteredTransfers = view === "sent" ? sentTransfers : receivedTransfers;

  const totalSentAmount = useMemo(
    () => sentTransfers.reduce((sum, transaction) => sum + transaction.amt, 0),
    [sentTransfers]
  );
  const totalReceivedAmount = useMemo(
    () =>
      receivedTransfers.reduce((sum, transaction) => sum + transaction.amt, 0),
    [receivedTransfers]
  );

  const searchedTransfers = useMemo(() => {
    const searchLower = searchTerm.trim().toLowerCase();
    if (!searchLower) return filteredTransfers;
    return filteredTransfers.filter(
      (transaction) =>
        String(transaction.partyId || "").toLowerCase().includes(searchLower)
    );
  }, [filteredTransfers, searchTerm]);

  const totalPages = Math.max(1, Math.ceil(searchedTransfers.length / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const firstIndex = (safePage - 1) * itemsPerPage;
  const paginatedTransfers = searchedTransfers.slice(
    firstIndex,
    firstIndex + itemsPerPage
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [view, searchTerm, itemsPerPage]);

  const handlePrev = () => setCurrentPage((page) => Math.max(1, page - 1));
  const handleNext = () =>
    setCurrentPage((page) => Math.min(totalPages, page + 1));

  const isSentView = view === "sent";

  const WalletBadge = () => (
    <span className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300/20 bg-sky-300/10 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-sky-200">
      <Wallet size={12} />
      Wallet
    </span>
  );

  const AmountValue = ({ transaction }) => (
    <span
      className={`inline-flex items-center justify-end gap-1.5 whitespace-nowrap text-base font-bold tabular-nums ${
        isSentView ? "text-rose-300" : "text-emerald-300"
      }`}
    >
      {isSentView ? <ArrowUpRight size={15} /> : <ArrowDownLeft size={15} />}
      {isSentView ? "−" : "+"}
      ${formatAmount(transaction.amt)}
    </span>
  );

  const TransferRow = ({ transaction, index }) => {
    const dateTime = formatDateTime(transaction.dateObj);
    return (
      <tr className="border-b border-white/[0.055] transition-colors hover:bg-violet-300/[0.035]">
        <td className="px-4 py-4 text-center text-xs tabular-nums text-slate-500">
          {firstIndex + index + 1}
        </td>
        <td className="whitespace-nowrap px-4 py-4">
          <p className="text-xs font-semibold text-slate-200">{dateTime.date}</p>
          <p className="mt-1 text-[10px] text-slate-500">{dateTime.time} IST</p>
        </td>
        <td className="px-4 py-4 text-center">
          <WalletBadge />
        </td>
        <td className="px-4 py-4 text-center">
          <span className="inline-flex max-w-[190px] items-center rounded-lg border border-white/[0.08] bg-white/[0.035] px-3 py-1.5 font-mono text-xs font-semibold text-slate-200">
            <span className="truncate">{transaction.partyId || "—"}</span>
          </span>
        </td>
        <td className="px-5 py-4 text-right">
          <AmountValue transaction={transaction} />
        </td>
      </tr>
    );
  };

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-[#080914] px-3 pb-10 pt-5 font-sans text-white sm:px-5 sm:pt-7 lg:px-8">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 top-24 h-96 w-96 rounded-full bg-violet-600/[0.10] blur-[125px]" />
        <div className="absolute -right-40 top-[35%] h-[30rem] w-[30rem] rounded-full bg-cyan-500/[0.07] blur-[135px]" />
      </div>

      <div className="relative mx-auto w-full max-w-7xl">
        {/* Compact page heading; no oversized hero section. */}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-violet-300/20 bg-violet-300/[0.09] text-violet-200">
              <ArrowRightLeft size={21} />
            </span>
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-cyan-300/75">
                Main Wallet activity
              </p>
              <h1 className="mt-0.5 text-xl font-bold tracking-tight text-white sm:text-2xl">
                My Transfers
              </h1>
              <p className="mt-1 text-[11px] text-slate-400">
                Review main Wallet transfers you have sent and received
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={fetchTransfers}
            disabled={loading}
            className="inline-flex min-h-10 items-center justify-center gap-2 self-start rounded-xl border border-white/10 bg-white/[0.04] px-4 text-xs font-semibold text-slate-200 transition hover:border-cyan-300/25 hover:bg-cyan-300/[0.07] hover:text-cyan-100 disabled:cursor-not-allowed disabled:opacity-50 sm:self-center"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {/* Sent / received totals */}
        <section className="mb-5 grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="relative overflow-hidden rounded-2xl border border-rose-300/15 bg-gradient-to-br from-rose-400/[0.09] via-[#141421] to-[#0d0e1b] p-4 sm:p-5">
            <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-rose-400/[0.08] blur-2xl" />
            <div className="relative flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-rose-200/65">
                  Total sent
                </p>
                <p className="mt-2 text-2xl font-bold tabular-nums text-white">
                  ${formatAmount(totalSentAmount)}
                </p>
                <p className="mt-1 text-xs text-slate-400">Main Wallet transfers</p>
              </div>
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-300/20 bg-rose-300/10 text-rose-200">
                <Send size={21} />
              </span>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-emerald-300/15 bg-gradient-to-br from-emerald-400/[0.08] via-[#121923] to-[#0d0e1b] p-4 sm:p-5">
            <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-emerald-400/[0.08] blur-2xl" />
            <div className="relative flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-emerald-200/65">
                  Total received
                </p>
                <p className="mt-2 text-2xl font-bold tabular-nums text-white">
                  ${formatAmount(totalReceivedAmount)}
                </p>
                <p className="mt-1 text-xs text-slate-400">Main Wallet transfers</p>
              </div>
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-300/20 bg-emerald-300/10 text-emerald-200">
                <Download size={21} />
              </span>
            </div>
          </div>
        </section>

        {/* View switcher and record tools */}
        <section className="mb-4 rounded-2xl border border-white/[0.08] bg-[#101221]/90 p-3 shadow-[0_16px_45px_rgba(0,0,0,.18)] sm:p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-white/[0.06] bg-black/20 p-1 sm:inline-flex sm:w-fit">
              <button
                type="button"
                onClick={() => setView("sent")}
                aria-pressed={view === "sent"}
                className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-4 text-xs font-bold transition ${
                  view === "sent"
                    ? "border border-rose-300/20 bg-rose-300/10 text-rose-100 shadow-[0_4px_18px_rgba(251,113,133,.08)]"
                    : "text-slate-400 hover:bg-white/[0.04] hover:text-white"
                }`}
              >
                <ArrowUpRight size={15} /> Sent
                <span className="rounded-md bg-black/20 px-1.5 py-0.5 text-[10px]">
                  {sentTransfers.length}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setView("received")}
                aria-pressed={view === "received"}
                className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-4 text-xs font-bold transition ${
                  view === "received"
                    ? "border border-emerald-300/20 bg-emerald-300/10 text-emerald-100 shadow-[0_4px_18px_rgba(52,211,153,.08)]"
                    : "text-slate-400 hover:bg-white/[0.04] hover:text-white"
                }`}
              >
                <ArrowDownLeft size={15} /> Received
                <span className="rounded-md bg-black/20 px-1.5 py-0.5 text-[10px]">
                  {receivedTransfers.length}
                </span>
              </button>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <label className="relative block min-w-0 sm:w-72">
                <span className="sr-only">Search transfers</span>
                <Search
                  size={15}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder={
                    isSentView
                      ? "Search receiver user ID..."
                      : "Search sender user ID..."
                  }
                  className="h-10 w-full rounded-xl border border-white/10 bg-[#090b16] pl-10 pr-3 text-xs text-white outline-none transition placeholder:text-slate-600 focus:border-violet-300/40 focus:ring-2 focus:ring-violet-400/10"
                />
              </label>
              <label className="flex items-center gap-2 text-[10px] font-medium text-slate-500">
                <span className="whitespace-nowrap">Rows</span>
                <select
                  value={itemsPerPage}
                  onChange={(event) => setItemsPerPage(Number(event.target.value))}
                  className="h-10 min-w-[92px] rounded-xl border border-white/10 bg-[#090b16] px-3 text-xs font-semibold text-slate-200 outline-none focus:border-cyan-300/35"
                >
                  {[10, 20, 50, 100].map((value) => (
                    <option key={value} value={value}>
                      {value} rows
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-white/[0.055] pt-3 text-[10px] text-slate-500">
            <span>
              {isSentView ? "Outgoing Wallet transfers" : "Incoming Wallet transfers"}
            </span>
            <span className="font-semibold text-slate-300">
              {searchedTransfers.length.toLocaleString("en-IN")} records
            </span>
          </div>
        </section>

        {error && !loading && (
          <div className="mb-4 rounded-xl border border-rose-300/15 bg-rose-400/[0.07] px-4 py-3 text-xs text-rose-200">
            {error}
          </div>
        )}

        {/* Desktop transaction table */}
        <section className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0e1120]/95 shadow-[0_22px_60px_rgba(0,0,0,.25)]">
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead>
                <tr className="border-b border-white/[0.07] bg-white/[0.025]">
                  <th className="w-16 px-4 py-4 text-center text-[9px] font-bold uppercase tracking-[0.16em] text-slate-500">
                    No.
                  </th>
                  <th className="px-4 py-4 text-[9px] font-bold uppercase tracking-[0.16em] text-slate-500">
                    Date &amp; time
                  </th>
                  <th className="px-4 py-4 text-center text-[9px] font-bold uppercase tracking-[0.16em] text-slate-500">
                    Wallet
                  </th>
                  <th className="px-4 py-4 text-center text-[9px] font-bold uppercase tracking-[0.16em] text-slate-500">
                    {isSentView ? "To user" : "From user"}
                  </th>
                  <th className="px-5 py-4 text-right text-[9px] font-bold uppercase tracking-[0.16em] text-slate-500">
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-16 text-center">
                      <span className="mx-auto mb-3 block h-7 w-7 animate-spin rounded-full border-2 border-violet-300/20 border-t-cyan-300" />
                      <span className="text-xs text-slate-400">Loading transfers...</span>
                    </td>
                  </tr>
                ) : paginatedTransfers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-16 text-center">
                      <span className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-white/[0.08] bg-white/[0.025] text-slate-500">
                        <ArrowRightLeft size={20} />
                      </span>
                      <p className="text-sm font-semibold text-slate-300">
                        No {view} transfers found
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Your matching transfer records will appear here.
                      </p>
                    </td>
                  </tr>
                ) : (
                  paginatedTransfers.map((transaction, index) => (
                    <TransferRow
                      key={transaction._id || `${transaction.dateObj}-${index}`}
                      transaction={transaction}
                      index={index}
                    />
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile and tablet transaction cards */}
          <div className="grid gap-3 p-3 lg:hidden sm:p-4">
            {loading ? (
              <div className="py-14 text-center">
                <span className="mx-auto mb-3 block h-7 w-7 animate-spin rounded-full border-2 border-violet-300/20 border-t-cyan-300" />
                <span className="text-xs text-slate-400">Loading transfers...</span>
              </div>
            ) : paginatedTransfers.length === 0 ? (
              <div className="rounded-xl border border-white/[0.06] bg-black/10 px-4 py-12 text-center">
                <ArrowRightLeft size={22} className="mx-auto mb-3 text-slate-500" />
                <p className="text-sm font-semibold text-slate-300">
                  No {view} transfers found
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Try another search or switch the transfer tab.
                </p>
              </div>
            ) : (
              paginatedTransfers.map((transaction, index) => {
                const dateTime = formatDateTime(transaction.dateObj);
                return (
                  <article
                    key={transaction._id || `${transaction.dateObj}-${index}`}
                    className="rounded-xl border border-white/[0.08] bg-gradient-to-br from-white/[0.045] to-white/[0.015] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,.035)]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[9px] font-bold uppercase tracking-[0.15em] text-slate-500">
                          {isSentView ? "Sent to" : "Received from"}
                        </p>
                        <p className="mt-1 break-all font-mono text-sm font-semibold text-slate-100">
                          {transaction.partyId || "—"}
                        </p>
                      </div>
                      <AmountValue transaction={transaction} />
                    </div>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-3">
                      <WalletBadge />
                      <div className="text-right">
                        <p className="text-[10px] font-semibold text-slate-300">
                          {dateTime.date}
                        </p>
                        <p className="mt-0.5 text-[9px] text-slate-500">
                          {dateTime.time} IST
                        </p>
                      </div>
                    </div>
                    <p className="mt-3 text-right text-[9px] tabular-nums text-slate-600">
                      #{firstIndex + index + 1}
                    </p>
                  </article>
                );
              })
            )}
          </div>

          {/* Pagination */}
          {!loading && searchedTransfers.length > 0 && (
            <footer className="flex flex-col gap-3 border-t border-white/[0.07] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <p className="text-[10px] text-slate-500">
                Showing{" "}
                <span className="font-semibold text-slate-200">
                  {firstIndex + 1}–{Math.min(firstIndex + itemsPerPage, searchedTransfers.length)}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-slate-200">
                  {searchedTransfers.length}
                </span>{" "}
                entries
              </p>
              <div className="flex items-center justify-between gap-2 sm:justify-end">
                <button
                  type="button"
                  onClick={handlePrev}
                  disabled={safePage === 1}
                  className="inline-flex h-9 items-center gap-1 rounded-lg border border-white/10 px-3 text-[10px] font-semibold text-slate-300 transition hover:border-violet-300/30 hover:bg-violet-300/[0.06] disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <ChevronLeft size={14} /> Previous
                </button>
                <span className="min-w-[72px] rounded-lg border border-violet-300/15 bg-violet-300/[0.07] px-3 py-2 text-center text-[10px] font-bold text-violet-100">
                  {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  onClick={handleNext}
                  disabled={safePage >= totalPages}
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

export default MyTransfers;
