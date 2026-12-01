import React, { useEffect, useMemo, useState } from "react";
import api from "../../api/axios";
import { format, isValid } from "date-fns";
import {
  Search,
  History,
  ArrowDownCircle,
  CalendarDays,
  RefreshCw,
  Wallet,
  ReceiptText,
  TrendingUp,
  ShieldCheck,
  Sparkles,
  ChevronRight,
} from "lucide-react";

const DepositHistory = () => {
  const [deposits, setDeposits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");

  // Safely read normal numbers and MongoDB Decimal128 values.
  const getSafeAmount = (value) => {
    if (value == null || value === "") return 0;

    if (typeof value === "object" && value.$numberDecimal != null) {
      const parsed = Number.parseFloat(value.$numberDecimal);
      return Number.isFinite(parsed) ? parsed : 0;
    }

    if (typeof value === "object" && value.amount != null) {
      const parsed = Number.parseFloat(value.amount);
      return Number.isFinite(parsed) ? parsed : 0;
    }

    const parsed = Number.parseFloat(value);
    return Number.isFinite(parsed) ? parsed : 0;
  };

  const getRecordDate = (record) => {
    const rawDate = record?.createdAt || record?.date;
    if (!rawDate) return null;
    const date = new Date(rawDate);
    return isValid(date) ? date : null;
  };

  const formatAmount = (value) =>
    getSafeAmount(value).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const formatRecordDate = (record, includeTime = false) => {
    const date = getRecordDate(record);
    if (!date) return "Date unavailable";
    return format(date, includeTime ? "dd MMM yyyy, hh:mm a" : "dd MMM yyyy");
  };

  const fetchDeposits = async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const userData = localStorage.getItem("user");
      const user = userData ? JSON.parse(userData) : null;
      const userId = user?.userId;

      if (!userId) {
        setDeposits([]);
        return;
      }

      const res = await api.get(
        `/wallet/history/${userId}?t=${new Date().getTime()}`
      );

      const historyData =
        res.data?.history || (Array.isArray(res.data) ? res.data : []);

      const processedDeposits = (Array.isArray(historyData) ? historyData : [])
        .filter((item) => {
          const type = String(item?.type || "").toLowerCase();
          return type === "deposit" || type === "manual_credit";
        })
        .sort((a, b) => {
          const dateA = new Date(a?.createdAt || a?.date || 0).getTime();
          const dateB = new Date(b?.createdAt || b?.date || 0).getTime();
          return dateB - dateA;
        });

      setDeposits(processedDeposits);
    } catch (error) {
      console.error("Failed to fetch deposit history:", error);
      setDeposits([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDeposits();
    // Initial fetch only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredDeposits = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return deposits;

    return deposits.filter((record) => {
      const amount = getSafeAmount(
        record.amount ?? record.grossAmount
      ).toString();
      const date = getRecordDate(record);
      const dateText = date ? format(date, "dd-MM-yyyy") : "";
      const type = String(record.type || "deposit").toLowerCase();

      return (
        amount.includes(query) ||
        dateText.includes(query) ||
        type.includes(query)
      );
    });
  }, [deposits, search]);

  const totalAmount = useMemo(
    () =>
      deposits.reduce(
        (sum, record) =>
          sum + getSafeAmount(record.amount ?? record.grossAmount),
        0
      ),
    [deposits]
  );

  const latestDeposit = deposits.length > 0 ? deposits[0] : null;

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-[#080a16] px-3 pb-10 pt-5 font-sans text-white sm:px-5 sm:pt-7 lg:px-8">
      {/* Nexa Global ambient background */}
      <div className="pointer-events-none absolute -left-36 top-12 h-80 w-80 rounded-full bg-violet-600/[0.12] blur-[115px]" />
      <div className="pointer-events-none absolute -right-32 top-[28rem] h-96 w-96 rounded-full bg-cyan-500/[0.08] blur-[130px]" />
      <div className="pointer-events-none absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-indigo-500/[0.07] blur-[110px]" />

      <div className="pointer-events-none absolute inset-0 opacity-[0.12] [background-image:linear-gradient(rgba(167,139,250,0.07)_1px,transparent_1px),linear-gradient(90deg,rgba(167,139,250,0.07)_1px,transparent_1px)] [background-size:48px_48px] [mask-image:linear-gradient(to_bottom,black,transparent_88%)]" />

      <div className="relative mx-auto max-w-7xl">
      

   
        {/* HISTORY PANEL */}
        <section className="overflow-hidden rounded-[24px] border border-white/[0.09] bg-[#101425]/95 shadow-[0_22px_65px_rgba(0,0,0,0.28)] sm:rounded-[28px]">
          <div className="flex flex-col gap-4 border-b border-white/[0.07] p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between lg:px-6">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet-300/15 bg-violet-300/[0.07] text-violet-200">
                <ArrowDownCircle size={18} />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-white sm:text-base">Deposit Transactions</h2>
                <p className="mt-1 text-[10px] leading-relaxed text-slate-500 sm:text-xs">
                  Search your deposit amount, date or transaction type.
                </p>
              </div>
            </div>

            <label className="relative block w-full lg:max-w-[340px]">
              <span className="sr-only">Search deposits</span>
              <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search amount, date or type..."
                className="w-full rounded-xl border border-white/[0.10] bg-[#090d19] py-3 pl-10 pr-4 text-xs font-medium text-white outline-none transition placeholder:text-slate-600 focus:border-violet-300/50 focus:ring-2 focus:ring-violet-300/10 sm:text-sm"
              />
            </label>
          </div>

          {/* DESKTOP TABLE */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[650px] border-collapse text-left">
              <thead>
                <tr className="bg-white/[0.025] text-[9px] font-extrabold uppercase tracking-[0.18em] text-slate-500">
                  <th className="px-5 py-4 text-center">No.</th>
                  <th className="px-5 py-4">Deposit Date</th>
                  <th className="px-5 py-4">Transaction Type</th>
                  <th className="px-5 py-4 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.055] text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-16 text-center text-xs text-violet-100/70">
                      <span className="mx-auto mb-3 block h-6 w-6 animate-spin rounded-full border-2 border-violet-300/20 border-t-cyan-200" />
                      Loading deposit records...
                    </td>
                  </tr>
                ) : filteredDeposits.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-16 text-center">
                      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/[0.08] bg-white/[0.03] text-slate-500">
                        <History size={21} />
                      </div>
                      <p className="text-sm font-bold text-slate-300">No Deposit Records Found</p>
                      <p className="mt-1 text-xs text-slate-500">Try another search term or refresh your history.</p>
                    </td>
                  </tr>
                ) : (
                  filteredDeposits.map((record, index) => {
                    const amount = getSafeAmount(record.amount ?? record.grossAmount);
                    return (
                      <tr
                        key={record._id || record.id || index}
                        className="transition hover:bg-violet-300/[0.025]"
                      >
                        <td className="px-5 py-4 text-center text-xs font-semibold tabular-nums text-slate-600">
                          {String(index + 1).padStart(2, "0")}
                        </td>
                        <td className="px-5 py-4">
                          <span className="inline-flex items-center gap-2 text-xs font-medium text-slate-300">
                            <CalendarDays size={14} className="text-violet-300/70" />
                            {formatRecordDate(record, true)}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-300/15 bg-cyan-300/[0.06] px-3 py-1.5 text-[9px] font-extrabold uppercase tracking-[0.13em] text-cyan-200">
                            <ArrowDownCircle size={12} />
                            Deposit
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <span className="text-sm font-extrabold tabular-nums text-emerald-300">
                            + ${formatAmount(amount)}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* MOBILE TRANSACTION CARDS */}
          <div className="space-y-2.5 p-3 md:hidden">
            {loading ? (
              <div className="py-12 text-center text-xs text-violet-100/70">
                <span className="mx-auto mb-3 block h-6 w-6 animate-spin rounded-full border-2 border-violet-300/20 border-t-cyan-200" />
                Loading deposit records...
              </div>
            ) : filteredDeposits.length === 0 ? (
              <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] px-4 py-12 text-center">
                <History size={22} className="mx-auto mb-3 text-slate-500" />
                <p className="text-xs font-bold text-slate-300">No Deposit Records Found</p>
                <p className="mt-1 text-[10px] text-slate-500">Try another search or refresh history.</p>
              </div>
            ) : (
              filteredDeposits.map((record, index) => {
                const amount = getSafeAmount(record.amount ?? record.grossAmount);
                return (
                  <article
                    key={record._id || record.id || index}
                    className="rounded-2xl border border-white/[0.08] bg-gradient-to-br from-[#171b30] to-[#111525] p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.025)]"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-cyan-300/15 bg-cyan-300/[0.07] text-cyan-200">
                          <ArrowDownCircle size={17} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-white">Deposit Received</p>
                          <p className="mt-1 text-[9px] text-slate-500">Record #{index + 1}</p>
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-[8px] font-bold uppercase tracking-[0.14em] text-slate-500">Amount</p>
                        <p className="mt-1 text-base font-black tabular-nums text-emerald-300">+ ${formatAmount(amount)}</p>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-medium text-slate-400">
                        <CalendarDays size={13} className="text-violet-300/70" />
                        {formatRecordDate(record, true)}
                      </span>
                      <span className="rounded-full border border-emerald-300/15 bg-emerald-300/[0.06] px-2 py-1 text-[8px] font-extrabold uppercase tracking-[0.12em] text-emerald-200">
                        Recorded
                      </span>
                    </div>
                  </article>
                );
              })
            )}
          </div>

          {/* PANEL FOOTER */}
          <div className="flex flex-col gap-2 border-t border-white/[0.07] bg-black/10 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p className="text-[10px] text-slate-500 sm:text-xs">
              Showing <span className="font-bold text-slate-200">{filteredDeposits.length}</span> of <span className="font-bold text-slate-200">{deposits.length}</span> deposit records
            </p>
            <p className="inline-flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.13em] text-slate-600">
              <ShieldCheck size={12} className="text-cyan-300/60" />
              Wallet activity history
              <ChevronRight size={12} />
            </p>
          </div>
        </section>

        <div className="mt-5 flex items-center justify-center gap-2 text-[8px] font-bold uppercase tracking-[0.22em] text-slate-700">
          <Sparkles size={11} className="text-violet-400/50" />
          Nexa Global · Deposit Records
        </div>
      </div>
    </main>
  );
};

export default DepositHistory;
