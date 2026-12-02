
// import React, { useCallback, useEffect, useState } from "react";
// import api from "../../api/axios";
// import {
//   Users,
//   ChevronLeft,
//   ChevronRight,
//   Copy,
//   CheckCircle2,
//   RefreshCw,
//   Search,
// } from "lucide-react";

// const ITEMS_PER_PAGE = 10;
// const API_LIMIT = 100;

// // =====================================================
// // FORMAT HELPERS
// // =====================================================
// const money = (value) =>
//   Number(value || 0).toLocaleString("en-US", {
//     maximumFractionDigits: 2,
//   });

// const formatDate = (date) => {
//   if (!date) return "Not available";

//   const parsed = new Date(date);

//   if (Number.isNaN(parsed.getTime())) {
//     return "Not available";
//   }

//   return parsed.toLocaleDateString("en-IN", {
//     day: "2-digit",
//     month: "short",
//     year: "numeric",
//   });
// };

// const getMemberDate = (member) =>
//   member.date ||
//   member.createdAt ||
//   member.topUpDate ||
//   member.updatedAt;

// const getMemberAmount = (member) =>
//   member.amount ??
//   member.topUpAmount ??
//   member.package ??
//   0;

// // =====================================================
// // GLOBAL TEAM COMPONENT
// // =====================================================
// const GlobalTeam = () => {
//   const [members, setMembers] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [refreshing, setRefreshing] = useState(false);
//   const [currentPage, setCurrentPage] = useState(1);
//   const [searchTerm, setSearchTerm] = useState("");
//   const [copiedId, setCopiedId] = useState("");

//   // ===================================================
//   // FETCH ALL GLOBAL MEMBERS
//   // ===================================================
//   const fetchGlobalTeam = useCallback(async (showLoader = false) => {
//     if (showLoader) {
//       setRefreshing(true);
//     }

//     try {
//       const firstResponse = await api.get(
//         `/community/global-list?page=1&limit=${API_LIMIT}`
//       );

//       const firstData = firstResponse.data;

//       if (!firstData?.success) {
//         throw new Error(
//           firstData?.message || "Unable to fetch global team"
//         );
//       }

//       let allMembers = Array.isArray(firstData.data)
//         ? [...firstData.data]
//         : [];

//       const totalPages = Math.max(
//         1,
//         Number(firstData.totalPages || 1)
//       );

//       // Fetch remaining backend pages
//       for (let page = 2; page <= totalPages; page += 1) {
//         const response = await api.get(
//           `/community/global-list?page=${page}&limit=${API_LIMIT}`
//         );

//         if (
//           response.data?.success &&
//           Array.isArray(response.data.data)
//         ) {
//           allMembers.push(...response.data.data);
//         }
//       }

//       // Latest joined members first; use placement sequence as a fallback.
//       allMembers.sort((a, b) => {
//         const dateA = new Date(getMemberDate(a) || 0).getTime();
//         const dateB = new Date(getMemberDate(b) || 0).getTime();
//         const validDateA = Number.isFinite(dateA) ? dateA : 0;
//         const validDateB = Number.isFinite(dateB) ? dateB : 0;

//         if (validDateA !== validDateB) {
//           return validDateB - validDateA;
//         }

//         const sequenceA = Number(a.globalPlacementSequence);
//         const sequenceB = Number(b.globalPlacementSequence);
//         return (Number.isFinite(sequenceB) ? sequenceB : 0) -
//           (Number.isFinite(sequenceA) ? sequenceA : 0);
//       });

//       // Remove duplicate records
//       const uniqueMembers = [];
//       const seenMembers = new Set();

//       for (const member of allMembers) {
//         if (!member.userId) continue;

//         const key = String(member.userId);

//         if (seenMembers.has(key)) continue;

//         seenMembers.add(key);
//         uniqueMembers.push(member);
//       }

//       setMembers(uniqueMembers);
//     } catch (error) {
//       console.error(
//         "Failed to fetch global team:",
//         error.response?.data || error.message
//       );
//     } finally {
//       setLoading(false);
//       setRefreshing(false);
//     }
//   }, []);

//   // ===================================================
//   // INITIAL LOAD + AUTO REFRESH
//   // ===================================================
//   useEffect(() => {
//     let mounted = true;
//     let requestRunning = false;

//     const loadMembers = async (showLoader = false) => {
//       if (requestRunning || !mounted) return;

//       requestRunning = true;

//       try {
//         await fetchGlobalTeam(showLoader);
//       } finally {
//         requestRunning = false;
//       }
//     };

//     loadMembers(false);

//     const interval = setInterval(() => {
//       loadMembers(false);
//     }, 30000);

//     return () => {
//       mounted = false;
//       clearInterval(interval);
//     };
//   }, [fetchGlobalTeam]);

//   // ===================================================
//   // SEARCH
//   // ===================================================
//   const filteredMembers = members.filter((member) => {
//     const search = searchTerm.trim().toLowerCase();

//     if (!search) return true;

//     return (
//       String(member.userId || "").toLowerCase().includes(search) ||
//       String(member.name || "").toLowerCase().includes(search)
//     );
//   });

//   // ===================================================
//   // PAGINATION
//   // ===================================================
//   const totalPages = Math.max(
//     1,
//     Math.ceil(filteredMembers.length / ITEMS_PER_PAGE)
//   );

//   const firstIndex = (currentPage - 1) * ITEMS_PER_PAGE;

//   const currentItems = filteredMembers.slice(
//     firstIndex,
//     firstIndex + ITEMS_PER_PAGE
//   );

//   useEffect(() => {
//     setCurrentPage(1);
//   }, [searchTerm]);

//   useEffect(() => {
//     if (currentPage > totalPages) {
//       setCurrentPage(totalPages);
//     }
//   }, [currentPage, totalPages]);

//   // ===================================================
//   // COPY USER ID
//   // ===================================================
//   const copyUserId = async (userId) => {
//     try {
//       await navigator.clipboard.writeText(String(userId));

//       setCopiedId(String(userId));

//       setTimeout(() => {
//         setCopiedId("");
//       }, 1800);
//     } catch (error) {
//       console.error("Unable to copy User ID:", error);
//     }
//   };

//   // ===================================================
//   // MAIN UI
//   // ===================================================
//   return (
//     <main className="relative min-h-screen w-full overflow-hidden bg-[#0d0e19] px-3 py-5 text-white sm:px-5 sm:py-7 lg:px-8">

//       <div className="pointer-events-none absolute -left-40 top-20 h-96 w-96 rounded-full bg-violet-700/10 blur-[120px]" />

//       <div className="pointer-events-none absolute -right-40 top-[480px] h-96 w-96 rounded-full bg-cyan-500/[0.06] blur-[120px]" />

//       <div className="relative mx-auto max-w-[1440px]">

//         {/* COMPLETE GLOBAL TEAM MEMBERS */}
//         <section className="rounded-[26px] border border-white/[0.09] bg-[#171927] p-4 shadow-[0_18px_50px_rgba(0,0,0,0.22)] sm:p-6">

//           {/* HEADER */}
//           <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

//             <div>
//               <h1 className="text-xl font-bold text-[#f0efff] sm:text-2xl">
//                 Complete Global Team Members
//               </h1>

//               <p className="mt-1 text-sm text-[#969bb3]">
//                 Latest joined members appear first.
//               </p>
//             </div>

//             <button
//               type="button"
//               onClick={() => fetchGlobalTeam(true)}
//               disabled={refreshing}
//               className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#202231] px-4 py-2.5 text-xs font-bold text-white transition hover:border-violet-300/30 disabled:opacity-50"
//             >
//               <RefreshCw
//                 size={15}
//                 className={refreshing ? "animate-spin" : ""}
//               />
//               Refresh
//             </button>

//           </div>

//           {/* TOTAL MEMBERS */}
//           <div className="mb-5 rounded-2xl border border-violet-400/15 bg-violet-400/[0.06] p-4">

//             <p className="text-xs font-semibold text-[#969bb3]">
//               Total Global Team Members
//             </p>

//             <p className="mt-1 text-3xl font-extrabold text-violet-300">
//               {members.length.toLocaleString("en-US")}
//             </p>

//           </div>

//           {/* SEARCH */}
//           <div className="mb-5">

//             <div className="relative">
//               <Search
//                 size={17}
//                 className="absolute left-4 top-1/2 -translate-y-1/2 text-[#777d96]"
//               />

//               <input
//                 type="text"
//                 value={searchTerm}
//                 onChange={(e) => setSearchTerm(e.target.value)}
//                 placeholder="Search by User ID or name..."
//                 className="h-12 w-full rounded-xl border border-white/[0.09] bg-[#11131f] pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-[#777d96] focus:border-violet-400/50"
//               />
//             </div>

//           </div>

//           {/* LOADING */}
//           {loading ? (

//             <div className="py-14 text-center">

//               <div className="mx-auto h-9 w-9 animate-spin rounded-full border-2 border-violet-300/20 border-t-violet-300" />

//               <p className="mt-3 text-sm text-violet-200">
//                 Loading global team members...
//               </p>

//             </div>

//           ) : filteredMembers.length === 0 ? (

//             /* EMPTY STATE */
//             <div className="rounded-2xl border border-white/[0.07] bg-[#11131f] py-12 text-center">

//               <Users
//                 size={35}
//                 className="mx-auto text-[#777d96]"
//               />

//               <p className="mt-3 text-sm font-semibold text-white">
//                 No members found
//               </p>

//               <p className="mt-1 text-xs text-[#969bb3]">
//                 No matching global team members are available.
//               </p>

//             </div>

//           ) : (

//             <>

//               {/* DESKTOP TABLE */}
//               <div className="hidden overflow-x-auto rounded-2xl border border-white/[0.08] sm:block">

//                 <table className="w-full min-w-[650px] text-left">

//                   <thead className="bg-[#11131f]">

//                     <tr className="text-[11px] uppercase tracking-wide text-[#969bb3]">

//                       <th className="px-4 py-4">
//                         No.
//                       </th>

//                       <th className="px-4 py-4">
//                         Member
//                       </th>

//                       <th className="px-4 py-4">
//                         User ID
//                       </th>

//                       <th className="px-4 py-4">
//                         Sequence
//                       </th>

//                       <th className="px-4 py-4">
//                         Package
//                       </th>

//                       <th className="px-4 py-4">
//                         Date
//                       </th>

//                     </tr>

//                   </thead>

//                   <tbody>

//                     {currentItems.map((member, index) => (

//                       <tr
//                         key={`${member.userId}-${member.globalPlacementSequence}`}
//                         className="border-t border-white/[0.06] transition hover:bg-white/[0.025]"
//                       >

//                         <td className="px-4 py-4">

//                           <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-400/10 text-xs font-extrabold text-violet-300">
//                             {firstIndex + index + 1}
//                           </span>

//                         </td>

//                         <td className="px-4 py-4">

//                           <span className="text-sm font-bold text-white">
//                             {member.name || "User"}
//                           </span>

//                         </td>

//                         <td className="px-4 py-4">

//                           <div className="flex items-center gap-2">

//                             <span className="whitespace-nowrap text-xs font-bold text-cyan-300">
//                               {member.userId || "N/A"}
//                             </span>

//                             {member.userId && (

//                               <button
//                                 type="button"
//                                 title="Copy User ID"
//                                 onClick={() => copyUserId(member.userId)}
//                                 className="rounded-md p-1.5 text-[#969bb3] transition hover:bg-white/10 hover:text-white"
//                               >

//                                 {copiedId === String(member.userId) ? (
//                                   <CheckCircle2
//                                     size={14}
//                                     className="text-emerald-400"
//                                   />
//                                 ) : (
//                                   <Copy size={14} />
//                                 )}

//                               </button>

//                             )}

//                           </div>

//                         </td>

//                         <td className="px-4 py-4">

//                           <span className="rounded-lg bg-violet-400/10 px-2.5 py-1.5 text-xs font-bold text-violet-300">
//                             #{member.globalPlacementSequence ?? "N/A"}
//                           </span>

//                         </td>

//                         <td className="px-4 py-4">

//                           <span className="text-xs font-semibold text-[#d2d4e0]">
//                             ${money(getMemberAmount(member))}
//                           </span>

//                         </td>

//                         <td className="px-4 py-4">

//                           <span className="whitespace-nowrap text-xs text-[#969bb3]">
//                             {formatDate(getMemberDate(member))}
//                           </span>

//                         </td>

//                       </tr>

//                     ))}

//                   </tbody>

//                 </table>

//               </div>

//               {/* MOBILE CARDS */}
//               <div className="space-y-3 sm:hidden">

//                 {currentItems.map((member, index) => (

//                   <div
//                     key={`${member.userId}-${member.globalPlacementSequence}`}
//                     className="rounded-2xl border border-white/[0.08] bg-[#11131f] p-3"
//                   >

//                     <div className="flex items-start gap-2.5">

//                       <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-400/10 text-xs font-extrabold text-violet-300">
//                         {firstIndex + index + 1}
//                       </span>

//                       <div className="min-w-0 flex-1">

//                         <p className="truncate text-sm font-bold text-white">
//                           {member.name || "User"}
//                         </p>

//                       </div>

//                     </div>

//                     {/* COMPLETE USER ID */}
//                     <div className="mt-3 rounded-xl border border-cyan-400/10 bg-cyan-400/[0.04] p-2.5">

//                       <p className="text-[9px] font-bold uppercase tracking-wider text-[#858ba3]">
//                         Complete User ID
//                       </p>

//                       <div className="mt-1 flex items-center justify-between gap-2">

//                         <span className="break-all text-sm font-extrabold text-cyan-300">
//                           {member.userId || "N/A"}
//                         </span>

//                         {member.userId && (

//                           <button
//                             type="button"
//                             onClick={() => copyUserId(member.userId)}
//                             className="shrink-0 rounded-lg border border-white/10 p-2 text-[#969bb3] hover:text-white"
//                           >

//                             {copiedId === String(member.userId) ? (
//                               <CheckCircle2
//                                 size={15}
//                                 className="text-emerald-400"
//                               />
//                             ) : (
//                               <Copy size={15} />
//                             )}

//                           </button>

//                         )}

//                       </div>

//                     </div>

//                     {/* MEMBER DETAILS */}
//                     <div className="mt-3 grid grid-cols-3 gap-2">

//                       <div>

//                         <p className="text-[9px] text-[#858ba3]">
//                           Sequence
//                         </p>

//                         <p className="mt-1 text-xs font-bold text-violet-300">
//                           #{member.globalPlacementSequence ?? "N/A"}
//                         </p>

//                       </div>

//                       <div>

//                         <p className="text-[9px] text-[#858ba3]">
//                           Package
//                         </p>

//                         <p className="mt-1 text-xs font-bold text-white">
//                           ${money(getMemberAmount(member))}
//                         </p>

//                       </div>

//                       <div>

//                         <p className="text-[9px] text-[#858ba3]">
//                           Joined
//                         </p>

//                         <p className="mt-1 text-xs font-bold text-[#c3c6d7]">
//                           {formatDate(getMemberDate(member))}
//                         </p>

//                       </div>

//                     </div>

//                   </div>

//                 ))}

//               </div>

//               {/* PAGINATION */}
//               <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-4">

//                 <p className="text-xs text-[#969bb3]">

//                   Showing{" "}
//                   {firstIndex + 1}–
//                   {Math.min(
//                     firstIndex + ITEMS_PER_PAGE,
//                     filteredMembers.length
//                   )}{" "}
//                   of{" "}
//                   {filteredMembers.length.toLocaleString("en-US")}{" "}
//                   members

//                 </p>

//                 <div className="flex items-center gap-2">

//                   <button
//                     type="button"
//                     disabled={currentPage === 1}
//                     onClick={() =>
//                       setCurrentPage((page) =>
//                         Math.max(1, page - 1)
//                       )
//                     }
//                     className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#202231] text-white transition hover:border-violet-300/30 disabled:cursor-not-allowed disabled:opacity-30"
//                   >
//                     <ChevronLeft size={18} />
//                   </button>

//                   <span className="min-w-[100px] text-center text-xs font-bold text-white">
//                     Page {currentPage} / {totalPages}
//                   </span>

//                   <button
//                     type="button"
//                     disabled={currentPage >= totalPages}
//                     onClick={() =>
//                       setCurrentPage((page) =>
//                         Math.min(totalPages, page + 1)
//                       )
//                     }
//                     className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#202231] text-white transition hover:border-violet-300/30 disabled:cursor-not-allowed disabled:opacity-30"
//                   >
//                     <ChevronRight size={18} />
//                   </button>

//                 </div>

//               </div>

//             </>

//           )}

//         </section>

//       </div>

//     </main>
//   );
// };

// export default GlobalTeam;



import React, { useCallback, useEffect, useState } from "react";
import api from "../../api/axios";

import {
  Users,
  ChevronLeft,
  ChevronRight,
  Copy,
  CheckCircle2,
  RefreshCw,
  Search,
} from "lucide-react";

const ITEMS_PER_PAGE = 10;
const API_LIMIT = 100;

// =====================================================
// FORMAT HELPERS
// =====================================================

const money = (value) =>
  Number(value || 0).toLocaleString("en-US", {
    maximumFractionDigits: 2,
  });

const formatDate = (date) => {
  if (!date) return "Not available";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "Not available";
  }

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getMemberDate = (member) =>
  member.date ||
  member.createdAt ||
  member.topUpDate ||
  member.updatedAt;

const getMemberAmount = (member) =>
  member.amount ??
  member.topUpAmount ??
  member.package ??
  0;

// =====================================================
// GLOBAL TEAM COMPONENT
// =====================================================

const GlobalTeam = () => {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [copiedId, setCopiedId] = useState("");

  // ===================================================
  // FETCH ALL GLOBAL MEMBERS
  // ===================================================

  const fetchGlobalTeam = useCallback(async (showLoader = false) => {
    if (showLoader) {
      setRefreshing(true);
    }

    try {
      const firstResponse = await api.get(
        `/community/global-list?page=1&limit=${API_LIMIT}`
      );

      const firstData = firstResponse.data;

      if (!firstData?.success) {
        throw new Error(
          firstData?.message || "Unable to fetch global team"
        );
      }

      let allMembers = Array.isArray(firstData.data)
        ? [...firstData.data]
        : [];

      const totalPages = Math.max(
        1,
        Number(firstData.totalPages || 1)
      );

      // Fetch remaining backend pages
      for (let page = 2; page <= totalPages; page += 1) {
        const response = await api.get(
          `/community/global-list?page=${page}&limit=${API_LIMIT}`
        );

        if (
          response.data?.success &&
          Array.isArray(response.data.data)
        ) {
          allMembers.push(...response.data.data);
        }
      }

      // Latest joined members first
      allMembers.sort((a, b) => {
        const dateA = new Date(getMemberDate(a) || 0).getTime();
        const dateB = new Date(getMemberDate(b) || 0).getTime();

        const validDateA = Number.isFinite(dateA) ? dateA : 0;
        const validDateB = Number.isFinite(dateB) ? dateB : 0;

        if (validDateA !== validDateB) {
          return validDateB - validDateA;
        }

        const sequenceA = Number(a.globalPlacementSequence);
        const sequenceB = Number(b.globalPlacementSequence);

        return (
          (Number.isFinite(sequenceB) ? sequenceB : 0) -
          (Number.isFinite(sequenceA) ? sequenceA : 0)
        );
      });

      // Remove duplicate records
      const uniqueMembers = [];
      const seenMembers = new Set();

      for (const member of allMembers) {
        if (!member.userId) continue;

        const key = String(member.userId);

        if (seenMembers.has(key)) continue;

        seenMembers.add(key);
        uniqueMembers.push(member);
      }

      setMembers(uniqueMembers);
    } catch (error) {
      console.error(
        "Failed to fetch global team:",
        error.response?.data || error.message
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // ===================================================
  // INITIAL LOAD + AUTO REFRESH
  // ===================================================

  useEffect(() => {
    let mounted = true;
    let requestRunning = false;

    const loadMembers = async (showLoader = false) => {
      if (requestRunning || !mounted) return;

      requestRunning = true;

      try {
        await fetchGlobalTeam(showLoader);
      } finally {
        requestRunning = false;
      }
    };

    loadMembers(false);

    const interval = setInterval(() => {
      loadMembers(false);
    }, 30000);

    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, [fetchGlobalTeam]);

  // ===================================================
  // SEARCH
  // ===================================================

  const filteredMembers = members.filter((member) => {
    const search = searchTerm.trim().toLowerCase();

    if (!search) return true;

    return (
      String(member.userId || "").toLowerCase().includes(search) ||
      String(member.name || "").toLowerCase().includes(search)
    );
  });

  // ===================================================
  // PAGINATION
  // ===================================================

  const totalPages = Math.max(
    1,
    Math.ceil(filteredMembers.length / ITEMS_PER_PAGE)
  );

  const firstIndex = (currentPage - 1) * ITEMS_PER_PAGE;

  const currentItems = filteredMembers.slice(
    firstIndex,
    firstIndex + ITEMS_PER_PAGE
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  // ===================================================
  // COPY USER ID
  // ===================================================

  const copyUserId = async (userId) => {
    try {
      await navigator.clipboard.writeText(String(userId));

      setCopiedId(String(userId));

      setTimeout(() => {
        setCopiedId("");
      }, 1800);
    } catch (error) {
      console.error("Unable to copy User ID:", error);
    }
  };

  // ===================================================
  // MAIN UI
  // ===================================================

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-[#0d0e19] px-3 py-5 text-white sm:px-5 sm:py-7 lg:px-8">

      <div className="pointer-events-none absolute -left-40 top-20 h-96 w-96 rounded-full bg-violet-700/10 blur-[120px]" />

      <div className="pointer-events-none absolute -right-40 top-[480px] h-96 w-96 rounded-full bg-cyan-500/[0.06] blur-[120px]" />

      <div className="relative mx-auto max-w-[1440px]">

        {/* COMPLETE GLOBAL TEAM MEMBERS */}
        <section className="rounded-[26px] border border-white/[0.09] bg-[#171927] p-4 shadow-[0_18px_50px_rgba(0,0,0,0.22)] sm:p-6">

          {/* HEADER */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

            <div>
              <h1 className="text-xl font-bold text-[#f0efff] sm:text-2xl">
                Complete Global Team Members
              </h1>

              <p className="mt-1 text-sm text-[#969bb3]">
                Latest joined members appear first.
              </p>
            </div>

            <button
              type="button"
              onClick={() => fetchGlobalTeam(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#202231] px-4 py-2.5 text-xs font-bold text-white transition hover:border-violet-300/30 disabled:opacity-50"
            >
              <RefreshCw
                size={15}
                className={refreshing ? "animate-spin" : ""}
              />
              Refresh
            </button>

          </div>

          {/* TOTAL MEMBERS */}
          <div className="mb-5 rounded-2xl border border-violet-400/15 bg-violet-400/[0.06] p-4">

            <p className="text-xs font-semibold text-[#969bb3]">
              Total Global Team Members
            </p>

            <p className="mt-1 text-3xl font-extrabold text-violet-300">
              {members.length.toLocaleString("en-US")}
            </p>

          </div>

          {/* SEARCH */}
          <div className="mb-5">

            <div className="relative">
              <Search
                size={17}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-[#777d96]"
              />

              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by User ID or name..."
                className="h-12 w-full rounded-xl border border-white/[0.09] bg-[#11131f] pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-[#777d96] focus:border-violet-400/50"
              />
            </div>

          </div>

          {/* LOADING */}
          {loading ? (

            <div className="py-14 text-center">

              <div className="mx-auto h-9 w-9 animate-spin rounded-full border-2 border-violet-300/20 border-t-violet-300" />

              <p className="mt-3 text-sm text-violet-200">
                Loading global team members...
              </p>

            </div>

          ) : filteredMembers.length === 0 ? (

            /* EMPTY STATE */
            <div className="rounded-2xl border border-white/[0.07] bg-[#11131f] py-12 text-center">

              <Users
                size={35}
                className="mx-auto text-[#777d96]"
              />

              <p className="mt-3 text-sm font-semibold text-white">
                No members found
              </p>

              <p className="mt-1 text-xs text-[#969bb3]">
                No matching global team members are available.
              </p>

            </div>

          ) : (

            <>

              {/* SAME TABLE ON DESKTOP AND MOBILE */}
              <div className="w-full overflow-x-auto rounded-2xl border border-white/[0.08]">

                <table className="w-full min-w-[560px] text-left">

                  <thead className="bg-[#11131f]">

                    <tr className="text-[11px] uppercase tracking-wide text-[#969bb3]">

                      <th className="px-4 py-4">
                        No.
                      </th>

                      <th className="px-4 py-4">
                        Member
                      </th>

                      <th className="px-4 py-4">
                        User ID
                      </th>

                      <th className="px-4 py-4">
                        Package
                      </th>

                      <th className="px-4 py-4">
                        Date
                      </th>

                    </tr>

                  </thead>

                  <tbody>

                    {currentItems.map((member, index) => (

                      <tr
                        key={`${member.userId}-${member.globalPlacementSequence}`}
                        className="border-t border-white/[0.06] transition hover:bg-white/[0.025]"
                      >

                        <td className="px-4 py-4">

                          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-400/10 text-xs font-extrabold text-violet-300">
                            {firstIndex + index + 1}
                          </span>

                        </td>

                        <td className="px-4 py-4">

                          <span className="text-sm font-bold text-white">
                            {member.name || "User"}
                          </span>

                        </td>

                        <td className="px-4 py-4">

                          <div className="flex items-center gap-2">

                            <span className="whitespace-nowrap text-xs font-bold text-cyan-300">
                              {member.userId || "N/A"}
                            </span>

                            {member.userId && (

                              <button
                                type="button"
                                title="Copy User ID"
                                onClick={() => copyUserId(member.userId)}
                                className="rounded-md p-1.5 text-[#969bb3] transition hover:bg-white/10 hover:text-white"
                              >

                                {copiedId === String(member.userId) ? (
                                  <CheckCircle2
                                    size={14}
                                    className="text-emerald-400"
                                  />
                                ) : (
                                  <Copy size={14} />
                                )}

                              </button>

                            )}

                          </div>

                        </td>

                        <td className="px-4 py-4">

                          <span className="text-xs font-semibold text-[#d2d4e0]">
                            ${money(getMemberAmount(member))}
                          </span>

                        </td>

                        <td className="px-4 py-4">

                          <span className="whitespace-nowrap text-xs text-[#969bb3]">
                            {formatDate(getMemberDate(member))}
                          </span>

                        </td>

                      </tr>

                    ))}

                  </tbody>

                </table>

              </div>

              {/* PAGINATION */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-4">

                <p className="text-xs text-[#969bb3]">

                  Showing{" "}
                  {firstIndex + 1}–
                  {Math.min(
                    firstIndex + ITEMS_PER_PAGE,
                    filteredMembers.length
                  )}{" "}
                  of{" "}
                  {filteredMembers.length.toLocaleString("en-US")}{" "}
                  members

                </p>

                <div className="flex items-center gap-2">

                  <button
                    type="button"
                    disabled={currentPage === 1}
                    onClick={() =>
                      setCurrentPage((page) =>
                        Math.max(1, page - 1)
                      )
                    }
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#202231] text-white transition hover:border-violet-300/30 disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <ChevronLeft size={18} />
                  </button>

                  <span className="min-w-[100px] text-center text-xs font-bold text-white">
                    Page {currentPage} / {totalPages}
                  </span>

                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() =>
                      setCurrentPage((page) =>
                        Math.min(totalPages, page + 1)
                      )
                    }
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#202231] text-white transition hover:border-violet-300/30 disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <ChevronRight size={18} />
                  </button>

                </div>

              </div>

            </>

          )}

        </section>

      </div>

    </main>
  );
};

export default GlobalTeam;
