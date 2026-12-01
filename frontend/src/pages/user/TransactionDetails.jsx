import React, { useEffect, useState } from "react";
import api from "../../api/axios";
import { getUserId } from "../../utils/authUtils";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  FileText,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowRightLeft,
  ListFilter,
  ArrowDownUp,
  Wallet,
  Clock3,
} from "lucide-react";

const TransactionDetails = () => {
  const userId = String(getUserId() || "").trim();
  const [transactions, setTransactions] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const fetchTransactions = async () => {
      if (!userId) {
        if (isMounted) {
          setTransactions([]);
          setFiltered([]);
          setLoading(false);
        }
        return;
      }

      setLoading(true);
      try {
        const res = await api.get(
          `/transaction/transactions/${encodeURIComponent(userId)}?t=${Date.now()}`
        );

        let sorted = Array.isArray(res.data) ? [...res.data] : [];
        sorted.sort(
          (a, b) =>
            new Date(b.createdAt || b.date).getTime() -
            new Date(a.createdAt || a.date).getTime()
        );

        // Keep the strict ledger filter from the original page.
        sorted = sorted.filter((txn) => {
          const tType = (txn.type || "").toLowerCase();
          const tSource = (txn.source || "").toLowerCase();
          const tDesc = (txn.description || "").toLowerCase();
          const tUserId = String(txn.userId);
          const tFrom = String(txn.fromUserId);
          const tTo = String(txn.toUserId);
          const me = userId;

          // Exclude Instant Leader Bonus records.
          if (
            tSource === "instant_leader_bonus" ||
            tDesc.includes("instant leader bonus") ||
            tDesc.includes("instant bonus")
          ) {
            return false;
          }

          // Exclude promotional top-ups.
          if (
            tType === "topup" &&
            txn.description?.toUpperCase().includes("PROMOTION")
          ) {
            return false;
          }

          // Show records explicitly belonging to this user's ledger.
          if (tUserId === me) return true;

          // Show transfers/top-ups where this user is sender or receiver.
          if (tType === "transfer" || tType === "topup") {
            if (tFrom === me || tTo === me) return true;
          }

          return false;
        });

        if (isMounted) {
          setTransactions(sorted);
          setFiltered(sorted);
        }
      } catch (err) {
        console.error("Failed to fetch transactions", err);
        if (isMounted) {
          setTransactions([]);
          setFiltered([]);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchTransactions();
    return () => {
      isMounted = false;
    };
  }, [userId]);

  const isCreditType = (type = "") =>
    [
      "deposit",
      "credit_to_wallet",
      "roi_income",
      "referral_income",
      "topup_income",
      "binary",
      "spin_income",
      "level_income",
      "direct_income",
      "plan_income",
      "transfer",
      "reward_income",
      "fast_track",
    ].includes(type.toLowerCase());

  const isDebitType = (type = "") =>
    ["withdrawal", "buy_spin", "topup", "transfer"].includes(
      type.toLowerCase()
    );

  useEffect(() => {
    let result = [...transactions];

    if (search.trim() !== "") {
      const value = search.trim().toLowerCase();
      result = result.filter(
        (txn) =>
          txn.type?.toLowerCase().includes(value) ||
          txn.description?.toLowerCase().includes(value) ||
          String(txn.fromUserId || "").toLowerCase().includes(value) ||
          String(txn.toUserId || "").toLowerCase().includes(value)
      );
    }

    if (filterType === "credit") {
      result = result.filter(
        (txn) =>
          isCreditType(txn.type) && String(txn.fromUserId) !== userId
      );
    } else if (filterType === "debit") {
      result = result.filter(
        (txn) => isDebitType(txn.type) && String(txn.toUserId) !== userId
      );
    }

    setFiltered(result);
    setCurrentPage(1);
  }, [search, filterType, transactions, userId]);

  const totalPages = Math.ceil(filtered.length / itemsPerPage) || 1;
  const safePage = Math.min(currentPage, totalPages);
  const indexOfLast = safePage * itemsPerPage;
  const indexOfFirst = indexOfLast - itemsPerPage;
  const paginated = filtered.slice(indexOfFirst, indexOfLast);

  const formatAmount = (txn) => {
    const type = txn.type?.toLowerCase() || "";
    let amt = 0;

    if (
      txn.amount &&
      typeof txn.amount === "object" &&
      txn.amount.$numberDecimal
    ) {
      amt = parseFloat(txn.amount.$numberDecimal);
    } else if (txn.amount !== undefined && txn.amount !== null) {
      amt = parseFloat(txn.amount);
    } else {
      amt = parseFloat(txn.grossAmount || 0);
    }

    const safeAmount = Number.isFinite(amt) ? amt : 0;
    let colorClass = "text-slate-200";
    let display = `$${safeAmount.toFixed(2)}`;
    let icon = <ArrowRightLeft size={15} />;

    if (type === "transfer" || type === "topup") {
      if (String(txn.toUserId) === userId || String(txn.userId) === userId) {
        if (
          type === "topup" &&
          String(txn.userId) === userId &&
          String(txn.fromUserId) !== userId
        ) {
          display = `+$${safeAmount.toFixed(2)}`;
          colorClass = "text-emerald-300";
          icon = <ArrowDownLeft size={15} />;
        } else if (type === "transfer" && String(txn.toUserId) === userId) {
          display = `+$${safeAmount.toFixed(2)}`;
          colorClass = "text-emerald-300";
          icon = <ArrowDownLeft size={15} />;
        } else {
          display = `-$${safeAmount.toFixed(2)}`;
          colorClass = "text-rose-300";
          icon = <ArrowUpRight size={15} />;
        }
      } else if (String(txn.fromUserId) === userId) {
        display = `-$${safeAmount.toFixed(2)}`;
        colorClass = "text-rose-300";
        icon = <ArrowUpRight size={15} />;
      }
    } else if (isCreditType(type)) {
      display = `+$${safeAmount.toFixed(2)}`;
      colorClass = "text-emerald-300";
      icon = <ArrowDownLeft size={15} />;
    } else if (isDebitType(type)) {
      display = `-$${Math.abs(safeAmount).toFixed(2)}`;
      colorClass = "text-rose-300";
      icon = <ArrowUpRight size={15} />;
    }

    return { display, colorClass, icon };
  };

  const formatDate = (value) => {
    const date = new Date(value);
    if (!value || Number.isNaN(date.getTime())) {
      return { date: "Date unavailable", time: "--" };
    }

    return {
      date: date.toLocaleDateString("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
      time: date.toLocaleTimeString("en-IN", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      }),
    };
  };

  const cleanDescription = (description) =>
    description
      ? description
          .replace(/\s*\(Leader\)/gi, "")
          .replace(/leader settlement:?\s*/gi, "")
          .replace(/(singel|single)\s?leg/gi, "Community Income")
          .replace(/pool/gi, "Community Income")
          .replace(/unlocked/gi, "")
          .trim()
      : "-";

  const handlePrev = () =>
    safePage > 1 && setCurrentPage((page) => page - 1);
  const handleNext = () =>
    safePage < totalPages && setCurrentPage((page) => page + 1);

  return (
    <main className="relative z-10 mx-auto w-full max-w-[1500px] px-3 pb-8 pt-3 text-white sm:px-5 lg:px-7">
      <style>{`
        .transaction-scroll::-webkit-scrollbar { height: 7px; width: 7px; }
        .transaction-scroll::-webkit-scrollbar-track { background: #101426; }
        .transaction-scroll::-webkit-scrollbar-thumb { background: #5546a8; border-radius: 20px; }
        .transaction-scroll { scrollbar-color: #5546a8 #101426; scrollbar-width: thin; }
      `}</style>

      {/* Compact top strip: intentionally no large page-intro heading. */}
      <section className="mb-4 flex flex-col gap-3 rounded-2xl border border-violet-300/15 bg-[#111528]/90 p-4 shadow-[0_14px_40px_rgba(0,0,0,0.22)] sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cyan-300/20 bg-cyan-300/10 text-cyan-300">
            <FileText size={19} />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-cyan-300">
              Account activity
            </p>
            <p className="mt-1 text-sm text-slate-400">
              Review your latest wallet movements
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-white/[0.035] px-3 py-2 sm:min-w-[175px] sm:justify-start">
          <div className="flex items-center gap-2 text-slate-400">
            <ListFilter size={15} className="text-violet-300" />
            <span className="text-[10px] font-bold uppercase tracking-[0.16em]">
              Records
            </span>
          </div>
          <span className="ml-auto text-lg font-bold tabular-nums text-white">
            {filtered.length}
          </span>
        </div>
      </section>

      {/* Search and filters */}
      <section className="mb-4 rounded-2xl border border-white/[0.08] bg-[#111528]/90 p-3 shadow-[0_12px_35px_rgba(0,0,0,0.18)] sm:p-4">
        <div className="mb-3 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
          <ArrowDownUp size={14} className="text-cyan-300" />
          <span>Find a transaction</span>
        </div>

        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_190px_150px]">
          <label className="relative block min-w-0">
            <span className="sr-only">Search transactions</span>
            <Search
              size={17}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search type, user ID or description..."
              className="h-12 w-full rounded-xl border border-white/10 bg-[#090e1b] pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-300/50 focus:ring-2 focus:ring-cyan-300/10"
            />
          </label>

          <label className="block">
            <span className="sr-only">Transaction type</span>
            <select
              value={filterType}
              onChange={(event) => setFilterType(event.target.value)}
              className="h-12 w-full cursor-pointer rounded-xl border border-white/10 bg-[#090e1b] px-3 text-sm font-medium text-slate-200 outline-none transition focus:border-violet-300/50"
            >
              <option value="all">All transactions</option>
              <option value="credit">Credits only</option>
              <option value="debit">Debits only</option>
            </select>
          </label>

          <label className="block">
            <span className="sr-only">Rows per page</span>
            <select
              value={itemsPerPage}
              onChange={(event) => {
                setItemsPerPage(Number(event.target.value));
                setCurrentPage(1);
              }}
              className="h-12 w-full cursor-pointer rounded-xl border border-white/10 bg-[#090e1b] px-3 text-sm font-medium text-slate-200 outline-none transition focus:border-violet-300/50"
            >
              <option value={10}>10 per page</option>
              <option value={20}>20 per page</option>
              <option value={50}>50 per page</option>
              <option value={100}>100 per page</option>
            </select>
          </label>
        </div>
      </section>

      {/* Desktop transaction table */}
      <section className="hidden overflow-hidden rounded-2xl border border-violet-300/15 bg-[#111528]/95 shadow-[0_18px_50px_rgba(0,0,0,0.25)] md:block">
        <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
          <div className="flex items-center gap-2">
            <Wallet size={16} className="text-cyan-300" />
            <span className="text-xs font-semibold text-slate-200">
              Transaction records
            </span>
          </div>
          <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-slate-500">
            All times in IST
          </span>
        </div>

        <div className="transaction-scroll w-full overflow-x-auto">
          <table className="w-full min-w-[1050px] text-left text-xs">
            <thead className="bg-[#171d35] text-[10px] uppercase tracking-[0.15em] text-slate-400">
              <tr>
                <th className="w-16 px-4 py-4 text-center font-bold">#</th>
                <th className="px-4 py-4 font-bold">Date &amp; time</th>
                <th className="px-4 py-4 font-bold">Transaction type</th>
                <th className="px-4 py-4 text-right font-bold">Amount</th>
                <th className="px-4 py-4 font-bold">From user</th>
                <th className="px-4 py-4 font-bold">To user</th>
                <th className="px-4 py-4 font-bold">Description</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-white/[0.055]">
              {loading ? (
                <tr>
                  <td colSpan="7" className="px-4 py-16 text-center">
                    <span className="mx-auto mb-3 block h-8 w-8 animate-spin rounded-full border-2 border-violet-300/20 border-t-cyan-300" />
                    <span className="text-xs font-medium text-slate-400">
                      Loading transactions...
                    </span>
                  </td>
                </tr>
              ) : paginated.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-4 py-16 text-center">
                    <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-slate-500">
                      <FileText size={19} />
                    </div>
                    <p className="text-sm font-semibold text-slate-300">
                      No transactions found
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Try another search term or change the filter.
                    </p>
                  </td>
                </tr>
              ) : (
                paginated.map((txn, idx) => {
                  const date = formatDate(txn.createdAt || txn.date);
                  const amount = formatAmount(txn);
                  const description = cleanDescription(txn.description);

                  return (
                    <tr
                      key={txn._id || idx}
                      className="transition-colors hover:bg-violet-300/[0.045]"
                    >
                      <td className="px-4 py-4 text-center font-mono text-[11px] text-slate-600">
                        {indexOfFirst + idx + 1}
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex min-w-[125px] flex-col gap-1">
                          <span className="font-medium text-slate-200">
                            {date.date}
                          </span>
                          <span className="flex items-center gap-1 text-[10px] text-slate-500">
                            <Clock3 size={11} /> {date.time}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span className="inline-flex items-center gap-2 rounded-lg border border-violet-300/15 bg-violet-300/[0.07] px-2.5 py-1.5 text-[10px] font-bold tracking-wide text-violet-200">
                          <span className="text-cyan-300">{amount.icon}</span>
                          {(txn.type || "-").replace(/_/g, " ").toUpperCase()}
                        </span>
                      </td>
                      <td className={`px-4 py-4 text-right text-sm font-bold tabular-nums ${amount.colorClass}`}>
                        {amount.display}
                      </td>
                      <td className="px-4 py-4 font-mono text-[11px] text-slate-400">
                        {txn.fromUserId ? (
                          <span className="inline-flex rounded-md border border-white/[0.07] bg-white/[0.035] px-2 py-1">
                            {String(txn.fromUserId) === userId
                              ? "Self"
                              : txn.fromUserId}
                          </span>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td className="px-4 py-4 font-mono text-[11px] text-slate-400">
                        {txn.toUserId ? (
                          <span className="inline-flex rounded-md border border-white/[0.07] bg-white/[0.035] px-2 py-1">
                            {String(txn.toUserId) === userId
                              ? "Self"
                              : txn.toUserId}
                          </span>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td
                        className="max-w-[280px] px-4 py-4 text-xs leading-5 text-slate-300"
                        title={description}
                      >
                        <span className="line-clamp-2">{description}</span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Mobile transaction cards */}
      <section className="space-y-3 md:hidden">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
            <Wallet size={15} className="text-cyan-300" />
            Transaction records
          </div>
          <span className="text-[10px] text-slate-500">IST</span>
        </div>

        {loading ? (
          <div className="flex min-h-[220px] flex-col items-center justify-center rounded-2xl border border-white/[0.08] bg-[#111528]">
            <span className="mb-3 h-8 w-8 animate-spin rounded-full border-2 border-violet-300/20 border-t-cyan-300" />
            <span className="text-xs text-slate-400">Loading transactions...</span>
          </div>
        ) : paginated.length === 0 ? (
          <div className="rounded-2xl border border-white/[0.08] bg-[#111528] px-4 py-14 text-center">
            <FileText size={24} className="mx-auto mb-3 text-slate-500" />
            <p className="text-sm font-semibold text-slate-300">
              No transactions found
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Try changing the search or filter.
            </p>
          </div>
        ) : (
          paginated.map((txn, idx) => {
            const date = formatDate(txn.createdAt || txn.date);
            const amount = formatAmount(txn);
            const description = cleanDescription(txn.description);

            return (
              <article
                key={txn._id || idx}
                className="overflow-hidden rounded-2xl border border-violet-300/15 bg-[#111528] shadow-[0_10px_28px_rgba(0,0,0,0.18)]"
              >
                <div className="flex items-start justify-between gap-3 p-4">
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-violet-300/15 bg-violet-300/[0.08] text-cyan-300">
                      {amount.icon}
                    </div>
                    <div className="min-w-0">
                      <p className="break-words text-xs font-bold leading-5 text-slate-100">
                        {(txn.type || "Transaction")
                          .replace(/_/g, " ")
                          .toUpperCase()}
                      </p>
                      <p className="mt-1 flex items-center gap-1 text-[10px] text-slate-500">
                        <Clock3 size={11} /> {date.date} · {date.time}
                      </p>
                    </div>
                  </div>
                  <p className={`shrink-0 text-base font-bold tabular-nums ${amount.colorClass}`}>
                    {amount.display}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 border-t border-white/[0.06] px-4 py-3">
                  <div className="min-w-0">
                    <p className="mb-1 text-[9px] font-bold uppercase tracking-[0.15em] text-slate-600">
                      From user
                    </p>
                    <p className="break-all font-mono text-[11px] text-slate-300">
                      {txn.fromUserId
                        ? String(txn.fromUserId) === userId
                          ? "Self"
                          : txn.fromUserId
                        : "-"}
                    </p>
                  </div>
                  <div className="min-w-0 border-l border-white/[0.06] pl-3">
                    <p className="mb-1 text-[9px] font-bold uppercase tracking-[0.15em] text-slate-600">
                      To user
                    </p>
                    <p className="break-all font-mono text-[11px] text-slate-300">
                      {txn.toUserId
                        ? String(txn.toUserId) === userId
                          ? "Self"
                          : txn.toUserId
                        : "-"}
                    </p>
                  </div>
                </div>

                <div className="border-t border-white/[0.06] bg-white/[0.02] px-4 py-3">
                  <p className="mb-1 text-[9px] font-bold uppercase tracking-[0.15em] text-slate-600">
                    Description
                  </p>
                  <p className="break-words text-xs leading-5 text-slate-300">
                    {description}
                  </p>
                </div>
                <div className="h-[2px] bg-gradient-to-r from-violet-400/60 via-cyan-300/40 to-transparent" />
              </article>
            );
          })
        )}
      </section>

      {/* Pagination */}
      {!loading && filtered.length > 0 && (
        <footer className="mt-4 flex flex-col gap-3 rounded-2xl border border-white/[0.07] bg-[#111528]/90 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[11px] text-slate-500">
            Showing{" "}
            <span className="font-semibold text-slate-200">
              {indexOfFirst + 1}–{Math.min(indexOfLast, filtered.length)}
            </span>{" "}
            of <span className="font-semibold text-slate-200">{filtered.length}</span> records
          </p>

          <div className="flex items-center justify-between gap-2 sm:justify-end">
            <button
              type="button"
              onClick={handlePrev}
              disabled={safePage === 1}
              aria-label="Previous page"
              className="flex h-9 items-center gap-1 rounded-lg border border-white/10 px-3 text-xs font-semibold text-slate-300 transition hover:border-violet-300/40 hover:bg-violet-300/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronLeft size={15} /> Previous
            </button>
            <span className="min-w-[66px] rounded-lg border border-cyan-300/15 bg-cyan-300/[0.06] px-3 py-2 text-center text-xs font-bold tabular-nums text-cyan-200">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              onClick={handleNext}
              disabled={safePage === totalPages}
              aria-label="Next page"
              className="flex h-9 items-center gap-1 rounded-lg border border-white/10 px-3 text-xs font-semibold text-slate-300 transition hover:border-violet-300/40 hover:bg-violet-300/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
            >
              Next <ChevronRight size={15} />
            </button>
          </div>
        </footer>
      )}
    </main>
  );
};

export default TransactionDetails;
