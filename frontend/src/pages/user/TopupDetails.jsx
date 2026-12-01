

import React, { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { useAuth } from "../../context/AuthContext";
import api from "../../api/axios";
import {
  Search, ChevronLeft, ChevronRight, RefreshCcw, UserRound,
  CalendarDays, Package, Wallet, AlertCircle, ArrowRightLeft, X
} from "lucide-react";

const TopupDetails = () => {
  const { user } = useAuth();
  const [topups, setTopups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Convert MongoDB Decimal128 and regular numeric values safely.
  const getSafeAmount = (value) => {
    if (!value) return 0;
    if (value.$numberDecimal) return parseFloat(value.$numberDecimal) || 0;
    return parseFloat(value) || 0;
  };

  useEffect(() => {
    let isMounted = true;

    const fetchTopups = async () => {
      if (!user?.userId) {
        setLoading(false);
        setError("User not found. Please log in.");
        return;
      }

      try {
        setLoading(true);
        setError("");
        const res = await api.get(
          `/wallet/topup-history/${user.userId}?t=${new Date().getTime()}`
        );

        if (!isMounted) return;

        // API returns transactions + Normal Package + Auto Compound V2.
        // Do not filter by type/source: package model records may not contain them.
        if (Array.isArray(res.data)) {
          const validRecords = res.data.filter((record) => {
            const desc = String(record.description || "").toUpperCase();
            return !desc.includes("PROMOTION");
          });

          // PackageActivation / AutoCompoundV2 are the canonical records.
          // Transaction rows that mirror the same activation are excluded below.
          const packageRecords = validRecords.filter((record) =>
            ["package_activation", "auto_compound_v2"].includes(record.historyType)
          );
          const transactionRecords = validRecords.filter((record) =>
            record.historyType !== "package_activation" &&
            record.historyType !== "auto_compound_v2"
          );

          const normaliseId = (value) => String(value || "").trim().toUpperCase();
          const amountOf = (record) =>
            Math.abs(getSafeAmount(record.amount ?? record.grossAmount ?? record.packageAmount));
          const recordTime = (record) => {
            const value = record.startDate || record.createdAt || record.date;
            const time = value ? new Date(value).getTime() : NaN;
            return Number.isFinite(time) ? time : null;
          };

          const isMirroredActivation = (transaction) => {
            const txSender = normaliseId(
              transaction.fromUserId || transaction.purchasedBy || transaction.userId
            );
            const txReceiver = normaliseId(
              transaction.toUserId || transaction.memberId || transaction.userId
            );
            const txAmount = amountOf(transaction);
            const txTime = recordTime(transaction);

            return packageRecords.some((pkg) => {
              const { senderId, receiverId } = getTransactionView(pkg);
              const sameParties =
                txSender === normaliseId(senderId) &&
                txReceiver === normaliseId(receiverId);
              const sameAmount = Math.abs(amountOf(pkg) - txAmount) < 0.000001;
              const pkgTime = recordTime(pkg);
              const closeInTime =
                txTime == null || pkgTime == null ||
                Math.abs(txTime - pkgTime) <= 10 * 60 * 1000;
              return sameParties && sameAmount && closeInTime;
            });
          };

          const nonDuplicateTransactions = transactionRecords.filter(
            (record) => !isMirroredActivation(record)
          );

          const uniqueTopups = Array.from(
            new Map(
              [...packageRecords, ...nonDuplicateTransactions].map((record, index) => [
                `${record.historyType || "transaction"}-${record._id || index}`,
                record,
              ])
            ).values()
          );

          uniqueTopups.sort((a, b) => {
            const dateA = new Date(a.createdAt || a.startDate || a.date || 0).getTime();
            const dateB = new Date(b.createdAt || b.startDate || b.date || 0).getTime();
            return dateB - dateA;
          });

          setTopups(uniqueTopups);
        } else {
          console.error("Unexpected topup-history response:", res.data);
          setTopups([]);
          setError("Invalid package history response from server.");
        }
      } catch (err) {
        console.error("Topup fetch error:", err);
        if (isMounted) {
          setError(err.response?.data?.message || "Failed to load top-ups.");
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchTopups();
    return () => {
      isMounted = false;
    };
  }, [user?.userId]);

  const currentUserId = String(user?.userId || "");

  // Hide the internal V2 suffix everywhere it is displayed in this page.
  const cleanDisplayText = (value, fallback = "") =>
    String(value || fallback)
      .replace(/\\bV2\\b/gi, "")
      .replace(/\\s{2,}/g, " ")
      .trim();

  const getPackageDisplayName = (transaction) =>
    cleanDisplayText(
      transaction.packageType ||
      transaction.plan ||
      (transaction.historyType === "auto_compound_v2"
        ? "Auto Compound"
        : transaction.historyType === "package_activation"
          ? "Normal Package"
          : "Package Transaction")
    );


  const getTransactionView = (transaction) => {
    const isPackageRecord =
      transaction.historyType === "package_activation" ||
      transaction.historyType === "auto_compound_v2";

    const senderId = String(
      transaction.purchasedBy ||
      transaction.activatedBy ||
      transaction.fromUserId ||
      (!isPackageRecord ? transaction.userId : "")
    ).trim();

    const receiverId = String(
      transaction.memberId ||
      transaction.toUserId ||
      transaction.userId ||
      ""
    ).trim();

    return {
      senderId: senderId || "N/A",
      receiverId: receiverId || "N/A"
    };
  };

  const filteredTopups = useMemo(() => {
    const searchLower = searchQuery.trim().toLowerCase();

    return topups.filter((transaction) => {
      const { senderId, receiverId } = getTransactionView(transaction);
      const descStr = (transaction.description || "").toLowerCase();
      const packageTypeStr = String(
        transaction.packageType || transaction.plan || transaction.historyType || ""
      ).toLowerCase();
      const amountStr = getSafeAmount(
        transaction.amount || transaction.grossAmount
      ).toString().toLowerCase();

      return (
        senderId.toLowerCase().includes(searchLower) ||
        receiverId.toLowerCase().includes(searchLower) ||
        descStr.includes(searchLower) ||
        packageTypeStr.includes(searchLower) ||
        amountStr.includes(searchLower)
      );
    });
  }, [topups, searchQuery, currentUserId]);

  const totalPages = Math.max(1, Math.ceil(filteredTopups.length / rowsPerPage));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const indexOfFirstRow = (safeCurrentPage - 1) * rowsPerPage;
  const indexOfLastRow = safeCurrentPage * rowsPerPage;
  const currentRows = filteredTopups.slice(indexOfFirstRow, indexOfLastRow);

  const totalAmount = topups.reduce(
    (sum, transaction) =>
      sum + Math.abs(
        getSafeAmount(transaction.amount || transaction.grossAmount)
      ),
    0
  );

  const handleSearch = (event) => {
    setSearchQuery(event.target.value);
    setCurrentPage(1);
  };

  const handleRowsPerPageChange = (event) => {
    setRowsPerPage(Number(event.target.value));
    setCurrentPage(1);
  };

  const formatRecordDate = (date, pattern) => {
    if (!date) return "N/A";
    const parsed = new Date(date);
    return Number.isNaN(parsed.getTime()) ? "N/A" : format(parsed, pattern);
  };

  const renderMember = (memberId) => {
    const safeMemberId = String(memberId || "");
    if (safeMemberId === currentUserId) {
      return (
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#e5c984]">
          #{safeMemberId}
          <span className="rounded bg-[#c9a45c]/15 px-1.5 py-0.5 text-[8px] font-bold tracking-wider text-[#d9bb78]">
            YOU
          </span>
        </span>
      );
    }

    return (
      <span className="break-all text-[#d7d0c3]">
        {safeMemberId.includes("Team") ? safeMemberId : `#${safeMemberId || "N/A"}`}
      </span>
    );
  };



  return (
    <main className="relative min-h-screen overflow-hidden bg-[#080b14] px-3 pb-10 pt-5 font-sans text-slate-100 sm:px-5 sm:pt-7 lg:px-8">
      <div className="pointer-events-none absolute -left-28 top-24 h-80 w-80 rounded-full bg-violet-600/[0.12] blur-[120px]" />
      <div className="pointer-events-none absolute -right-24 top-1/3 h-96 w-96 rounded-full bg-cyan-500/[0.09] blur-[130px]" />

      <div className="relative mx-auto max-w-[1500px]">
        {/* Compact summary - no hero section */}
        <section className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <article className="relative overflow-hidden rounded-2xl border border-violet-400/20 bg-gradient-to-br from-violet-500/[0.14] via-[#15172a] to-[#101522] p-4 shadow-[0_16px_45px_rgba(0,0,0,0.22)] sm:p-5">
            <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-violet-400/[0.12] blur-2xl" />
            <div className="relative flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-violet-200/65">Total activations</p>
                <p className="mt-2 text-3xl font-semibold tabular-nums text-white">{topups.length.toLocaleString("en-IN")}</p>
                <p className="mt-1 text-[11px] text-slate-400">All recorded package entries</p>
              </div>
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-violet-300/20 bg-violet-400/10 text-violet-200">
                <Package size={22} />
              </span>
            </div>
          </article>

          <article className="relative overflow-hidden rounded-2xl border border-cyan-400/20 bg-gradient-to-br from-cyan-500/[0.12] via-[#12202a] to-[#101522] p-4 shadow-[0_16px_45px_rgba(0,0,0,0.22)] sm:p-5">
            <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-cyan-400/[0.12] blur-2xl" />
            <div className="relative flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-200/65">My all package total</p>
                <p className="mt-2 break-all text-2xl font-semibold tabular-nums text-white sm:text-3xl">
                  ${totalAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
                <p className="mt-1 text-[11px] text-slate-400">Sum of recorded top-up amounts</p>
              </div>
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-cyan-300/20 bg-cyan-400/10 text-cyan-200">
                <Wallet size={22} />
              </span>
            </div>
          </article>
        </section>

        {/* Package activation history */}
        <section className="overflow-hidden rounded-2xl border border-white/[0.09] bg-[#0e1420]/95 shadow-[0_22px_65px_rgba(0,0,0,0.3)] backdrop-blur-xl">
          <div className="flex flex-col gap-4 border-b border-white/[0.07] p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-violet-300/20 bg-violet-400/10 text-violet-200">
                <ArrowRightLeft size={18} />
              </span>
              <div>
                <h1 className="text-base font-semibold text-white sm:text-lg">Package activation history</h1>
                <p className="mt-0.5 text-[11px] text-slate-400">Review package entries, sender and receiver details</p>
              </div>
            </div>

            <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center lg:w-auto">
              <label className="flex items-center gap-2 text-xs text-slate-400">
                <span>Show</span>
                <select
                  value={rowsPerPage}
                  onChange={handleRowsPerPageChange}
                  className="rounded-lg border border-white/10 bg-[#0a101a] px-3 py-2.5 text-sm text-slate-100 outline-none transition focus:border-cyan-400/50"
                >
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                </select>
                <span>entries</span>
              </label>

              <label className="relative block w-full sm:w-72">
                <span className="sr-only">Search package history</span>
                <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-cyan-200/55" />
                <input
                  type="search"
                  placeholder="Search ID, details, amount..."
                  value={searchQuery}
                  onChange={handleSearch}
                  className="w-full rounded-lg border border-white/10 bg-[#0a101a] py-2.5 pl-9 pr-9 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400/50"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setCurrentPage(1);
                    }}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 transition hover:text-cyan-200"
                  >
                    <X size={14} />
                  </button>
                )}
              </label>
            </div>
          </div>

          {/* Desktop table */}
          <div className="hidden overflow-x-auto xl:block">
            <table className="w-full min-w-[1050px] border-collapse text-left">
              <thead className="bg-[#131d2c] text-[10px] uppercase tracking-[0.16em] text-cyan-100/70">
                <tr>
                  <th className="px-4 py-4 text-center font-bold">Sr.</th>
                  <th className="px-4 py-4 font-bold">Date &amp; Time</th>
                  <th className="px-4 py-4 font-bold">Package</th>
                  <th className="px-4 py-4 font-bold">Sender</th>
                  <th className="px-4 py-4 font-bold">Receiver</th>
                  <th className="px-4 py-4 text-right font-bold">Amount</th>
                  <th className="px-4 py-4 font-bold">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.055] text-xs text-slate-300">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-16 text-center text-cyan-200/75">
                      <RefreshCcw size={22} className="mx-auto mb-3 animate-spin" />
                      Loading package history...
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-16 text-center text-rose-300">
                      <AlertCircle size={22} className="mx-auto mb-3" />
                      {error}
                    </td>
                  </tr>
                ) : currentRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-16 text-center text-slate-500">
                      <Package size={24} className="mx-auto mb-3 opacity-50" />
                      No package records found.
                    </td>
                  </tr>
                ) : currentRows.map((transaction, index) => {
                  const { senderId, receiverId } = getTransactionView(transaction);
                  const recordDate = transaction.startDate || transaction.createdAt || transaction.date;
                  const finalAmount = Math.abs(getSafeAmount(transaction.amount || transaction.grossAmount));

                  return (
                    <tr key={`${transaction._id}-${transaction.createdAt}-${index}`} className="transition hover:bg-violet-400/[0.045]">
                      <td className="px-4 py-4 text-center text-slate-500">{indexOfFirstRow + index + 1}</td>
                      <td className="px-4 py-4">
                        <div className="flex flex-col gap-1">
                          <span className="font-medium text-slate-200">{formatRecordDate(recordDate, "dd MMM yyyy")}</span>
                          <span className="text-[10px] text-slate-500">{formatRecordDate(recordDate, "hh:mm a")}</span>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span className="inline-flex rounded-full border border-violet-300/20 bg-violet-400/[0.08] px-2.5 py-1 text-[10px] font-semibold text-violet-200">
                          {getPackageDisplayName(transaction)}
                        </span>
                      </td>
                      <td className="px-4 py-4 font-medium">{renderMember(senderId)}</td>
                      <td className="px-4 py-4 font-medium">{renderMember(receiverId)}</td>
                      <td className="px-4 py-4 text-right font-semibold tabular-nums text-cyan-200">${finalAmount.toFixed(2)}</td>
                      <td className="max-w-[240px] px-4 py-4 text-slate-400" title={cleanDisplayText(transaction.description, "Top-up package")}>
                        <span className="line-clamp-2">{cleanDisplayText(transaction.description, "Top-up package")}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Tablet and mobile transaction cards */}
          <div className="grid gap-3 p-3 xl:hidden">
            {loading ? (
              <div className="py-14 text-center text-sm text-cyan-200/75">
                <RefreshCcw size={22} className="mx-auto mb-3 animate-spin" />
                Loading package history...
              </div>
            ) : error ? (
              <div className="py-12 text-center text-sm text-rose-300">
                <AlertCircle size={22} className="mx-auto mb-3" />
                {error}
              </div>
            ) : currentRows.length === 0 ? (
              <div className="py-14 text-center text-sm text-slate-500">
                <Package size={24} className="mx-auto mb-3 opacity-50" />
                No package records found.
              </div>
            ) : currentRows.map((transaction, index) => {
              const { senderId, receiverId } = getTransactionView(transaction);
              const recordDate = transaction.startDate || transaction.createdAt || transaction.date;
              const finalAmount = Math.abs(getSafeAmount(transaction.amount || transaction.grossAmount));

              return (
                <article key={`${transaction._id}-${transaction.createdAt}-${index}`} className="rounded-xl border border-white/[0.09] bg-[#121c2a] p-4 transition hover:border-violet-300/25">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-2 text-[10px] text-slate-400">
                      <CalendarDays size={13} className="text-cyan-200/70" />
                      <span>{formatRecordDate(recordDate, "dd MMM yyyy")}</span>
                      <span className="text-slate-600">·</span>
                      <span>{formatRecordDate(recordDate, "hh:mm a")}</span>
                    </div>
                    <span className="text-[10px] text-slate-500">#{indexOfFirstRow + index + 1}</span>
                  </div>

                  <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <span className="inline-flex w-fit rounded-full border border-violet-300/20 bg-violet-400/[0.08] px-2.5 py-1 text-[10px] font-semibold text-violet-200">
                      {getPackageDisplayName(transaction)}
                    </span>
                    <p className="text-xl font-semibold tabular-nums text-cyan-200">${finalAmount.toFixed(2)}</p>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/[0.07] pt-3">
                    <div className="min-w-0">
                      <p className="mb-1 text-[9px] font-bold uppercase tracking-[0.16em] text-slate-500">Sender</p>
                      <div className="flex items-center gap-1.5 text-xs">
                        <UserRound size={12} className="shrink-0 text-violet-200/70" />
                        <span className="min-w-0 break-all">{renderMember(senderId)}</span>
                      </div>
                    </div>
                    <div className="min-w-0">
                      <p className="mb-1 text-[9px] font-bold uppercase tracking-[0.16em] text-slate-500">Receiver</p>
                      <div className="flex items-center gap-1.5 text-xs">
                        <UserRound size={12} className="shrink-0 text-cyan-200/70" />
                        <span className="min-w-0 break-all">{renderMember(receiverId)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 border-t border-white/[0.07] pt-3">
                    <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-slate-500">Details</p>
                    <p className="mt-1 break-words text-xs leading-5 text-slate-400">
                      {cleanDisplayText(transaction.description, "Top-up package")}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Pagination */}
          {!loading && !error && filteredTopups.length > 0 && (
            <div className="flex flex-col gap-4 border-t border-white/[0.07] px-4 py-4 sm:px-6 md:flex-row md:items-center md:justify-between">
              <p className="text-xs text-slate-500">
                Showing <span className="font-semibold text-slate-200">{indexOfFirstRow + 1}</span>
                {" "}to <span className="font-semibold text-slate-200">{Math.min(indexOfLastRow, filteredTopups.length)}</span>
                {" "}of <span className="font-semibold text-slate-200">{filteredTopups.length}</span> entries
              </p>
              <div className="flex items-center justify-between gap-2 sm:justify-end">
                <button
                  type="button"
                  onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                  disabled={safeCurrentPage === 1}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-violet-300/35 hover:bg-violet-400/[0.06] hover:text-violet-100 disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ChevronLeft size={14} /> Previous
                </button>
                <span className="min-w-20 rounded-lg border border-cyan-300/20 bg-cyan-400/[0.07] px-4 py-2 text-center text-xs font-semibold text-cyan-100">
                  {safeCurrentPage} / {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                  disabled={safeCurrentPage >= totalPages}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-violet-300/35 hover:bg-violet-400/[0.06] hover:text-violet-100 disabled:cursor-not-allowed disabled:opacity-35"
                >
                  Next <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
};

export default TopupDetails;
