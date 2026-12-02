// import React, { useEffect, useMemo, useState } from "react";
// import api from "../../api/axios";
// import { useAuth } from "../../context/AuthContext";
// import {
//   Users,
//   UserRoundCheck,
//   UserRoundX,
//   Search,
//   ChevronLeft,
//   ChevronRight,
//   CalendarDays,
//   RefreshCw,
//   Phone,
//   UserRound,
//   UserPlus,
//   ShieldCheck,
//   Loader2,
// } from "lucide-react";

// const formatDate = (value) => {
//   if (!value) return "—";
//   const date = new Date(value);
//   if (Number.isNaN(date.getTime())) return "—";
//   return date.toLocaleDateString("en-GB", {
//     day: "2-digit",
//     month: "short",
//     year: "numeric",
//   });
// };

// const formatAmount = (amount) => {
//   const value = Number(amount);
//   return `$${(Number.isFinite(value) ? value : 0).toLocaleString("en-US", {
//     minimumFractionDigits: 2,
//     maximumFractionDigits: 2,
//   })}`;
// };

// const SummaryCard = ({ icon: Icon, label, value, detail, tone = "violet" }) => {
//   const tones = {
//     violet: {
//       shell: "border-violet-300/15 bg-violet-300/[0.055]",
//       icon: "border-violet-300/20 bg-violet-300/10 text-violet-200",
//       value: "text-violet-100",
//     },
//     cyan: {
//       shell: "border-cyan-300/15 bg-cyan-300/[0.045]",
//       icon: "border-cyan-300/20 bg-cyan-300/10 text-cyan-200",
//       value: "text-cyan-100",
//     },
//     slate: {
//       shell: "border-white/[0.09] bg-white/[0.035]",
//       icon: "border-white/10 bg-white/[0.06] text-slate-300",
//       value: "text-white",
//     },
//   };
//   const style = tones[tone] || tones.violet;

//   return (
//     <div className={`relative overflow-hidden rounded-2xl border p-4 sm:p-5 ${style.shell}`}>
//       <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/[0.035] blur-2xl" />
//       <div className="relative flex items-center justify-between gap-3">
//         <div className="min-w-0">
//           <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-slate-400">{label}</p>
//           <p className={`mt-2 text-3xl font-bold tabular-nums ${style.value}`}>{value}</p>
//           <p className="mt-1 text-[11px] text-slate-500">{detail}</p>
//         </div>
//         <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${style.icon}`}>
//           <Icon size={20} strokeWidth={1.9} />
//         </span>
//       </div>
//     </div>
//   );
// };

// const StatusBadge = ({ active }) => (
//   <span
//     className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.13em] ${
//       active
//         ? "border-emerald-300/20 bg-emerald-300/[0.08] text-emerald-300"
//         : "border-amber-300/20 bg-amber-300/[0.07] text-amber-200"
//     }`}
//   >
//     <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-emerald-300" : "bg-amber-200"}`} />
//     {active ? "Active" : "Inactive"}
//   </span>
// );

// const DirectTeamPage = () => {
//   const { user } = useAuth();
//   const [team, setTeam] = useState([]);
//   const [search, setSearch] = useState("");
//   const [currentPage, setCurrentPage] = useState(1);
//   const [entriesPerPage, setEntriesPerPage] = useState(10);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState("");
//   const [confirmMember, setConfirmMember] = useState(null);
//   const [activatingMemberId, setActivatingMemberId] = useState("");
//   const [actionMessage, setActionMessage] = useState("");
//   const [actionError, setActionError] = useState("");
//   const isLeader = String(user?.role || "").toLowerCase() === "leader";

//   const fetchDirectTeam = async () => {
//     if (!user?.userId) {
//       setTeam([]);
//       setLoading(false);
//       return;
//     }

//     try {
//       setLoading(true);
//       setError("");
//       const res = await api.get(
//         `/user/direct-team/${encodeURIComponent(user.userId)}?t=${Date.now()}`
//       );
//       const teamData = Array.isArray(res.data?.team) ? res.data.team : [];
//       setTeam(teamData);
//     } catch (err) {
//       console.error("Error fetching direct team:", err);
//       setTeam([]);
//       setError("Unable to load your direct team. Please try again.");
//     } finally {
//       setLoading(false);
//     }
//   };

//   useEffect(() => {
//     let isMounted = true;

//     const loadTeam = async () => {
//       if (!user?.userId) {
//         if (isMounted) {
//           setTeam([]);
//           setLoading(false);
//         }
//         return;
//       }

//       try {
//         if (isMounted) {
//           setLoading(true);
//           setError("");
//         }
//         const res = await api.get(
//           `/user/direct-team/${encodeURIComponent(user.userId)}?t=${Date.now()}`
//         );
//         const teamData = Array.isArray(res.data?.team) ? res.data.team : [];
//         if (isMounted) setTeam(teamData);
//       } catch (err) {
//         console.error("Error fetching direct team:", err);
//         if (isMounted) {
//           setTeam([]);
//           setError("Unable to load your direct team. Please try again.");
//         }
//       } finally {
//         if (isMounted) setLoading(false);
//       }
//     };

//     loadTeam();
//     return () => {
//       isMounted = false;
//     };
//   }, [user?.userId]);

//   const isMemberActive = (member) =>
//     member.activationStatus
//       ? member.activationStatus === "Active"
//       : Number(member.topUpAmount || 0) > 0 ||
//         Number(member.autoCompoundAmount || 0) > 0;

//   const getMemberAmount = (member) =>
//     Number(member.topUpAmount || 0) + Number(member.autoCompoundAmount || 0);

//   const handleLeaderActivation = async () => {
//     if (!isLeader || !confirmMember?.userId || activatingMemberId) return;

//     const memberId = String(confirmMember.userId);
//     try {
//       setActivatingMemberId(memberId);
//       setActionMessage("");
//       setActionError("");
//       const response = await api.post("/package/leader-activate-direct", { memberId });

//       if (!response.data?.success) {
//         throw new Error(response.data?.message || "Member activation failed.");
//       }

//       setConfirmMember(null);
//       setActionMessage(response.data?.message || `Member ${memberId} activated successfully.`);
//       await fetchDirectTeam();
//     } catch (err) {
//       console.error("Leader direct activation error:", err);
//       setActionError(
//         err.response?.data?.message || err.message || "Unable to activate this member. Please try again."
//       );
//     } finally {
//       setActivatingMemberId("");
//     }
//   };

//   const activeCount = useMemo(
//     () => team.filter((member) => isMemberActive(member)).length,
//     [team]
//   );
//   const inactiveCount = team.length - activeCount;

//   const filtered = useMemo(() => {
//     const term = search.trim().toLowerCase();
//     if (!term) return team;
//     return team.filter((member) =>
//       [member.userId, member.name, member.mobile].some((value) =>
//         String(value ?? "").toLowerCase().includes(term)
//       )
//     );
//   }, [team, search]);

//   useEffect(() => {
//     setCurrentPage(1);
//   }, [search, entriesPerPage]);

//   const totalPages = Math.max(1, Math.ceil(filtered.length / entriesPerPage));
//   const safePage = Math.min(currentPage, totalPages);
//   const indexOfFirst = (safePage - 1) * entriesPerPage;
//   const indexOfLast = Math.min(indexOfFirst + entriesPerPage, filtered.length);
//   const currentItems = filtered.slice(indexOfFirst, indexOfLast);

//   useEffect(() => {
//     if (currentPage !== safePage) setCurrentPage(safePage);
//   }, [currentPage, safePage]);

//   const pageNumbers = [];
//   const startPage = Math.max(1, safePage - 2);
//   const endPage = Math.min(totalPages, startPage + 4);
//   for (let page = Math.max(1, endPage - 4); page <= endPage; page += 1) {
//     pageNumbers.push(page);
//   }

//   return (
//     <main className="relative min-h-screen w-full overflow-hidden bg-[#080914] px-3 pb-10 pt-5 font-sans text-white sm:px-5 sm:pt-7 lg:px-8">
//       <div className="pointer-events-none fixed inset-0 overflow-hidden">
//         <div className="absolute -left-40 top-24 h-96 w-96 rounded-full bg-violet-600/[0.09] blur-[125px]" />
//         <div className="absolute -right-40 top-[38%] h-[30rem] w-[30rem] rounded-full bg-cyan-500/[0.065] blur-[135px]" />
//       </div>

//       <div className="relative mx-auto w-full max-w-7xl">
//         {/* Compact heading instead of a large hero panel */}
       
 

//         <section className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0e1120]/95 shadow-[0_22px_60px_rgba(0,0,0,.24)]">
//           <div className="flex flex-col gap-3 border-b border-white/[0.07] p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
//             <div className="flex items-center gap-3">
//               <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-300/15 bg-violet-300/[0.08] text-violet-200">
//                 <UserPlus size={18} />
//               </span>
//               <div>
//                 <h2 className="text-sm font-semibold text-white">Member Directory</h2>
//                 <p className="mt-0.5 text-[10px] text-slate-500">Search and review your direct referrals</p>
//               </div>
//             </div>

//             <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center lg:w-auto">
//               <label className="flex items-center gap-2 text-[10px] text-slate-500">
//                 <span className="whitespace-nowrap">Rows</span>
//                 <select
//                   value={entriesPerPage}
//                   onChange={(event) => setEntriesPerPage(Number(event.target.value))}
//                   className="h-10 rounded-xl border border-white/10 bg-[#090b16] px-3 text-xs font-semibold text-slate-200 outline-none focus:border-violet-300/35"
//                 >
//                   {[10, 25, 50, 100].map((value) => (
//                     <option key={value} value={value}>{value} rows</option>
//                   ))}
//                 </select>
//               </label>
//               <label className="relative block min-w-0 sm:w-72">
//                 <span className="sr-only">Search direct team</span>
//                 <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
//                 <input
//                   type="search"
//                   value={search}
//                   onChange={(event) => setSearch(event.target.value)}
//                   placeholder="Search ID, name or mobile..."
//                   className="h-10 w-full rounded-xl border border-white/10 bg-[#090b16] pl-10 pr-3 text-xs text-white outline-none transition placeholder:text-slate-600 focus:border-violet-300/40 focus:ring-2 focus:ring-violet-400/10"
//                 />
//               </label>
//             </div>
//           </div>

//           <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.055] bg-black/10 px-4 py-3 sm:px-5">
//             <p className="text-[10px] text-slate-500">
//               Showing <span className="font-semibold text-slate-200">{filtered.length ? indexOfFirst + 1 : 0}–{indexOfLast}</span> of{" "}
//               <span className="font-semibold text-slate-200">{filtered.length}</span> members
//             </p>
//             <span className="text-[9px] font-semibold uppercase tracking-[0.14em] text-cyan-300/70">
//               {activeCount.toLocaleString("en-IN")} active · {inactiveCount.toLocaleString("en-IN")} inactive
//             </span>
//           </div>

//           {(actionMessage || actionError) && (
//             <div className={`mx-4 mt-4 rounded-xl border px-4 py-3 text-xs sm:mx-5 ${
//               actionError
//                 ? "border-rose-300/15 bg-rose-400/[0.07] text-rose-200"
//                 : "border-emerald-300/15 bg-emerald-400/[0.07] text-emerald-200"
//             }`}>
//               {actionError || actionMessage}
//             </div>
//           )}

//           {error && (
//             <div className="m-4 rounded-xl border border-rose-300/15 bg-rose-400/[0.07] px-4 py-3 text-xs text-rose-200 sm:m-5">
//               {error}
//             </div>
//           )}

//           {/* Desktop table */}
//           <div className="overflow-x-auto">
//             <table className="w-full min-w-[850px] border-collapse text-left">
//               <thead>
//                 <tr className="border-b border-white/[0.07] bg-white/[0.025] text-[9px] font-bold uppercase tracking-[0.16em] text-slate-500">
//                   <th className="px-5 py-4">#</th>
//                   <th className="px-5 py-4">Member ID</th>
//                   <th className="px-5 py-4">Name</th>
//                   <th className="px-5 py-4">Mobile</th>
//                   <th className="px-5 py-4">Amount</th>
//                   <th className="px-5 py-4">Status</th>
//                   <th className="px-5 py-4">Activation date</th>
//                   {isLeader && <th className="px-5 py-4">Action</th>}
//                 </tr>
//               </thead>
//               <tbody className="divide-y divide-white/[0.055]">
//                 {loading ? (
//                   <tr>
//                     <td colSpan={isLeader ? 8 : 7} className="px-5 py-16 text-center">
//                       <span className="mx-auto mb-3 block h-7 w-7 animate-spin rounded-full border-2 border-violet-300/20 border-t-cyan-300" />
//                       <span className="text-xs text-slate-400">Loading direct team...</span>
//                     </td>
//                   </tr>
//                 ) : currentItems.length === 0 ? (
//                   <tr>
//                     <td colSpan={isLeader ? 8 : 7} className="px-5 py-16 text-center">
//                       <Users size={24} className="mx-auto mb-3 text-slate-600" />
//                       <p className="text-sm font-semibold text-slate-300">No matching members found</p>
//                       <p className="mt-1 text-xs text-slate-500">Try another search term.</p>
//                     </td>
//                   </tr>
//                 ) : currentItems.map((member, index) => {
//                   const active = isMemberActive(member);
//                   return (
//                     <tr key={member._id || member.userId || index} className="transition-colors hover:bg-violet-300/[0.025]">
//                       <td className="px-5 py-4 text-xs tabular-nums text-slate-600">{indexOfFirst + index + 1}</td>
//                       <td className="px-5 py-4 font-mono text-xs font-semibold text-violet-100">{member.userId || "—"}</td>
//                       <td className="px-5 py-4 text-xs font-medium text-slate-200">{member.name || "—"}</td>
//                       <td className="px-5 py-4">
//                         {member.mobile ? (
//                           <div className="flex items-center gap-2.5">
//                             <span className="text-xs text-slate-300">{member.mobile}</span>
//                             <a
//                               href={`tel:${member.mobile}`}
//                               title={`Call ${member.mobile}`}
//                               aria-label={`Call ${member.mobile}`}
//                               className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-300/20 bg-emerald-300/[0.07] text-emerald-300 transition hover:bg-emerald-300/[0.14]"
//                             >
//                               <Phone size={14} />
//                             </a>
//                           </div>
//                         ) : <span className="text-xs text-slate-600">—</span>}
//                       </td>
//                       <td className="px-5 py-4 text-xs font-semibold tabular-nums text-cyan-200">
//                         {formatAmount(active ? getMemberAmount(member) : 0)}
//                       </td>
//                       <td className="px-5 py-4"><StatusBadge active={active} /></td>
//                       <td className="px-5 py-4 text-xs text-slate-400">{active ? formatDate(member.createdAt) : "—"}</td>
//                       {isLeader && (
//                         <td className="px-5 py-4">
//                           {!active ? (
//                             <button
//                               type="button"
//                               onClick={() => {
//                                 setActionMessage("");
//                                 setActionError("");
//                                 setConfirmMember(member);
//                               }}
//                               disabled={Boolean(activatingMemberId)}
//                               className="inline-flex items-center gap-2 rounded-lg border border-cyan-300/25 bg-cyan-300/[0.09] px-3 py-2 text-[10px] font-bold text-cyan-200 transition hover:border-cyan-200/50 hover:bg-cyan-300/[0.16] disabled:cursor-not-allowed disabled:opacity-50"
//                             >
//                               <ShieldCheck size={13} /> Activate
//                             </button>
//                           ) : (
//                             <span className="text-[10px] font-semibold text-emerald-300">Already activated</span>
//                           )}
//                         </td>
//                       )}
//                     </tr>
//                   );
//                 })}
//               </tbody>
//             </table>
//           </div>

//           {/* Pagination */}
//           {!loading && filtered.length > 0 && (
//             <footer className="flex flex-col gap-3 border-t border-white/[0.07] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
//               <p className="text-[10px] text-slate-500">
//                 Showing <span className="font-semibold text-slate-200">{indexOfFirst + 1}–{indexOfLast}</span> of{" "}
//                 <span className="font-semibold text-slate-200">{filtered.length}</span> members
//               </p>
//               <div className="flex flex-wrap items-center justify-between gap-1.5 sm:justify-end">
//                 <button
//                   type="button"
//                   onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
//                   disabled={safePage === 1}
//                   className="inline-flex h-9 items-center gap-1 rounded-lg border border-white/10 px-3 text-[10px] font-semibold text-slate-300 transition hover:border-violet-300/30 hover:bg-violet-300/[0.06] disabled:cursor-not-allowed disabled:opacity-30"
//                 >
//                   <ChevronLeft size={14} /> Previous
//                 </button>
//                 {pageNumbers.map((page, index) => (
//                   <React.Fragment key={page}>
//                     {index > 0 && page - pageNumbers[index - 1] > 1 && (
//                       <span className="px-1 text-xs text-slate-600">…</span>
//                     )}
//                     <button
//                       type="button"
//                       onClick={() => setCurrentPage(page)}
//                       aria-current={safePage === page ? "page" : undefined}
//                       className={`h-9 min-w-9 rounded-lg border px-2 text-[10px] font-bold transition ${
//                         safePage === page
//                           ? "border-violet-300/30 bg-violet-300/10 text-violet-100"
//                           : "border-white/[0.07] text-slate-400 hover:border-cyan-300/25 hover:text-cyan-100"
//                       }`}
//                     >
//                       {page}
//                     </button>
//                   </React.Fragment>
//                 ))}
//                 <button
//                   type="button"
//                   onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
//                   disabled={safePage === totalPages}
//                   className="inline-flex h-9 items-center gap-1 rounded-lg border border-white/10 px-3 text-[10px] font-semibold text-slate-300 transition hover:border-cyan-300/30 hover:bg-cyan-300/[0.06] disabled:cursor-not-allowed disabled:opacity-30"
//                 >
//                   Next <ChevronRight size={14} />
//                 </button>
//               </div>
//             </footer>
//           )}
//         </section>
//       </div>

//       {isLeader && confirmMember && (
//         <div
//           className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 py-6 backdrop-blur-sm"
//           role="dialog"
//           aria-modal="true"
//           aria-labelledby="leader-activation-title"
//         >
//           <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#111426] p-5 shadow-2xl sm:p-6">
//             <div className="flex items-start gap-3">
//               <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-300/20 bg-cyan-300/10 text-cyan-200">
//                 <ShieldCheck size={21} />
//               </span>
//               <div className="min-w-0">
//                 <h3 id="leader-activation-title" className="text-base font-bold text-white">Confirm activation</h3>
                
//               </div>
//             </div>

//             <div className="mt-5 rounded-xl border border-white/[0.08] bg-white/[0.035] p-4">
//               <p className="text-[9px] font-bold uppercase tracking-[0.15em] text-slate-500">Member ID</p>
//               <p className="mt-1 font-mono text-lg font-bold text-violet-100">{confirmMember.userId}</p>
//               <p className="mt-1 text-xs text-slate-400">{confirmMember.name || "Direct Team member"}</p>
//             </div>
 
//             <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
//               <button
//                 type="button"
//                 onClick={() => setConfirmMember(null)}
//                 disabled={Boolean(activatingMemberId)}
//                 className="rounded-xl border border-white/10 px-4 py-2.5 text-xs font-semibold text-slate-300 transition hover:bg-white/[0.05] disabled:opacity-50"
//               >Cancel</button>
//               <button
//                 type="button"
//                 onClick={handleLeaderActivation}
//                 disabled={Boolean(activatingMemberId)}
//                 className="inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-300/25 bg-cyan-300/10 px-4 py-2.5 text-xs font-bold text-cyan-200 transition hover:bg-cyan-300/[0.17] disabled:cursor-not-allowed disabled:opacity-60"
//               >
//                 {activatingMemberId ? <><Loader2 size={14} className="animate-spin" /> Activating...</> : "Confirm Activation"}
//               </button>
//             </div>
//           </div>
//         </div>
//       )}
//     </main>
//   );
// };

// export default DirectTeamPage;


import React, { useEffect, useMemo, useState } from "react";
import api from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import SuccessModal from "../../components/modals/SuccessModal";
import {
  Users,
  UserRoundCheck,
  UserRoundX,
  Search,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  RefreshCw,
  Phone,
  UserRound,
  UserPlus,
  ShieldCheck,
  Loader2,
} from "lucide-react";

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

const formatAmount = (amount) => {
  const value = Number(amount);
  return `$${(Number.isFinite(value) ? value : 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

const SummaryCard = ({ icon: Icon, label, value, detail, tone = "violet" }) => {
  const tones = {
    violet: {
      shell: "border-violet-300/15 bg-violet-300/[0.055]",
      icon: "border-violet-300/20 bg-violet-300/10 text-violet-200",
      value: "text-violet-100",
    },
    cyan: {
      shell: "border-cyan-300/15 bg-cyan-300/[0.045]",
      icon: "border-cyan-300/20 bg-cyan-300/10 text-cyan-200",
      value: "text-cyan-100",
    },
    slate: {
      shell: "border-white/[0.09] bg-white/[0.035]",
      icon: "border-white/10 bg-white/[0.06] text-slate-300",
      value: "text-white",
    },
  };
  const style = tones[tone] || tones.violet;

  return (
    <div className={`relative overflow-hidden rounded-2xl border p-4 sm:p-5 ${style.shell}`}>
      <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/[0.035] blur-2xl" />
      <div className="relative flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-slate-400">{label}</p>
          <p className={`mt-2 text-3xl font-bold tabular-nums ${style.value}`}>{value}</p>
          <p className="mt-1 text-[11px] text-slate-500">{detail}</p>
        </div>
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${style.icon}`}>
          <Icon size={20} strokeWidth={1.9} />
        </span>
      </div>
    </div>
  );
};

const StatusBadge = ({ active }) => (
  <span
    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.13em] ${
      active
        ? "border-emerald-300/20 bg-emerald-300/[0.08] text-emerald-300"
        : "border-amber-300/20 bg-amber-300/[0.07] text-amber-200"
    }`}
  >
    <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-emerald-300" : "bg-amber-200"}`} />
    {active ? "Active" : "Inactive"}
  </span>
);

const DirectTeamPage = () => {
  const { user } = useAuth();
  const [team, setTeam] = useState([]);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [entriesPerPage, setEntriesPerPage] = useState(10);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmMember, setConfirmMember] = useState(null);
  const [activatingMemberId, setActivatingMemberId] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [activationSuccess, setActivationSuccess] = useState(null);
  const isLeader = String(user?.role || "").toLowerCase() === "leader";

  const fetchDirectTeam = async () => {
    if (!user?.userId) {
      setTeam([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");
      const res = await api.get(
        `/user/direct-team/${encodeURIComponent(user.userId)}?t=${Date.now()}`
      );
      const teamData = Array.isArray(res.data?.team) ? res.data.team : [];
      setTeam(teamData);
      return teamData;
    } catch (err) {
      console.error("Error fetching direct team:", err);
      setTeam([]);
      setError("Unable to load your direct team. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;

    const loadTeam = async () => {
      if (!user?.userId) {
        if (isMounted) {
          setTeam([]);
          setLoading(false);
        }
        return;
      }

      try {
        if (isMounted) {
          setLoading(true);
          setError("");
        }
        const res = await api.get(
          `/user/direct-team/${encodeURIComponent(user.userId)}?t=${Date.now()}`
        );
        const teamData = Array.isArray(res.data?.team) ? res.data.team : [];
        if (isMounted) setTeam(teamData);
      } catch (err) {
        console.error("Error fetching direct team:", err);
        if (isMounted) {
          setTeam([]);
          setError("Unable to load your direct team. Please try again.");
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadTeam();
    return () => {
      isMounted = false;
    };
  }, [user?.userId]);

  const isMemberActive = (member) =>
    member.activationStatus
      ? member.activationStatus === "Active"
      : Number(member.topUpAmount || 0) > 0 ||
        Number(member.autoCompoundAmount || 0) > 0;

  const getMemberAmount = (member) =>
    Number(member.topUpAmount || 0) + Number(member.autoCompoundAmount || 0);

  const handleLeaderActivation = async () => {
    if (!isLeader || !confirmMember?.userId || activatingMemberId) return;

    const memberId = String(confirmMember.userId);
    try {
      setActivatingMemberId(memberId);
      setActionMessage("");
      setActionError("");
      const response = await api.post("/package/leader-activate-direct", { memberId });

      if (!response.data?.success) {
        throw new Error(response.data?.message || "Member activation failed.");
      }

      // Refresh the direct-team record after activation so the popup can use
      // the newly saved package amount, not the pre-activation (often zero) value.
      const activatedMember = confirmMember;
      const refreshedTeam = await fetchDirectTeam();
      const refreshedMember = Array.isArray(refreshedTeam)
        ? refreshedTeam.find((item) => String(item.userId) === memberId)
        : null;

      const amountCandidates = [
        response.data?.packageAmount,
        response.data?.activationAmount,
        response.data?.amount,
        response.data?.data?.packageAmount,
        response.data?.data?.activationAmount,
        response.data?.data?.amount,
        response.data?.package?.amount,
        response.data?.activation?.packageAmount,
        response.data?.member?.topUpAmount,
        response.data?.user?.topUpAmount,
        refreshedMember?.packageAmount,
        refreshedMember?.topUpAmount,
        refreshedMember?.autoCompoundAmount,
        activatedMember?.packageAmount,
        activatedMember?.topUpAmount,
        activatedMember?.autoCompoundAmount,
      ];
      const rawAmount = amountCandidates.find(
        (value) => value !== undefined && value !== null && value !== "" && Number.isFinite(Number(value)) && Number(value) > 0
      );
      const activationAmount = rawAmount === undefined ? null : Number(rawAmount);

      setConfirmMember(null);
      setActionMessage(response.data?.message || `Member ${memberId} activated successfully.`);
      setActivationSuccess({
        userId: memberId,
        userName: refreshedMember?.name || activatedMember?.name || "",
        amount: activationAmount,
      });
    } catch (err) {
      console.error("Leader direct activation error:", err);
      setActionError(
        err.response?.data?.message || err.message || "Unable to activate this member. Please try again."
      );
    } finally {
      setActivatingMemberId("");
    }
  };

  const activeCount = useMemo(
    () => team.filter((member) => isMemberActive(member)).length,
    [team]
  );
  const inactiveCount = team.length - activeCount;

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return team;
    return team.filter((member) =>
      [member.userId, member.name, member.mobile].some((value) =>
        String(value ?? "").toLowerCase().includes(term)
      )
    );
  }, [team, search]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, entriesPerPage]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / entriesPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const indexOfFirst = (safePage - 1) * entriesPerPage;
  const indexOfLast = Math.min(indexOfFirst + entriesPerPage, filtered.length);
  const currentItems = filtered.slice(indexOfFirst, indexOfLast);

  useEffect(() => {
    if (currentPage !== safePage) setCurrentPage(safePage);
  }, [currentPage, safePage]);

  const pageNumbers = [];
  const startPage = Math.max(1, safePage - 2);
  const endPage = Math.min(totalPages, startPage + 4);
  for (let page = Math.max(1, endPage - 4); page <= endPage; page += 1) {
    pageNumbers.push(page);
  }

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-[#080914] px-3 pb-10 pt-5 font-sans text-white sm:px-5 sm:pt-7 lg:px-8">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 top-24 h-96 w-96 rounded-full bg-violet-600/[0.09] blur-[125px]" />
        <div className="absolute -right-40 top-[38%] h-[30rem] w-[30rem] rounded-full bg-cyan-500/[0.065] blur-[135px]" />
      </div>

      <div className="relative mx-auto w-full max-w-7xl">
        {/* Compact heading instead of a large hero panel */}
       
 

        <section className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0e1120]/95 shadow-[0_22px_60px_rgba(0,0,0,.24)]">
          <div className="flex flex-col gap-3 border-b border-white/[0.07] p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-300/15 bg-violet-300/[0.08] text-violet-200">
                <UserPlus size={18} />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-white">Member Directory</h2>
                <p className="mt-0.5 text-[10px] text-slate-500">Search and review your direct referrals</p>
              </div>
            </div>

            <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center lg:w-auto">
              <label className="flex items-center gap-2 text-[10px] text-slate-500">
                <span className="whitespace-nowrap">Rows</span>
                <select
                  value={entriesPerPage}
                  onChange={(event) => setEntriesPerPage(Number(event.target.value))}
                  className="h-10 rounded-xl border border-white/10 bg-[#090b16] px-3 text-xs font-semibold text-slate-200 outline-none focus:border-violet-300/35"
                >
                  {[10, 25, 50, 100].map((value) => (
                    <option key={value} value={value}>{value} rows</option>
                  ))}
                </select>
              </label>
              <label className="relative block min-w-0 sm:w-72">
                <span className="sr-only">Search direct team</span>
                <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search ID, name or mobile..."
                  className="h-10 w-full rounded-xl border border-white/10 bg-[#090b16] pl-10 pr-3 text-xs text-white outline-none transition placeholder:text-slate-600 focus:border-violet-300/40 focus:ring-2 focus:ring-violet-400/10"
                />
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.055] bg-black/10 px-4 py-3 sm:px-5">
            <p className="text-[10px] text-slate-500">
              Showing <span className="font-semibold text-slate-200">{filtered.length ? indexOfFirst + 1 : 0}–{indexOfLast}</span> of{" "}
              <span className="font-semibold text-slate-200">{filtered.length}</span> members
            </p>
            <span className="text-[9px] font-semibold uppercase tracking-[0.14em] text-cyan-300/70">
              {activeCount.toLocaleString("en-IN")} active · {inactiveCount.toLocaleString("en-IN")} inactive
            </span>
          </div>

          {(actionMessage || actionError) && (
            <div className={`mx-4 mt-4 rounded-xl border px-4 py-3 text-xs sm:mx-5 ${
              actionError
                ? "border-rose-300/15 bg-rose-400/[0.07] text-rose-200"
                : "border-emerald-300/15 bg-emerald-400/[0.07] text-emerald-200"
            }`}>
              {actionError || actionMessage}
            </div>
          )}

          {error && (
            <div className="m-4 rounded-xl border border-rose-300/15 bg-rose-400/[0.07] px-4 py-3 text-xs text-rose-200 sm:m-5">
              {error}
            </div>
          )}

          {/* Desktop table */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] border-collapse text-left">
              <thead>
                <tr className="border-b border-white/[0.07] bg-white/[0.025] text-[9px] font-bold uppercase tracking-[0.16em] text-slate-500">
                  <th className="px-5 py-4">#</th>
                  <th className="px-5 py-4">Member ID</th>
                  <th className="px-5 py-4">Name</th>
                  <th className="px-5 py-4">Mobile</th>
                  <th className="px-5 py-4">Amount</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Activation date</th>
                  {isLeader && <th className="px-5 py-4">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.055]">
                {loading ? (
                  <tr>
                    <td colSpan={isLeader ? 8 : 7} className="px-5 py-16 text-center">
                      <span className="mx-auto mb-3 block h-7 w-7 animate-spin rounded-full border-2 border-violet-300/20 border-t-cyan-300" />
                      <span className="text-xs text-slate-400">Loading direct team...</span>
                    </td>
                  </tr>
                ) : currentItems.length === 0 ? (
                  <tr>
                    <td colSpan={isLeader ? 8 : 7} className="px-5 py-16 text-center">
                      <Users size={24} className="mx-auto mb-3 text-slate-600" />
                      <p className="text-sm font-semibold text-slate-300">No matching members found</p>
                      <p className="mt-1 text-xs text-slate-500">Try another search term.</p>
                    </td>
                  </tr>
                ) : currentItems.map((member, index) => {
                  const active = isMemberActive(member);
                  return (
                    <tr key={member._id || member.userId || index} className="transition-colors hover:bg-violet-300/[0.025]">
                      <td className="px-5 py-4 text-xs tabular-nums text-slate-600">{indexOfFirst + index + 1}</td>
                      <td className="px-5 py-4 font-mono text-xs font-semibold text-violet-100">{member.userId || "—"}</td>
                      <td className="px-5 py-4 text-xs font-medium text-slate-200">{member.name || "—"}</td>
                      <td className="px-5 py-4">
                        {member.mobile ? (
                          <div className="flex items-center gap-2.5">
                            <span className="text-xs text-slate-300">{member.mobile}</span>
                            <a
                              href={`tel:${member.mobile}`}
                              title={`Call ${member.mobile}`}
                              aria-label={`Call ${member.mobile}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-300/20 bg-emerald-300/[0.07] text-emerald-300 transition hover:bg-emerald-300/[0.14]"
                            >
                              <Phone size={14} />
                            </a>
                          </div>
                        ) : <span className="text-xs text-slate-600">—</span>}
                      </td>
                      <td className="px-5 py-4 text-xs font-semibold tabular-nums text-cyan-200">
                        {formatAmount(active ? getMemberAmount(member) : 0)}
                      </td>
                      <td className="px-5 py-4"><StatusBadge active={active} /></td>
                      <td className="px-5 py-4 text-xs text-slate-400">{active ? formatDate(member.createdAt) : "—"}</td>
                      {isLeader && (
                        <td className="px-5 py-4">
                          {!active ? (
                            <button
                              type="button"
                              onClick={() => {
                                setActionMessage("");
                                setActionError("");
                                setConfirmMember(member);
                              }}
                              disabled={Boolean(activatingMemberId)}
                              className="inline-flex items-center gap-2 rounded-lg border border-cyan-300/25 bg-cyan-300/[0.09] px-3 py-2 text-[10px] font-bold text-cyan-200 transition hover:border-cyan-200/50 hover:bg-cyan-300/[0.16] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <ShieldCheck size={13} /> Activate
                            </button>
                          ) : (
                            <span className="text-[10px] font-semibold text-emerald-300">Already activated</span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {!loading && filtered.length > 0 && (
            <footer className="flex flex-col gap-3 border-t border-white/[0.07] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <p className="text-[10px] text-slate-500">
                Showing <span className="font-semibold text-slate-200">{indexOfFirst + 1}–{indexOfLast}</span> of{" "}
                <span className="font-semibold text-slate-200">{filtered.length}</span> members
              </p>
              <div className="flex flex-wrap items-center justify-between gap-1.5 sm:justify-end">
                <button
                  type="button"
                  onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                  disabled={safePage === 1}
                  className="inline-flex h-9 items-center gap-1 rounded-lg border border-white/10 px-3 text-[10px] font-semibold text-slate-300 transition hover:border-violet-300/30 hover:bg-violet-300/[0.06] disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <ChevronLeft size={14} /> Previous
                </button>
                {pageNumbers.map((page, index) => (
                  <React.Fragment key={page}>
                    {index > 0 && page - pageNumbers[index - 1] > 1 && (
                      <span className="px-1 text-xs text-slate-600">…</span>
                    )}
                    <button
                      type="button"
                      onClick={() => setCurrentPage(page)}
                      aria-current={safePage === page ? "page" : undefined}
                      className={`h-9 min-w-9 rounded-lg border px-2 text-[10px] font-bold transition ${
                        safePage === page
                          ? "border-violet-300/30 bg-violet-300/10 text-violet-100"
                          : "border-white/[0.07] text-slate-400 hover:border-cyan-300/25 hover:text-cyan-100"
                      }`}
                    >
                      {page}
                    </button>
                  </React.Fragment>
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

      {isLeader && confirmMember && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 py-6 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="leader-activation-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#111426] p-5 shadow-2xl sm:p-6">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-300/20 bg-cyan-300/10 text-cyan-200">
                <ShieldCheck size={21} />
              </span>
              <div className="min-w-0">
                <h3 id="leader-activation-title" className="text-base font-bold text-white">Confirm activation</h3>
                
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-white/[0.08] bg-white/[0.035] p-4">
              <p className="text-[9px] font-bold uppercase tracking-[0.15em] text-slate-500">Member ID</p>
              <p className="mt-1 font-mono text-lg font-bold text-violet-100">{confirmMember.userId}</p>
              <p className="mt-1 text-xs text-slate-400">{confirmMember.name || "Direct Team member"}</p>
            </div>
 
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setConfirmMember(null)}
                disabled={Boolean(activatingMemberId)}
                className="rounded-xl border border-white/10 px-4 py-2.5 text-xs font-semibold text-slate-300 transition hover:bg-white/[0.05] disabled:opacity-50"
              >Cancel</button>
              <button
                type="button"
                onClick={handleLeaderActivation}
                disabled={Boolean(activatingMemberId)}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-300/25 bg-cyan-300/10 px-4 py-2.5 text-xs font-bold text-cyan-200 transition hover:bg-cyan-300/[0.17] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {activatingMemberId ? <><Loader2 size={14} className="animate-spin" /> Activating...</> : "Confirm Activation"}
              </button>
            </div>
          </div>
        </div>
      )}

      <SuccessModal
        isOpen={Boolean(activationSuccess)}
        onClose={() => setActivationSuccess(null)}
        type="topup"
        userId={activationSuccess?.userId || ""}
        userName={activationSuccess?.userName || ""}
        amount={activationSuccess?.amount || 0}
      />
    </main>
  );
};

export default DirectTeamPage;
