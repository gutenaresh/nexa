import React, { useEffect, useMemo, useState } from "react";
import api from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  Wallet,
  Coins,
  Search,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Filter,
  ReceiptText,
  TrendingDown,
  TrendingUp,
  X,
} from "lucide-react";

const CREDIT_TYPES = [
  "deposit",
  "credit_to_wallet",
  "credit",
  "topup",
  "manual_credit",
  "fast_track",
  "fund_transfer_received",
];

const DEBIT_TYPES = [
  "withdrawal",
  "debit_topup",
  "manual_debit",
  "package_activation",
  "fund_transfer_sent",
];

const amountValue = (value) => {
  if (value && typeof value === "object") {
    return Number(value.$numberDecimal ?? value.amount ?? 0);
  }
  return Number(value ?? 0);
};

const formatMoney = (value) =>
  `$${amountValue(value).toLocaleString("en-US", {
    minimumFractionDigits: 4,
    maximumFractionDigits: 4,
  })}`;

const formatDate = (value) => {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return date.toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatTime = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const titleCaseType = (type) => {
  if (!type) return "Transaction";
  if (type === "manual_credit") return "Deposit";
  return type
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
};

const statusStyle = (status) => {
  const value = String(status || "success").toLowerCase();
  if (["success", "completed", "approved"].includes(value)) {
    return "border-emerald-400/25 bg-emerald-400/10 text-emerald-300";
  }
  if (["pending", "processing"].includes(value)) {
    return "border-amber-300/25 bg-amber-300/10 text-amber-200";
  }
  return "border-rose-400/25 bg-rose-400/10 text-rose-300";
};

const SummaryCard = ({ icon: Icon, label, value, tone, helper }) => {
  const tones = {
    violet: "border-violet-400/20 bg-violet-400/[0.07] text-violet-300",
    emerald: "border-emerald-400/20 bg-emerald-400/[0.07] text-emerald-300",
    rose: "border-rose-400/20 bg-rose-400/[0.07] text-rose-300",
    cyan: "border-cyan-400/20 bg-cyan-400/[0.07] text-cyan-300",
  };

  return (
    <div className="min-w-0 rounded-2xl border border-white/[0.08] bg-[#141827]/90 p-3 shadow-[0_12px_30px_rgba(0,0,0,.16)] sm:p-4">
      <div className="flex items-center gap-2.5">
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${tones[tone] || tones.violet}`}>
          <Icon size={17} />
        </span>
        <p className="min-w-0 truncate text-[9px] font-extrabold uppercase tracking-[0.13em] text-slate-400 sm:text-[10px]">
          {label}
        </p>
      </div>
      <p className={`mt-3 truncate text-[17px] font-black tracking-tight sm:text-xl ${tones[tone]?.split(" ").at(-1) || "text-white"}`}>
        {value}
      </p>
      <p className="mt-1 truncate text-[9px] text-slate-500 sm:text-[10px]">{helper}</p>
    </div>
  );
};

const WalletHistoryPage = () => {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [balances, setBalances] = useState({
    walletBalance: 0,
    usdtBep20Balance: 0,
  });
  const [search, setSearch] = useState("");
  const [direction, setDirection] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [entriesPerPage, setEntriesPerPage] = useState(10);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const fetchWalletHistory = async () => {
      if (!user?.userId) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const res = await api.get(
          `/wallet/history/${user.userId}?t=${new Date().getTime()}`
        );
        if (!mounted) return;
        setTransactions(Array.isArray(res.data.history) ? res.data.history : []);
        setBalances(
          res.data.balances || {
            walletBalance: 0,
            usdtBep20Balance: 0,
          }
        );
      } catch (err) {
        console.error("Error fetching wallet history:", err);
        if (mounted) setTransactions([]);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchWalletHistory();
    return () => {
      mounted = false;
    };
  }, [user?.userId]);

  const classified = useMemo(
    () =>
      transactions.map((tx) => {
        const type = String(tx.type || "").toLowerCase();
        const isCredit = CREDIT_TYPES.includes(type);
        const isDebit = DEBIT_TYPES.includes(type);
        return {
          ...tx,
          _direction: isCredit ? "credit" : isDebit ? "debit" : "other",
          _amount: amountValue(tx.amount),
        };
      }),
    [transactions]
  );

  const totals = useMemo(
    () =>
      classified.reduce(
        (result, tx) => {
          if (tx._direction === "credit") result.credit += tx._amount;
          if (tx._direction === "debit") result.debit += tx._amount;
          return result;
        },
        { credit: 0, debit: 0 }
      ),
    [classified]
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return classified.filter((tx) => {
      const matchesDirection = direction === "all" || tx._direction === direction;
      const matchesSearch =
        !term ||
        String(tx.type || "").toLowerCase().includes(term) ||
        String(tx.description || "").toLowerCase().includes(term) ||
        String(tx.amount ?? "").toLowerCase().includes(term) ||
        String(tx.status || "").toLowerCase().includes(term);
      return matchesDirection && matchesSearch;
    });
  }, [classified, search, direction]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, direction, entriesPerPage]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / entriesPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * entriesPerPage;
  const visibleItems = filtered.slice(startIndex, startIndex + entriesPerPage);

  const directionOptions = [
    { value: "all", label: "All activity" },
    { value: "credit", label: "Credits" },
    { value: "debit", label: "Debits" },
  ];

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-[#080b14] px-3 pb-10 pt-20 font-sans text-white sm:px-5 sm:pt-24 lg:px-8">
      <div className="pointer-events-none absolute -right-32 -top-28 h-[340px] w-[340px] rounded-full bg-violet-600/[0.10] blur-[110px]" />
      <div className="pointer-events-none absolute -left-36 top-[520px] h-[340px] w-[340px] rounded-full bg-cyan-500/[0.07] blur-[110px]" />

      <div className="relative mx-auto max-w-[1440px]">
        {/* PAGE HERO */}
        <header className="relative mb-5 overflow-hidden rounded-[24px] border border-violet-300/15 bg-gradient-to-br from-[#1e1b38] via-[#151a2c] to-[#101522] p-4 shadow-[0_20px_55px_rgba(0,0,0,.25)] sm:mb-6 sm:rounded-[28px] sm:p-6 lg:p-7">
          <div className="pointer-events-none absolute -right-12 -top-16 h-52 w-52 rounded-full border border-violet-200/[0.08]" />
          <div className="pointer-events-none absolute -right-3 -top-8 h-36 w-36 rounded-full bg-violet-500/[0.12] blur-3xl" />
          <div className="relative grid gap-5 lg:grid-cols-[1fr_auto] lg:items-end">
            <div className="min-w-0">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-violet-300/20 bg-violet-300/[0.08] px-3 py-1.5 text-[9px] font-extrabold uppercase tracking-[0.2em] text-violet-200 sm:text-[10px]">
                <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_10px_rgba(103,232,249,.8)]" />
                Nexa Global · Wallet Center
              </div>
              <h1 className="text-[26px] font-black leading-tight tracking-tight text-white sm:text-4xl lg:text-[42px]">
                Wallet <span className="bg-gradient-to-r from-violet-300 via-fuchsia-200 to-cyan-300 bg-clip-text text-transparent">Activity</span>
              </h1>
             
              <div className="mt-4 flex flex-wrap items-center gap-2 text-[9px] font-semibold text-slate-500 sm:mt-5 sm:text-[10px]">
                <span className="rounded-lg border border-white/[0.08] bg-black/20 px-2.5 py-1.5">MEMBER ID: {user?.userId || "—"}</span>
                <span className="rounded-lg border border-white/[0.08] bg-black/20 px-2.5 py-1.5">TIMEZONE: IST · UTC+5:30</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 lg:min-w-[350px] lg:grid-cols-1">
              <div className="rounded-2xl border border-violet-300/20 bg-[#0b1020]/65 p-3 sm:p-4">
                <div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.14em] text-slate-400 sm:text-[10px]">
                  <Wallet size={14} className="text-violet-300" /> Fund wallet
                </div>
                <p className="mt-2 break-all text-[17px] font-black tracking-tight text-white sm:text-2xl">{formatMoney(balances.walletBalance)}</p>
                <p className="mt-1 text-[9px] text-slate-500">Current available balance</p>
              </div>
           
            </div>
          </div>
        </header>

        {/* SUMMARY */}
        <section className="mb-5 grid grid-cols-2 gap-2.5 sm:mb-7 sm:grid-cols-3 sm:gap-3.5">
          <SummaryCard icon={TrendingUp} label="Total credits" value={formatMoney(totals.credit)} tone="emerald" helper="Incoming wallet movements" />
          <SummaryCard icon={TrendingDown} label="Total debits" value={formatMoney(totals.debit)} tone="rose" helper="Outgoing wallet movements" />
          <div className="col-span-2 sm:col-span-1">
            <SummaryCard icon={ReceiptText} label="Transactions" value={transactions.length.toLocaleString("en-US")} tone="violet" helper="Total recorded entries" />
          </div>
        </section>

        {/* ACTIVITY CONTROLS */}
        <section className="mb-4 rounded-2xl border border-white/[0.08] bg-[#121827]/90 p-3 sm:mb-5 sm:p-4">
          <div className="mb-3 flex items-center gap-2">
            <Filter size={15} className="text-violet-300" />
            <div>
              <h2 className="text-xs font-extrabold text-white sm:text-sm">Transaction history</h2>
              <p className="mt-0.5 text-[9px] text-slate-500 sm:text-[10px]">Search and filter your wallet activity</p>
            </div>
          </div>

          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/[0.08] bg-[#090e19] p-1 sm:inline-flex sm:w-auto">
              {directionOptions.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setDirection(value)}
                  className={`rounded-lg px-2.5 py-2 text-[10px] font-bold transition sm:px-4 sm:text-xs ${
                    direction === value
                      ? "bg-gradient-to-r from-violet-500 to-indigo-500 text-white shadow-[0_5px_16px_rgba(124,92,240,.25)]"
                      : "text-slate-400 hover:bg-white/[0.05] hover:text-white"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <label className="relative block w-full lg:max-w-[390px]">
              <span className="sr-only">Search transactions</span>
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search type, details, amount or status..."
                className="w-full rounded-xl border border-white/[0.09] bg-[#090e19] py-3 pl-9 pr-10 text-xs text-white outline-none transition placeholder:text-slate-600 focus:border-violet-300/50 focus:ring-2 focus:ring-violet-400/10 sm:text-sm"
              />
              {search && (
                <button type="button" onClick={() => setSearch("")} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white">
                  <X size={15} />
                </button>
              )}
            </label>
          </div>
        </section>

        {/* TRANSACTION LIST */}
        <section className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111827]/90 shadow-[0_18px_45px_rgba(0,0,0,.18)] sm:rounded-[22px]">
          <div className="flex items-center justify-between border-b border-white/[0.07] px-3 py-3 sm:px-5 sm:py-4">
            <div>
              <h3 className="text-[11px] font-extrabold uppercase tracking-[0.13em] text-slate-200 sm:text-xs">Activity ledger</h3>
              <p className="mt-1 text-[9px] text-slate-500 sm:text-[10px]">{filtered.length.toLocaleString("en-US")} matching entries</p>
            </div>
            <span className="rounded-lg border border-violet-300/15 bg-violet-300/[0.07] px-2.5 py-1.5 text-[9px] font-bold text-violet-200">{direction === "all" ? "ALL ACTIVITY" : direction.toUpperCase()}</span>
          </div>

          {loading ? (
            <div className="flex min-h-[220px] items-center justify-center gap-3 text-xs font-semibold text-violet-200 sm:text-sm">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-violet-300/25 border-t-violet-300" />
              Loading wallet activity...
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="flex min-h-[230px] flex-col items-center justify-center px-5 py-12 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-violet-300/15 bg-violet-300/[0.06] text-violet-300">
                <ReceiptText size={24} />
              </span>
              <p className="mt-4 text-sm font-bold text-slate-200">No matching transactions</p>
              <p className="mt-1 max-w-xs text-[10px] leading-relaxed text-slate-500 sm:text-xs">Try another search term or switch the activity filter to see more records.</p>
              {(search || direction !== "all") && (
                <button type="button" onClick={() => { setSearch(""); setDirection("all"); }} className="mt-4 rounded-lg border border-violet-300/20 bg-violet-300/[0.08] px-3 py-2 text-[10px] font-bold text-violet-200 hover:bg-violet-300/[0.14]">Clear filters</button>
              )}
            </div>
          ) : (
            <div>
              {visibleItems.map((tx, index) => {
                const isCredit = tx._direction === "credit";
                const isDebit = tx._direction === "debit";
                const amountTone = isCredit ? "text-emerald-300" : isDebit ? "text-rose-300" : "text-slate-100";
                const sign = isCredit ? "+" : isDebit ? "−" : "";
                const Icon = isCredit ? ArrowDownLeft : isDebit ? ArrowUpRight : ArrowLeftRight;
                const iconTone = isCredit
                  ? "border-emerald-400/20 bg-emerald-400/[0.08] text-emerald-300"
                  : isDebit
                  ? "border-rose-400/20 bg-rose-400/[0.08] text-rose-300"
                  : "border-violet-300/15 bg-violet-300/[0.06] text-violet-200";
                const txDate = tx.createdAt || tx.date;

                return (
                  <article
                    key={tx._id || `${startIndex}-${index}`}
                    className="grid gap-3 border-b border-white/[0.06] px-3 py-3.5 transition last:border-b-0 hover:bg-white/[0.025] sm:px-5 sm:py-4 md:grid-cols-[minmax(0,1.35fr)_minmax(0,2fr)_auto_auto] md:items-center md:gap-5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${iconTone} sm:h-11 sm:w-11`}>
                        <Icon size={19} />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-extrabold text-white sm:text-sm">{titleCaseType(tx.type)}</p>
                        <p className="mt-1 text-[9px] font-medium text-slate-500 sm:text-[10px]">ENTRY #{startIndex + index + 1}</p>
                      </div>
                    </div>

                    <div className="min-w-0 pl-[52px] md:pl-0">
                      <p className="break-words text-[10px] leading-relaxed text-slate-300 sm:text-xs">{tx.description || "No additional description"}</p>
                      <p className="mt-1.5 flex items-center gap-1.5 text-[9px] text-slate-500 md:hidden">
                        <CalendarDays size={11} />
                        {formatDate(txDate)}{formatTime(txDate) ? ` · ${formatTime(txDate)}` : ""} IST
                      </p>
                    </div>

                    <div className="pl-[52px] md:pl-0">
                      <span className={`inline-flex rounded-full border px-2.5 py-1 text-[8px] font-extrabold uppercase tracking-[0.12em] sm:text-[9px] ${statusStyle(tx.status)}`}>
                        {tx.status || "Success"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3 border-t border-white/[0.05] pt-2 pl-[52px] md:block md:border-0 md:pt-0 md:pl-0 md:text-right">
                      <span className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-600 md:hidden">Amount</span>
                      <div>
                        <p className={`text-sm font-black tabular-nums sm:text-base ${amountTone}`}>
                          {sign}{formatMoney(tx.amount)}
                        </p>
                        <p className="mt-1 hidden text-[10px] text-slate-500 md:block">
                          {formatDate(txDate)}{formatTime(txDate) ? ` · ${formatTime(txDate)}` : ""} IST
                        </p>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* PAGINATION */}
        <footer className="mt-4 flex flex-col gap-3 rounded-2xl border border-white/[0.07] bg-[#111827]/75 p-3 text-[10px] text-slate-400 sm:mt-5 sm:flex-row sm:items-center sm:justify-between sm:px-4 sm:py-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold">Rows per page</span>
            <select
              value={entriesPerPage}
              onChange={(event) => setEntriesPerPage(Number(event.target.value))}
              className="rounded-lg border border-white/[0.10] bg-[#090e19] px-2.5 py-2 text-[10px] font-bold text-white outline-none focus:border-violet-300/50"
            >
              {[10, 25, 50, 100].map((count) => (
                <option key={count} value={count}>{count}</option>
              ))}
            </select>
            <span className="text-slate-500">
              Showing {filtered.length ? startIndex + 1 : 0}–{Math.min(startIndex + entriesPerPage, filtered.length)} of {filtered.length}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 sm:justify-end">
            <button
              type="button"
              onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
              disabled={safePage === 1}
              className="inline-flex items-center gap-1 rounded-lg border border-white/[0.10] px-3 py-2 font-bold text-slate-300 transition hover:border-violet-300/40 hover:text-violet-200 disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronLeft size={14} /> Previous
            </button>
            <span className="min-w-[64px] text-center font-bold text-white">{safePage} / {totalPages}</span>
            <button
              type="button"
              onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
              disabled={safePage >= totalPages}
              className="inline-flex items-center gap-1 rounded-lg border border-white/[0.10] px-3 py-2 font-bold text-slate-300 transition hover:border-violet-300/40 hover:text-violet-200 disabled:cursor-not-allowed disabled:opacity-30"
            >
              Next <ChevronRight size={14} />
            </button>
          </div>
        </footer>

        <p className="mt-4 text-center text-[9px] leading-relaxed text-slate-600 sm:text-[10px]">
          Wallet records are displayed as returned by your account history service. Dates and times use Indian Standard Time (IST).
        </p>
      </div>
    </main>
  );
};

export default WalletHistoryPage;
