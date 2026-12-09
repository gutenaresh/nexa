// import React, { useEffect, useMemo, useState } from "react";
// import api from "../../api/axios";
// import { getUserId } from "../../utils/authUtils";
// import {
//   Search,
//   Users,
//   ChevronLeft,
//   ChevronRight,
//   UserCircle,
//   CalendarDays,
//   RefreshCw,
//   ReceiptText,
//   DollarSign,
// } from "lucide-react";

// const LevelIncome = () => {
//   const userId = getUserId();
//   const [transactions, setTransactions] = useState([]);
//   const [search, setSearch] = useState("");
//   const [currentPage, setCurrentPage] = useState(1);
//   const [entriesPerPage, setEntriesPerPage] = useState(10);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState("");

//   const fetchLevelIncome = async () => {
//     if (!userId) {
//       setTransactions([]);
//       setLoading(false);
//       return;
//     }

//     try {
//       setLoading(true);
//       setError("");
//       const res = await api.get(
//         `/transaction/transactions/${userId}?type=level_income&t=${new Date().getTime()}`
//       );

//       const sorted = (Array.isArray(res.data) ? res.data : [])
//         // Exclude self-income, including numeric/string ID representation differences.
//         .filter(
//           (txn) =>
//             txn.fromUserId &&
//             String(txn.fromUserId) !== String(userId)
//         )
//         .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

//       setTransactions(sorted);
//     } catch (err) {
//       console.error("Failed to fetch level income", err);
//       setTransactions([]);
//       setError("Unable to load level income records. Please try again.");
//     } finally {
//       setLoading(false);
//     }
//   };

//   useEffect(() => {
//     fetchLevelIncome();
//     // userId is the account identifier for this page.
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, [userId]);

//   const filtered = useMemo(() => {
//     const value = search.trim().toLowerCase();
//     if (!value) return transactions;

//     return transactions.filter(
//       (txn) =>
//         txn.description?.toLowerCase().includes(value) ||
//         String(txn.fromUserId ?? "").toLowerCase().includes(value)
//     );
//   }, [transactions, search]);

//   useEffect(() => {
//     setCurrentPage(1);
//   }, [search, entriesPerPage]);

//   const totalIncome = useMemo(
//     () =>
//       transactions.reduce((sum, txn) => {
//         const amount = Number(txn.amount);
//         return sum + (Number.isFinite(amount) ? amount : 0);
//       }, 0),
//     [transactions]
//   );

//   const totalPages = Math.max(1, Math.ceil(filtered.length / entriesPerPage));
//   const safePage = Math.min(currentPage, totalPages);
//   const indexOfFirst = (safePage - 1) * entriesPerPage;
//   const indexOfLast = Math.min(indexOfFirst + entriesPerPage, filtered.length);
//   const paginated = filtered.slice(indexOfFirst, indexOfLast);

//   const formatMoney = (value) => {
//     const amount = Number(value);
//     return Number.isFinite(amount)
//       ? amount.toLocaleString("en-US", {
//           minimumFractionDigits: 0,
//           maximumFractionDigits: 2,
//         })
//       : "0";
//   };

//   const formatDate = (value) => {
//     if (!value) return "—";
//     const date = new Date(value);
//     if (Number.isNaN(date.getTime())) return "—";
//     return date.toLocaleDateString("en-GB", {
//       day: "2-digit",
//       month: "short",
//       year: "numeric",
//     });
//   };

//   const getPackageAmount = (txn) => {
//     let packageAmount = Number(txn.package);
//     if (!packageAmount || packageAmount <= 0) {
//       packageAmount = Number(txn.amount) * 400;
//       if (packageAmount === 0) packageAmount = 30;
//     }
//     return packageAmount;
//   };

//   const getCleanDescription = (txn) =>
//     txn.description
//       ? txn.description.replace(/\s*\(Leader\)/gi, "").trim()
//       : "Level income";

//   const startPage = Math.max(1, safePage - 2);
//   const endPage = Math.min(totalPages, startPage + 4);
//   const pageNumbers = [];
//   for (let page = Math.max(1, endPage - 4); page <= endPage; page += 1) {
//     pageNumbers.push(page);
//   }

//   return (
//     <main className="relative min-h-screen w-full overflow-hidden bg-[#080b14] px-3 pb-10 pt-5 font-sans text-white sm:px-5 sm:pt-6 lg:px-8">
//       <div className="pointer-events-none absolute -left-32 top-20 h-80 w-80 rounded-full bg-violet-600/[0.12] blur-[120px]" />
//       <div className="pointer-events-none absolute -right-24 top-1/3 h-96 w-96 rounded-full bg-cyan-400/[0.07] blur-[130px]" />

//       <div className="relative mx-auto max-w-7xl">
//         {/* Compact summary */}
//         <section className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
//           <div className="rounded-2xl border border-violet-300/15 bg-gradient-to-br from-violet-500/[0.10] to-transparent p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.035)] sm:p-5">
//             <div className="flex items-center justify-between gap-3">
//               <div>
//                 <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">Total Level Income</p>
//                 <p className="mt-2 text-2xl font-bold tabular-nums text-violet-200 sm:text-3xl">${formatMoney(totalIncome)}</p>
//                 <p className="mt-1 text-[11px] text-slate-500">All loaded records</p>
//               </div>
//               <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-violet-300/15 bg-violet-300/[0.08] text-violet-200">
//                 <DollarSign size={20} />
//               </div>
//             </div>
//           </div>

//           <div className="rounded-2xl border border-cyan-300/15 bg-gradient-to-br from-cyan-400/[0.08] to-transparent p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.035)] sm:p-5">
//             <div className="flex items-center justify-between gap-3">
//               <div>
//                 <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">Transactions</p>
//                 <p className="mt-2 text-2xl font-bold tabular-nums text-cyan-200 sm:text-3xl">{transactions.length}</p>
//                 <p className="mt-1 text-[11px] text-slate-500">Level-income entries</p>
//               </div>
//               <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-cyan-300/15 bg-cyan-300/[0.08] text-cyan-200">
//                 <ReceiptText size={20} />
//               </div>
//             </div>
//           </div>

//           <div className="rounded-2xl border border-white/[0.10] bg-white/[0.035] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.035)] sm:p-5">
//             <div className="flex items-center justify-between gap-3">
//               <div>
//                 <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">Matching Records</p>
//                 <p className="mt-2 text-2xl font-bold tabular-nums text-white sm:text-3xl">{filtered.length}</p>
//                 <p className="mt-1 text-[11px] text-slate-500">Current search results</p>
//               </div>
//               <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.05] text-cyan-200">
//                 <Search size={19} />
//               </div>
//             </div>
//           </div>
//         </section>

//         {/* Transaction history */}
//         <section className="overflow-hidden rounded-2xl border border-white/[0.10] bg-[#0d1422]/90 shadow-[0_18px_55px_rgba(0,0,0,0.24)]">
//           <div className="flex flex-col gap-3 border-b border-white/[0.08] p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
//             <div>
//               <h2 className="text-base font-bold text-white sm:text-lg">Level Income Transactions</h2>
//               <p className="mt-1 text-xs text-slate-400">Search and review your level-income history</p>
//             </div>

//             <div className="flex w-full flex-col gap-2 sm:flex-row lg:w-auto">
//               <button
//                 type="button"
//                 onClick={fetchLevelIncome}
//                 disabled={loading}
//                 className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-violet-300/20 bg-violet-400/[0.09] px-4 py-2 text-xs font-semibold text-violet-100 transition hover:border-cyan-300/35 hover:bg-violet-400/[0.15] disabled:cursor-not-allowed disabled:opacity-50"
//               >
//                 <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
//                 Refresh
//               </button>
//               <label className="flex items-center gap-2 text-xs text-slate-400">
//                 <span className="whitespace-nowrap">Show</span>
//                 <select
//                   value={entriesPerPage}
//                   onChange={(e) => setEntriesPerPage(Number(e.target.value))}
//                   className="min-h-10 rounded-xl border border-white/10 bg-[#111b2b] px-3 py-2 text-sm text-white outline-none transition focus:border-violet-300/50"
//                 >
//                   <option value={10}>10</option>
//                   <option value={25}>25</option>
//                   <option value={50}>50</option>
//                   <option value={100}>100</option>
//                 </select>
//                 <span>entries</span>
//               </label>

//               <div className="relative w-full sm:w-72">
//                 <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
//                 <input
//                   type="text"
//                   value={search}
//                   onChange={(e) => setSearch(e.target.value)}
//                   placeholder="Search User ID or details..."
//                   className="min-h-10 w-full rounded-xl border border-white/10 bg-[#111b2b] py-2.5 pl-10 pr-4 text-sm text-white outline-none placeholder:text-slate-500 transition focus:border-cyan-300/45"
//                 />
//               </div>
//             </div>
//           </div>

//           {error && (
//             <div className="mx-4 mt-4 rounded-xl border border-rose-400/20 bg-rose-400/[0.07] px-4 py-3 text-sm text-rose-200 sm:mx-5">
//               {error}
//             </div>
//           )}

//           {/* Desktop table */}
//           <div className="overflow-x-auto">
//             <table className="w-full min-w-[820px] border-collapse text-left">
//               <thead>
//                 <tr className="border-b border-white/[0.08] bg-white/[0.025] text-[10px] uppercase tracking-[0.16em] text-cyan-100/65">
//                   <th className="px-5 py-4 text-center font-semibold">Sr.</th>
//                   <th className="px-5 py-4 font-semibold">Date</th>
//                   <th className="px-5 py-4 font-semibold">From User</th>
//                   <th className="px-5 py-4 text-center font-semibold">Package</th>
//                   <th className="px-5 py-4 text-center font-semibold">Income</th>
//                   <th className="px-5 py-4 font-semibold">Description</th>
//                 </tr>
//               </thead>
//               <tbody className="divide-y divide-white/[0.06] text-sm">
//                 {loading ? (
//                   <tr>
//                     <td colSpan={6} className="px-5 py-14 text-center text-sm text-cyan-100/65">
//                       <span className="mx-auto mb-3 block h-6 w-6 animate-spin rounded-full border-2 border-cyan-200/20 border-t-cyan-200" />
//                       Loading level-income records...
//                     </td>
//                   </tr>
//                 ) : paginated.length === 0 ? (
//                   <tr>
//                     <td colSpan={6} className="px-5 py-14 text-center text-sm text-slate-400">
//                       No Level Income Records Found
//                     </td>
//                   </tr>
//                 ) : (
//                   paginated.map((txn, idx) => {
//                     const packageAmount = getPackageAmount(txn);
//                     const cleanDescription = getCleanDescription(txn);
//                     return (
//                       <tr key={txn._id || idx} className="transition hover:bg-violet-300/[0.035]">
//                         <td className="px-5 py-4 text-center text-slate-500">{indexOfFirst + idx + 1}</td>
//                         <td className="whitespace-nowrap px-5 py-4 text-slate-300">
//                           <span className="inline-flex items-center gap-2">
//                             <CalendarDays size={14} className="text-slate-500" />
//                             {formatDate(txn.createdAt)}
//                           </span>
//                         </td>
//                         <td className="px-5 py-4 font-semibold text-white/90">
//                           <span className="inline-flex items-center gap-2">
//                             <UserCircle size={17} className="text-violet-300" />
//                             {txn.fromUserId || "N/A"}
//                           </span>
//                         </td>
//                         <td className="px-5 py-4 text-center">
//                           <span className="inline-flex rounded-lg border border-violet-300/20 bg-violet-300/[0.08] px-3 py-1 text-xs font-semibold text-violet-100">
//                             ${formatMoney(packageAmount)}
//                           </span>
//                         </td>
//                         <td className="px-5 py-4 text-center font-bold text-emerald-300">
//                           + ${formatMoney(txn.amount)}
//                         </td>
//                         <td className="max-w-[240px] px-5 py-4 text-xs text-slate-400">
//                           <span className="block truncate" title={cleanDescription}>{cleanDescription}</span>
//                         </td>
//                       </tr>
//                     );
//                   })
//                 )}
//               </tbody>
//             </table>
//           </div>

//           {/* Pagination */}
//           {!loading && filtered.length > 0 && (
//             <div className="flex flex-col gap-4 border-t border-white/[0.08] px-4 py-4 sm:px-5 md:flex-row md:items-center md:justify-between">
//               <p className="text-xs text-slate-400">
//                 Showing <span className="font-semibold text-white">{indexOfFirst + 1}</span>
//                 {" "}to <span className="font-semibold text-white">{indexOfLast}</span>
//                 {" "}of <span className="font-semibold text-white">{filtered.length}</span> entries
//               </p>

//               <div className="flex flex-wrap items-center gap-1.5">
//                 <button
//                   type="button"
//                   onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
//                   disabled={safePage === 1}
//                   className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-violet-300/35 hover:text-violet-100 disabled:cursor-not-allowed disabled:opacity-25"
//                 >
//                   <ChevronLeft size={14} /> Previous
//                 </button>

//                 {pageNumbers.map((page) => (
//                   <button
//                     type="button"
//                     key={page}
//                     onClick={() => setCurrentPage(page)}
//                     aria-current={safePage === page ? "page" : undefined}
//                     className={`h-9 min-w-9 rounded-lg border px-3 text-xs font-semibold transition ${safePage === page ? "border-violet-300/40 bg-violet-300/[0.14] text-violet-100 shadow-[0_0_18px_rgba(139,92,246,0.10)]" : "border-white/10 text-slate-400 hover:border-cyan-300/25 hover:text-white"}`}
//                   >
//                     {page}
//                   </button>
//                 ))}

//                 <button
//                   type="button"
//                   onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
//                   disabled={safePage === totalPages}
//                   className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-violet-300/35 hover:text-violet-100 disabled:cursor-not-allowed disabled:opacity-25"
//                 >
//                   Next <ChevronRight size={14} />
//                 </button>
//               </div>
//             </div>
//           )}
//         </section>
//       </div>
//     </main>
//   );
// };

// export default LevelIncome;



import React, { useEffect, useMemo, useState } from "react";
import api from "../../api/axios";
import { getUserId } from "../../utils/authUtils";
import {
  Search,
  Users,
  ChevronLeft,
  ChevronRight,
  UserCircle,
  CalendarDays,
  RefreshCw,
  ReceiptText,
  DollarSign,
} from "lucide-react";

const LevelIncome = () => {
  const userId = getUserId();
  const [transactions, setTransactions] = useState([]);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [entriesPerPage, setEntriesPerPage] = useState(10);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchLevelIncome = async () => {
    if (!userId) {
      setTransactions([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const res = await api.get(
        `/transaction/transactions/${userId}?type=level_income&t=${new Date().getTime()}`
      );

      // Hide self-income and Level 1 Income (4%).
      // Keep all other level-income records unchanged.
      const sorted = (Array.isArray(res.data) ? res.data : [])
        .filter((txn) => {
          const description = String(txn.description || "");

          const isNotSelfIncome =
            txn.fromUserId &&
            String(txn.fromUserId) !== String(userId);

          const isLevelOneIncome =
            /Level\s*1\s*Income\s*\(\s*4\s*%\s*\)/i.test(description);

          return isNotSelfIncome && !isLevelOneIncome;
        })
        .sort(
          (a, b) =>
            new Date(b.createdAt) - new Date(a.createdAt)
        );

      setTransactions(sorted);
    } catch (err) {
      console.error("Failed to fetch level income", err);
      setTransactions([]);
      setError("Unable to load level income records. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLevelIncome();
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

  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / entriesPerPage)
  );

  const safePage = Math.min(currentPage, totalPages);
  const indexOfFirst = (safePage - 1) * entriesPerPage;
  const indexOfLast = Math.min(
    indexOfFirst + entriesPerPage,
    filtered.length
  );

  const paginated = filtered.slice(indexOfFirst, indexOfLast);

  const formatMoney = (value) => {
    const amount = Number(value);

    return Number.isFinite(amount)
      ? amount.toLocaleString("en-US", {
          minimumFractionDigits: 0,
          maximumFractionDigits: 2,
        })
      : "0";
  };

  const formatDate = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getPackageAmount = (txn) => {
    let packageAmount = Number(txn.package);

    if (!packageAmount || packageAmount <= 0) {
      packageAmount = Number(txn.amount) * 400;

      if (packageAmount === 0) packageAmount = 30;
    }

    return packageAmount;
  };

  const getCleanDescription = (txn) =>
    txn.description
      ? txn.description.replace(/\s*\(Leader\)/gi, "").trim()
      : "Level income";

  const startPage = Math.max(1, safePage - 2);
  const endPage = Math.min(totalPages, startPage + 4);
  const pageNumbers = [];

  for (
    let page = Math.max(1, endPage - 4);
    page <= endPage;
    page += 1
  ) {
    pageNumbers.push(page);
  }

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-[#080b14] px-3 pb-10 pt-5 font-sans text-white sm:px-5 sm:pt-6 lg:px-8">
      <div className="pointer-events-none absolute -left-32 top-20 h-80 w-80 rounded-full bg-violet-600/[0.12] blur-[120px]" />
      <div className="pointer-events-none absolute -right-24 top-1/3 h-96 w-96 rounded-full bg-cyan-400/[0.07] blur-[130px]" />

      <div className="relative mx-auto max-w-7xl">
        {/* Compact summary */}
        <section className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-violet-300/15 bg-gradient-to-br from-violet-500/[0.10] to-transparent p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.035)] sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Total Level Income
                </p>
                <p className="mt-2 text-2xl font-bold tabular-nums text-violet-200 sm:text-3xl">
                  ${formatMoney(totalIncome)}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  All loaded records
                </p>
              </div>

              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-violet-300/15 bg-violet-300/[0.08] text-violet-200">
                <DollarSign size={20} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-cyan-300/15 bg-gradient-to-br from-cyan-400/[0.08] to-transparent p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.035)] sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Transactions
                </p>
                <p className="mt-2 text-2xl font-bold tabular-nums text-cyan-200 sm:text-3xl">
                  {transactions.length}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Level-income entries
                </p>
              </div>

              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-cyan-300/15 bg-cyan-300/[0.08] text-cyan-200">
                <ReceiptText size={20} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/[0.10] bg-white/[0.035] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.035)] sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Matching Records
                </p>
                <p className="mt-2 text-2xl font-bold tabular-nums text-white sm:text-3xl">
                  {filtered.length}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Current search results
                </p>
              </div>

              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.05] text-cyan-200">
                <Search size={19} />
              </div>
            </div>
          </div>
        </section>

        {/* Transaction history */}
        <section className="overflow-hidden rounded-2xl border border-white/[0.10] bg-[#0d1422]/90 shadow-[0_18px_55px_rgba(0,0,0,0.24)]">
          <div className="flex flex-col gap-3 border-b border-white/[0.08] p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-base font-bold text-white sm:text-lg">
                Level Income Transactions
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Search and review your level-income history
              </p>
            </div>

            <div className="flex w-full flex-col gap-2 sm:flex-row lg:w-auto">
              <button
                type="button"
                onClick={fetchLevelIncome}
                disabled={loading}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-violet-300/20 bg-violet-400/[0.09] px-4 py-2 text-xs font-semibold text-violet-100 transition hover:border-cyan-300/35 hover:bg-violet-400/[0.15] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RefreshCw
                  size={15}
                  className={loading ? "animate-spin" : ""}
                />
                Refresh
              </button>

              <label className="flex items-center gap-2 text-xs text-slate-400">
                <span className="whitespace-nowrap">Show</span>

                <select
                  value={entriesPerPage}
                  onChange={(e) =>
                    setEntriesPerPage(Number(e.target.value))
                  }
                  className="min-h-10 rounded-xl border border-white/10 bg-[#111b2b] px-3 py-2 text-sm text-white outline-none transition focus:border-violet-300/50"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>

                <span>entries</span>
              </label>

              <div className="relative w-full sm:w-72">
                <Search
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                />

                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search User ID or details..."
                  className="min-h-10 w-full rounded-xl border border-white/10 bg-[#111b2b] py-2.5 pl-10 pr-4 text-sm text-white outline-none placeholder:text-slate-500 transition focus:border-cyan-300/45"
                />
              </div>
            </div>
          </div>

          {error && (
            <div className="mx-4 mt-4 rounded-xl border border-rose-400/20 bg-rose-400/[0.07] px-4 py-3 text-sm text-rose-200 sm:mx-5">
              {error}
            </div>
          )}

          {/* Desktop table */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left">
              <thead>
                <tr className="border-b border-white/[0.08] bg-white/[0.025] text-[10px] uppercase tracking-[0.16em] text-cyan-100/65">
                  <th className="px-5 py-4 text-center font-semibold">
                    Sr.
                  </th>
                  <th className="px-5 py-4 font-semibold">Date</th>
                  <th className="px-5 py-4 font-semibold">From User</th>
                  <th className="px-5 py-4 text-center font-semibold">
                    Package
                  </th>
                  <th className="px-5 py-4 text-center font-semibold">
                    Income
                  </th>
                  <th className="px-5 py-4 font-semibold">
                    Description
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-white/[0.06] text-sm">
                {loading ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-14 text-center text-sm text-cyan-100/65"
                    >
                      <span className="mx-auto mb-3 block h-6 w-6 animate-spin rounded-full border-2 border-cyan-200/20 border-t-cyan-200" />
                      Loading level-income records...
                    </td>
                  </tr>
                ) : paginated.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-14 text-center text-sm text-slate-400"
                    >
                      No Level Income Records Found
                    </td>
                  </tr>
                ) : (
                  paginated.map((txn, idx) => {
                    const packageAmount = getPackageAmount(txn);
                    const cleanDescription = getCleanDescription(txn);

                    return (
                      <tr
                        key={txn._id || idx}
                        className="transition hover:bg-violet-300/[0.035]"
                      >
                        <td className="px-5 py-4 text-center text-slate-500">
                          {indexOfFirst + idx + 1}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-slate-300">
                          <span className="inline-flex items-center gap-2">
                            <CalendarDays
                              size={14}
                              className="text-slate-500"
                            />
                            {formatDate(txn.createdAt)}
                          </span>
                        </td>

                        <td className="px-5 py-4 font-semibold text-white/90">
                          <span className="inline-flex items-center gap-2">
                            <UserCircle
                              size={17}
                              className="text-violet-300"
                            />
                            {txn.fromUserId || "N/A"}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-center">
                          <span className="inline-flex rounded-lg border border-violet-300/20 bg-violet-300/[0.08] px-3 py-1 text-xs font-semibold text-violet-100">
                            ${formatMoney(packageAmount)}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-center font-bold text-emerald-300">
                          + ${formatMoney(txn.amount)}
                        </td>

                        <td className="max-w-[240px] px-5 py-4 text-xs text-slate-400">
                          <span
                            className="block truncate"
                            title={cleanDescription}
                          >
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

          {/* Pagination */}
          {!loading && filtered.length > 0 && (
            <div className="flex flex-col gap-4 border-t border-white/[0.08] px-4 py-4 sm:px-5 md:flex-row md:items-center md:justify-between">
              <p className="text-xs text-slate-400">
                Showing{" "}
                <span className="font-semibold text-white">
                  {indexOfFirst + 1}
                </span>
                {" "}to{" "}
                <span className="font-semibold text-white">
                  {indexOfLast}
                </span>
                {" "}of{" "}
                <span className="font-semibold text-white">
                  {filtered.length}
                </span>{" "}
                entries
              </p>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setCurrentPage((page) => Math.max(1, page - 1))
                  }
                  disabled={safePage === 1}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-violet-300/35 hover:text-violet-100 disabled:cursor-not-allowed disabled:opacity-25"
                >
                  <ChevronLeft size={14} />
                  Previous
                </button>

                {pageNumbers.map((page) => (
                  <button
                    type="button"
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    aria-current={
                      safePage === page ? "page" : undefined
                    }
                    className={`h-9 min-w-9 rounded-lg border px-3 text-xs font-semibold transition ${
                      safePage === page
                        ? "border-violet-300/40 bg-violet-300/[0.14] text-violet-100 shadow-[0_0_18px_rgba(139,92,246,0.10)]"
                        : "border-white/10 text-slate-400 hover:border-cyan-300/25 hover:text-white"
                    }`}
                  >
                    {page}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() =>
                    setCurrentPage((page) =>
                      Math.min(totalPages, page + 1)
                    )
                  }
                  disabled={safePage === totalPages}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-violet-300/35 hover:text-violet-100 disabled:cursor-not-allowed disabled:opacity-25"
                >
                  Next
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
};

export default LevelIncome;
