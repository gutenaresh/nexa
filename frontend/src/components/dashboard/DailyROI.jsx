
// import React, { useCallback, useEffect, useState } from "react";
// import api from "../../api/axios";
// import { Link } from "react-router-dom";
// import { useAuth } from "../../context/AuthContext";
// import {
//   CheckCircle2,
//   Lock,
//   UserPlus,
//   ArrowRight,
//   Package,
//   Globe2,
//   RefreshCw
// } from "lucide-react";

// // =====================================================
// // GLOBAL LEVEL CONFIGURATION
// // globalTeam = additional team required at that level
// // =====================================================
// const GLOBAL_LEVELS = [
//   { level: 1, requiredDirects: 1, globalTeam: 10, income: 10, daily: 1.00, days: 10 },
//   { level: 2, requiredDirects: 1, globalTeam: 20, income: 15, daily: 1.50, days: 10 },
//   { level: 3, requiredDirects: 1, globalTeam: 40, income: 25, daily: 2.50, days: 10 },
//   { level: 4, requiredDirects: 1, globalTeam: 80, income: 50, daily: 2.50, days: 20 },
//   { level: 5, requiredDirects: 1, globalTeam: 160, income: 80, daily: 4.00, days: 20 },
//   { level: 6, requiredDirects: 2, globalTeam: 320, income: 150, daily: 5.00, days: 30 },
//   { level: 7, requiredDirects: 2, globalTeam: 520, income: 200, daily: 6.66, days: 30 },
//   { level: 8, requiredDirects: 2, globalTeam: 820, income: 350, daily: 8.75, days: 40 },
//   { level: 9, requiredDirects: 2, globalTeam: 1120, income: 550, daily: 11.00, days: 50 },
//   { level: 10, requiredDirects: 2, globalTeam: 1420, income: 800, daily: 16.00, days: 50 },
//   { level: 11, requiredDirects: 2, globalTeam: 1820, income: 1100, daily: 22.00, days: 50 },
//   { level: 12, requiredDirects: 2, globalTeam: 2220, income: 1400, daily: 23.33, days: 60 },
//   { level: 13, requiredDirects: 2, globalTeam: 2620, income: 1600, daily: 26.66, days: 60 },
//   { level: 14, requiredDirects: 2, globalTeam: 2920, income: 1900, daily: 31.66, days: 60 },
//   { level: 15, requiredDirects: 2, globalTeam: 3320, income: 2100, daily: 35.00, days: 60 },
//   { level: 16, requiredDirects: 2, globalTeam: 3820, income: 2500, daily: 41.66, days: 60 },
//   { level: 17, requiredDirects: 2, globalTeam: 4220, income: 3000, daily: 46.15, days: 65 },
//   { level: 18, requiredDirects: 2, globalTeam: 4720, income: 3500, daily: 53.84, days: 65 },
//   { level: 19, requiredDirects: 2, globalTeam: 5320, income: 4000, daily: 61.53, days: 65 },
//   { level: 20, requiredDirects: 2, globalTeam: 6000, income: 5000, daily: 71.42, days: 70 }
// ];

// const money = (amount) =>
//   Number(amount || 0).toLocaleString("en-US", {
//     minimumFractionDigits: 0,
//     maximumFractionDigits: 2
//   });

// // =====================================================
// // CUMULATIVE GLOBAL TEAM
// // 10 + 20 + 40 = 70
// // =====================================================
// const getCumulativeTeam = (levelIndex) => {
//   return GLOBAL_LEVELS
//     .slice(0, levelIndex + 1)
//     .reduce((total, item) => total + item.globalTeam, 0);
// };

// // requiredDirects is the ADDITIONAL direct requirement for that level.
// // Cumulative total shown in the table:
// // Level 1 = 1, Level 2 = 2, Level 3 = 3, Level 4 = 4, Level 5 = 5.
// // From Level 6 onward, each new level adds 2 more qualifying directs.
// const getCumulativeDirects = (levelIndex) =>
//   GLOBAL_LEVELS
//     .slice(0, levelIndex + 1)
//     .reduce((total, item) => total + Number(item.requiredDirects || 0), 0);

// const DailyROI = () => {
//   const { user, token } = useAuth();

//   const [directCount, setDirectCount] = useState(0);
//   const [globalTeamCount, setGlobalTeamCount] = useState(0);

//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState("");

//   // =====================================================
//   // FETCH ACTIVE $31 DIRECT + GLOBAL TEAM COUNTS
//   // =====================================================
//   const fetchLevelProgress = useCallback(async () => {
//     if (!token || !user?.userId) {
//       setLoading(false);
//       return;
//     }

//     try {
//       setLoading(true);
//       setError("");

//       const response = await api.get(
//         "/community/global-level-progress",
//         {
//           headers: {
//             Authorization: `Bearer ${token}`
//           },
//           params: {
//             t: Date.now()
//           }
//         }
//       );

//       const data = response.data;

//       if (!data?.success) {
//         throw new Error(
//           data?.message || "Unable to load level progress"
//         );
//       }

//       setDirectCount(Number(data.directCount) || 0);
//       setGlobalTeamCount(Number(data.globalTeamCount) || 0);

//     } catch (err) {
//       console.error(
//         "Global level progress error:",
//         err.response?.data || err.message
//       );

//       setError(
//         err.response?.data?.message ||
//         err.message ||
//         "Failed to load level progress"
//       );
//     } finally {
//       setLoading(false);
//     }
//   }, [token, user?.userId]);

//   useEffect(() => {
//     fetchLevelProgress();
//   }, [fetchLevelProgress]);

//   // =====================================================
//   // ACHIEVED LEVELS
//   // Both direct and cumulative team conditions required
//   // =====================================================
//   const achievedLevels = GLOBAL_LEVELS.filter(
//     (level, index) => {
//       const cumulativeRequired = getCumulativeTeam(index);
//       const cumulativeDirectRequired = getCumulativeDirects(index);

//       return (
//         directCount >= cumulativeDirectRequired &&
//         globalTeamCount >= cumulativeRequired
//       );
//     }
//   ).length;

//   return (
//     <main className="relative w-full overflow-hidden rounded-2xl border border-violet-400/20 bg-[#0d1020] p-3 text-white shadow-[0_18px_55px_rgba(0,0,0,.28)] sm:rounded-3xl sm:p-5">

//       <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_5%_0%,rgba(139,92,246,0.14),transparent_32%),radial-gradient(circle_at_100%_100%,rgba(34,211,238,0.10),transparent_35%)]" />

//       <div className="relative z-10">

//         {/* HEADER */}
//         <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
//           <div>
//             <h2 className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">
//               Global Level Income
//             </h2>
//             <p className="mt-1 text-xs text-slate-400 sm:text-sm">
//               Active $31 package qualification
//             </p>
//           </div>

//           <div className="flex items-center gap-2">
//             <button
//               type="button"
//               onClick={fetchLevelProgress}
//               disabled={loading}
//               className="inline-flex items-center gap-1.5 rounded-xl border border-violet-300/20 bg-violet-400/10 px-3 py-2 text-xs font-semibold text-violet-100 transition hover:bg-violet-400/20 disabled:opacity-50"
//             >
//               <RefreshCw
//                 size={14}
//                 className={loading ? "animate-spin" : ""}
//               />
//               Refresh
//             </button>

//             <Link
//               to="/global-team"
//               className="inline-flex items-center gap-1 rounded-xl bg-cyan-400/10 px-3 py-2 text-xs font-bold text-cyan-200 hover:bg-cyan-400/20"
//             >
//               Global Team
//               <ArrowRight size={14} />
//             </Link>
//           </div>
//         </div>

//         {/* PACKAGE BANNER */}
//         <Link
//           to="/packages"
//           className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-violet-400/25 bg-gradient-to-r from-[#211b42] via-[#171a30] to-[#102333] px-3 py-3 transition hover:border-violet-300/50 sm:px-4"
//         >
//           <div className="flex min-w-0 items-center gap-2.5">
//             <Package className="shrink-0 text-violet-300" size={21} />
//             <div>
//               <p className="text-sm font-bold text-violet-100">
//                 $31 Active Package
//               </p>
//               <p className="text-[10px] text-slate-400 sm:text-xs">
//                 Direct and global team qualification
//               </p>
//             </div>
//           </div>

//           <span className="shrink-0 text-xs font-bold text-violet-300">
//             Packages <ArrowRight className="ml-1 inline" size={14} />
//           </span>
//         </Link>

//         {/* ONLY TWO SUMMARY BOXES */}
//         <div className="mb-4 grid grid-cols-2 gap-3">

//           <div className="rounded-xl border border-violet-300/15 bg-[#171b2c] p-3">
//             <div className="mb-1 flex items-center gap-1.5 text-[10px] text-slate-400 sm:text-xs">
//               <UserPlus size={13} />
//               Active Directs
//             </div>

//             <p className="text-xl font-extrabold text-violet-300">
//               {loading ? "..." : directCount}
//             </p>

//             <p className="text-[9px] text-slate-400">
//               $31 active package
//             </p>
//           </div>

//           <div className="rounded-xl border border-violet-300/15 bg-[#171b2c] p-3">
//             <div className="mb-1 flex items-center gap-1.5 text-[10px] text-slate-400 sm:text-xs">
//               <Globe2 size={13} />
//               Active Global Team
//             </div>

//             <p className="text-xl font-extrabold text-cyan-300">
//               {loading ? "..." : globalTeamCount.toLocaleString("en-US")}
//             </p>

//             <p className="text-[9px] text-slate-400">
//               $31 active package
//             </p>
//           </div>

//         </div>

//         {/* ERROR */}
//         {error && (
//           <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-400/20 bg-red-500/10 px-3 py-3 text-xs text-red-300">
//             <span>{error}</span>
//             <button
//               type="button"
//               onClick={fetchLevelProgress}
//               className="font-bold underline"
//             >
//               Try again
//             </button>
//           </div>
//         )}

//         {/* LEVEL PROGRESS */}
//         <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
//           <div>
//             <h3 className="text-sm font-extrabold text-white sm:text-base">
//               Level Qualification Table
//             </h3>
//             <p className="mt-0.5 text-[10px] text-slate-400 sm:text-xs">
//               {achievedLevels} of 20 levels achieved
//             </p>
//           </div>

//           <span className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-[10px] font-bold text-emerald-300">
//             {achievedLevels}/20 Completed
//           </span>
//         </div>

//         {/* TABLE */}
//         <div className="overflow-x-auto rounded-xl border border-violet-300/25 shadow-[0_10px_30px_rgba(0,0,0,.18)]">
//           <table className="w-full min-w-[720px] border-collapse text-center">

//             <thead>
//               <tr className="bg-gradient-to-r from-[#6d4aff] via-[#7655e8] to-[#2563a8] text-white">
//                 <th className="border-r border-white/15 px-3 py-3 text-xs font-extrabold tracking-wide sm:text-sm">
//                   Level
//                 </th>
//                 <th className="border-r border-white/15 px-3 py-3 text-xs font-extrabold tracking-wide sm:text-sm">
//                   Total Directs Required
//                 </th>
//                 <th className="border-r border-white/15 px-3 py-3 text-xs font-extrabold tracking-wide sm:text-sm">
//                   Global Team
//                 </th>
//                 <th className="border-r border-white/15 px-3 py-3 text-xs font-extrabold tracking-wide sm:text-sm">
//                   Global Income
//                 </th>
//                 <th className="px-3 py-3 text-xs font-extrabold sm:text-sm">
//                   Daily Payout
//                 </th>
//               </tr>
//             </thead>

//             <tbody>
//               {GLOBAL_LEVELS.map((level, index) => {
//                 const cumulativeRequired = getCumulativeTeam(index);
//                 const cumulativeDirectRequired = getCumulativeDirects(index);

//                 const directsReady =
//                   directCount >= cumulativeDirectRequired;

//                 const teamReady =
//                   globalTeamCount >= cumulativeRequired;

//                 const achieved =
//                   directsReady && teamReady;

//                 const remainingDirects = Math.max(
//                   0,
//                   cumulativeDirectRequired - directCount
//                 );

//                 const directProgress = cumulativeDirectRequired > 0
//                   ? Math.min(
//                       100,
//                       (Math.min(directCount, cumulativeDirectRequired) / cumulativeDirectRequired) * 100
//                     )
//                   : 0;

//                 // Allocate the active global team level by level.
//                 // Example: 24 members => Level 1: 10/10, Level 2: 14/20.
//                 const previousCumulative = index === 0
//                   ? 0
//                   : getCumulativeTeam(index - 1);

//                 const levelTeamCount = Math.min(
//                   level.globalTeam,
//                   Math.max(0, globalTeamCount - previousCumulative)
//                 );

//                 const teamProgress = Math.min(
//                   100,
//                   (levelTeamCount / level.globalTeam) * 100
//                 );

//                 const remainingTeam = Math.max(
//                   0,
//                   level.globalTeam - levelTeamCount
//                 );

//                 return (
//                   <tr
//                     key={level.level}
//                     className={`border-t border-white/10 transition ${
//                       achieved
//                         ? "bg-emerald-400/[0.10]"
//                         : "bg-[#151a2b] hover:bg-[#1b2238]"
//                     }`}
//                   >

//                     {/* LEVEL */}
//                     <td className="border-r border-white/10 bg-gradient-to-b from-[#302568] to-[#18264a] px-3 py-2">
//                       <div className="flex items-center justify-center gap-1.5">
//                         <span className="text-sm font-extrabold text-white sm:text-base">
//                           {level.level}
//                         </span>

//                         {achieved && (
//                           <CheckCircle2
//                             size={13}
//                             className="text-emerald-300"
//                           />
//                         )}
//                       </div>
//                     </td>

//                     {/* CUMULATIVE REQUIRED DIRECTS */}
//                     <td className="border-r border-white/10 px-3 py-2">
//                       <div className="text-[9px] font-bold uppercase tracking-wide text-slate-400">
//                         Cumulative $31 Directs Required
//                       </div>

//                       <div className="mt-0.5 text-lg font-extrabold text-white">
//                         {cumulativeDirectRequired}
//                       </div>

//                       <div className="mt-1 flex items-center justify-center gap-1.5">
//                         <span
//                           className={`text-xs font-extrabold ${
//                             directsReady ? "text-emerald-300" : "text-violet-300"
//                           }`}
//                         >
//                           {directCount}/{cumulativeDirectRequired}
//                         </span>

//                         <div className="h-1.5 w-14 overflow-hidden rounded-full bg-white/10">
//                           <div
//                             className={`h-full rounded-full ${
//                               directsReady ? "bg-emerald-400" : "bg-violet-500"
//                             }`}
//                             style={{ width: `${directProgress}%` }}
//                           />
//                         </div>
//                       </div>

//                       <div
//                         className={`mt-1 text-[9px] font-bold ${
//                           directsReady ? "text-emerald-300" : "text-violet-300"
//                         }`}
//                       >
//                         {directsReady
//                           ? "Direct requirement complete"
//                           : `${remainingDirects} more Direct${
//                               remainingDirects === 1 ? "" : "s"
//                             } needed`}
//                       </div>
//                     </td>

//                     {/* GLOBAL TEAM */}
//                     <td className="border-r border-white/10 px-3 py-2">
//                       <div className="font-extrabold text-slate-100">
//                         {level.globalTeam.toLocaleString("en-US")}
//                       </div>

                      

//                       <div className="mt-1 flex items-center justify-center gap-1 text-[10px]">
//                         <span className={teamReady ? "text-emerald-300" : "text-slate-400"}>
//                           {levelTeamCount.toLocaleString("en-US")}/
//                           {level.globalTeam.toLocaleString("en-US")}
//                         </span>

//                         <div className="h-1 w-12 overflow-hidden rounded-full bg-white/10">
//                           <div
//                             className={`h-full rounded-full ${
//                               teamReady ? "bg-emerald-400" : "bg-violet-500"
//                             }`}
//                             style={{ width: `${teamProgress}%` }}
//                           />
//                         </div>
//                       </div>

//                       {!teamReady && (
//                         <div className="mt-1 text-[9px] text-rose-300">
//                           {remainingTeam.toLocaleString("en-US")} remaining
//                         </div>
//                       )}
//                     </td>

//                     {/* GLOBAL INCOME */}
//                     <td className="border-r border-white/10 px-3 py-2">
//                       <span className="text-base font-extrabold text-white sm:text-lg">
//                         ${money(level.income)}
//                       </span>
//                     </td>

//                     {/* DAILY PAYOUT */}
//                     <td className="px-3 py-2">
//                       <div className="font-bold text-slate-100">
//                         ${level.daily.toFixed(2)} × {level.days} days
//                       </div>

//                       <div
//                         className={`mt-1 text-[10px] font-bold ${
//                           achieved ? "text-emerald-300" : "text-slate-400"
//                         }`}
//                       >
//                         {loading
//                           ? "Checking..."
//                           : achieved
//                             ? "Qualified"
//                             : "Not qualified"}
//                       </div>
//                     </td>

//                   </tr>
//                 );
//               })}
//             </tbody>

//           </table>
//         </div>

//         {/* FOOTER */}
//         <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400 sm:text-xs">
//           <span className="flex items-center gap-1.5">
//             <Lock size={12} />
//             Only active $31 members are counted
//           </span>

//           <span>
//             Your ID:{" "}
//             <strong className="text-slate-200">
//               {user?.userId || "—"}
//             </strong>
//           </span>
//         </div>

//         <p className="mt-2 text-[10px] leading-relaxed text-slate-400">
//           Directs are cumulative: Levels 1-5 require 1 additional qualifying
//           $31 Direct at each level (1, 2, 3, 4, 5 total). Levels 6-20 require
//           2 additional qualifying $31 Directs per level. Global Team and Direct
//           requirements must both be completed to qualify.
//         </p>

//       </div>
//     </main>
//   );
// };

// export default DailyROI;

import React, { useCallback, useEffect, useState } from "react";
import api from "../../api/axios";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  CheckCircle2,
  Lock,
  UserPlus,
  ArrowRight,
  Package,
  Globe2,
  RefreshCw
} from "lucide-react";

// =====================================================
// GLOBAL LEVEL CONFIGURATION
// globalTeam = additional team required at that level
// =====================================================
const GLOBAL_LEVELS = [
  { level: 1, requiredDirects: 1, globalTeam: 10, income: 10, daily: 1.00, days: 10 },
  { level: 2, requiredDirects: 1, globalTeam: 20, income: 15, daily: 1.50, days: 10 },
  { level: 3, requiredDirects: 1, globalTeam: 40, income: 25, daily: 2.50, days: 10 },
  { level: 4, requiredDirects: 1, globalTeam: 80, income: 50, daily: 2.50, days: 20 },
  { level: 5, requiredDirects: 1, globalTeam: 160, income: 80, daily: 4.00, days: 20 },
  { level: 6, requiredDirects: 2, globalTeam: 320, income: 150, daily: 5.00, days: 30 },
  { level: 7, requiredDirects: 2, globalTeam: 520, income: 200, daily: 6.66, days: 30 },
  { level: 8, requiredDirects: 2, globalTeam: 820, income: 350, daily: 8.75, days: 40 },
  { level: 9, requiredDirects: 2, globalTeam: 1120, income: 550, daily: 11.00, days: 50 },
  { level: 10, requiredDirects: 2, globalTeam: 1420, income: 800, daily: 16.00, days: 50 },
  { level: 11, requiredDirects: 2, globalTeam: 1820, income: 1100, daily: 22.00, days: 50 },
  { level: 12, requiredDirects: 2, globalTeam: 2220, income: 1400, daily: 23.33, days: 60 },
  { level: 13, requiredDirects: 2, globalTeam: 2620, income: 1600, daily: 26.66, days: 60 },
  { level: 14, requiredDirects: 2, globalTeam: 2920, income: 1900, daily: 31.66, days: 60 },
  { level: 15, requiredDirects: 2, globalTeam: 3320, income: 2100, daily: 35.00, days: 60 },
  { level: 16, requiredDirects: 2, globalTeam: 3820, income: 2500, daily: 41.66, days: 60 },
  { level: 17, requiredDirects: 2, globalTeam: 4220, income: 3000, daily: 46.15, days: 65 },
  { level: 18, requiredDirects: 2, globalTeam: 4720, income: 3500, daily: 53.84, days: 65 },
  { level: 19, requiredDirects: 2, globalTeam: 5320, income: 4000, daily: 61.53, days: 65 },
  { level: 20, requiredDirects: 2, globalTeam: 6000, income: 5000, daily: 71.42, days: 70 }
];

const money = (amount) =>
  Number(amount || 0).toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  });

// =====================================================
// CUMULATIVE GLOBAL TEAM
// 10 + 20 + 40 = 70
// =====================================================
const getCumulativeTeam = (levelIndex) => {
  return GLOBAL_LEVELS
    .slice(0, levelIndex + 1)
    .reduce((total, item) => total + item.globalTeam, 0);
};

// requiredDirects is the ADDITIONAL direct requirement for that level.
// Cumulative total shown in the table:
// Level 1 = 1, Level 2 = 2, Level 3 = 3, Level 4 = 4, Level 5 = 5.
// From Level 6 onward, each new level adds 2 more qualifying directs.
const getCumulativeDirects = (levelIndex) =>
  GLOBAL_LEVELS
    .slice(0, levelIndex + 1)
    .reduce((total, item) => total + Number(item.requiredDirects || 0), 0);

const DailyROI = () => {
  const { user, token } = useAuth();

  const [directCount, setDirectCount] = useState(0);
  const [globalTeamCount, setGlobalTeamCount] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // =====================================================
  // FETCH ACTIVE $31 DIRECT + GLOBAL TEAM COUNTS
  // =====================================================
  const fetchLevelProgress = useCallback(async () => {
    if (!token || !user?.userId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await api.get(
        "/community/global-level-progress",
        {
          headers: {
            Authorization: `Bearer ${token}`
          },
          params: {
            t: Date.now()
          }
        }
      );

      const data = response.data;

      if (!data?.success) {
        throw new Error(
          data?.message || "Unable to load level progress"
        );
      }

      setDirectCount(Number(data.directCount) || 0);
      setGlobalTeamCount(Number(data.globalTeamCount) || 0);

    } catch (err) {
      console.error(
        "Global level progress error:",
        err.response?.data || err.message
      );

      setError(
        err.response?.data?.message ||
        err.message ||
        "Failed to load level progress"
      );
    } finally {
      setLoading(false);
    }
  }, [token, user?.userId]);

  useEffect(() => {
    fetchLevelProgress();
  }, [fetchLevelProgress]);

  // =====================================================
  // ACHIEVED LEVELS
  // Both direct and cumulative team conditions required
  // =====================================================
  const achievedLevels = GLOBAL_LEVELS.filter(
    (level, index) => {
      const cumulativeRequired = getCumulativeTeam(index);
      const cumulativeDirectRequired = getCumulativeDirects(index);

      return (
        directCount >= cumulativeDirectRequired &&
        globalTeamCount >= cumulativeRequired
      );
    }
  ).length;

  return (
    <main className="relative w-full overflow-hidden rounded-2xl border border-violet-400/20 bg-[#0d1020] p-3 text-white shadow-[0_18px_55px_rgba(0,0,0,.28)] sm:rounded-3xl sm:p-5">

      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_5%_0%,rgba(139,92,246,0.14),transparent_32%),radial-gradient(circle_at_100%_100%,rgba(34,211,238,0.10),transparent_35%)]" />

      <div className="relative z-10">

        {/* HEADER */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">
              Global Level Income
            </h2>
            <p className="mt-1 text-xs text-slate-400 sm:text-sm">
              Active $31 package qualification
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchLevelProgress}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-violet-300/20 bg-violet-400/10 px-1.5 py-2 sm:px-3 sm:py-2 text-xs font-semibold text-violet-100 transition hover:bg-violet-400/20 disabled:opacity-50"
            >
              <RefreshCw
                size={14}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>

            <Link
              to="/global-team"
              className="inline-flex items-center gap-1 rounded-xl bg-cyan-400/10 px-1.5 py-2 sm:px-3 sm:py-2 text-xs font-bold text-cyan-200 hover:bg-cyan-400/20"
            >
              Global Team
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>

        {/* PACKAGE BANNER */}
        <Link
          to="/packages"
          className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-violet-400/25 bg-gradient-to-r from-[#211b42] via-[#171a30] to-[#102333] px-3 py-3 transition hover:border-violet-300/50 sm:px-4"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <Package className="shrink-0 text-violet-300" size={21} />
            <div>
              <p className="text-sm font-bold text-violet-100">
                $31 Active Package
              </p>
              <p className="text-[10px] text-slate-400 sm:text-xs">
                Direct and global team qualification
              </p>
            </div>
          </div>

          <span className="shrink-0 text-xs font-bold text-violet-300">
            Packages <ArrowRight className="ml-1 inline" size={14} />
          </span>
        </Link>

        {/* ONLY TWO SUMMARY BOXES */}
        <div className="mb-4 grid grid-cols-2 gap-3">

          <div className="rounded-xl border border-violet-300/15 bg-[#171b2c] p-3">
            <div className="mb-1 flex items-center gap-1.5 text-[10px] text-slate-400 sm:text-xs">
              <UserPlus size={13} />
              Active Directs
            </div>

            <p className="text-xl font-extrabold text-violet-300">
              {loading ? "..." : directCount}
            </p>

            <p className="text-[9px] text-slate-400">
              $31 active package
            </p>
          </div>

          <div className="rounded-xl border border-violet-300/15 bg-[#171b2c] p-3">
            <div className="mb-1 flex items-center gap-1.5 text-[10px] text-slate-400 sm:text-xs">
              <Globe2 size={13} />
              Active Global Team
            </div>

            <p className="text-xl font-extrabold text-cyan-300">
              {loading ? "..." : globalTeamCount.toLocaleString("en-US")}
            </p>

            <p className="text-[9px] text-slate-400">
              $31 active package
            </p>
          </div>

        </div>

        {/* ERROR */}
        {error && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-400/20 bg-red-500/10 px-3 py-3 text-xs text-red-300">
            <span>{error}</span>
            <button
              type="button"
              onClick={fetchLevelProgress}
              className="font-bold underline"
            >
              Try again
            </button>
          </div>
        )}

        {/* LEVEL PROGRESS */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-white sm:text-base">
              Level Qualification Table
            </h3>
            <p className="mt-0.5 text-[10px] text-slate-400 sm:text-xs">
              {achievedLevels} of 20 levels achieved
            </p>
          </div>

          <span className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-[10px] font-bold text-emerald-300">
            {achievedLevels}/20 Completed
          </span>
        </div>

        {/* TABLE */}
        <div className="w-full overflow-x-auto overscroll-x-contain rounded-xl border border-violet-300/25 shadow-[0_10px_30px_rgba(0,0,0,.18)]">
          <table className="w-full min-w-[620px] border-collapse text-center sm:min-w-[720px]">

            <thead>
              <tr className="bg-gradient-to-r from-[#6d4aff] via-[#7655e8] to-[#2563a8] text-white">
                <th className="border-r border-white/15 px-1.5 py-2 text-[9px] font-extrabold tracking-wide sm:px-3 sm:py-3 sm:text-sm">
                  Level
                </th>
                <th className="border-r border-white/15 px-1.5 py-2 text-[9px] font-extrabold tracking-wide sm:px-3 sm:py-3 sm:text-sm">
                  Total Directs Required
                </th>
                <th className="border-r border-white/15 px-1.5 py-2 text-[9px] font-extrabold tracking-wide sm:px-3 sm:py-3 sm:text-sm">
                  Global Team
                </th>
                <th className="border-r border-white/15 px-1.5 py-2 text-[9px] font-extrabold tracking-wide sm:px-3 sm:py-3 sm:text-sm">
                  Global Income
                </th>
                <th className="px-3 py-3 text-xs font-extrabold sm:text-sm">
                  Daily Payout
                </th>
              </tr>
            </thead>

            <tbody>
              {GLOBAL_LEVELS.map((level, index) => {
                const cumulativeRequired = getCumulativeTeam(index);
                const cumulativeDirectRequired = getCumulativeDirects(index);

                const directsReady =
                  directCount >= cumulativeDirectRequired;

                const teamReady =
                  globalTeamCount >= cumulativeRequired;

                const achieved =
                  directsReady && teamReady;

                const remainingDirects = Math.max(
                  0,
                  cumulativeDirectRequired - directCount
                );

                const directProgress = cumulativeDirectRequired > 0
                  ? Math.min(
                      100,
                      (Math.min(directCount, cumulativeDirectRequired) / cumulativeDirectRequired) * 100
                    )
                  : 0;

                // Allocate the active global team level by level.
                // Example: 24 members => Level 1: 10/10, Level 2: 14/20.
                const previousCumulative = index === 0
                  ? 0
                  : getCumulativeTeam(index - 1);

                const levelTeamCount = Math.min(
                  level.globalTeam,
                  Math.max(0, globalTeamCount - previousCumulative)
                );

                const teamProgress = Math.min(
                  100,
                  (levelTeamCount / level.globalTeam) * 100
                );

                const remainingTeam = Math.max(
                  0,
                  level.globalTeam - levelTeamCount
                );

                return (
                  <tr
                    key={level.level}
                    className={`border-t border-white/10 transition ${
                      achieved
                        ? "bg-emerald-400/[0.10]"
                        : "bg-[#151a2b] hover:bg-[#1b2238]"
                    }`}
                  >

                    {/* LEVEL */}
                    <td className="border-r border-white/10 bg-gradient-to-b from-[#302568] to-[#18264a] px-1.5 py-2 sm:px-3 sm:py-2">
                      <div className="flex items-center justify-center gap-1.5">
                        <span className="text-sm font-extrabold text-white sm:text-base">
                          {level.level}
                        </span>

                        {achieved && (
                          <CheckCircle2
                            size={13}
                            className="text-emerald-300"
                          />
                        )}
                      </div>
                    </td>

                    {/* CUMULATIVE REQUIRED DIRECTS */}
                    <td className="border-r border-white/10 px-1.5 py-2 sm:px-3 sm:py-2">
                     

                      <div className="mt-0.5 text-[13px] font-extrabold text-white sm:text-lg">
                        {level.level <= 5 ? "1 Direct" : "2 Direct"}
                      </div>

               
                    
                    </td>

                    {/* GLOBAL TEAM */}
                    <td className="border-r border-white/10 px-1.5 py-2 sm:px-3 sm:py-2">
                      <div className="font-extrabold text-slate-100">
                        {level.globalTeam.toLocaleString("en-US")}
                      </div>

                      

                      <div className="mt-1 flex items-center justify-center gap-1 text-[10px]">
                        <span className={teamReady ? "text-emerald-300" : "text-slate-400"}>
                          {levelTeamCount.toLocaleString("en-US")}/
                          {level.globalTeam.toLocaleString("en-US")}
                        </span>

                        <div className="h-1 w-9 sm:w-12 overflow-hidden rounded-full bg-white/10">
                          <div
                            className={`h-full rounded-full ${
                              teamReady ? "bg-emerald-400" : "bg-violet-500"
                            }`}
                            style={{ width: `${teamProgress}%` }}
                          />
                        </div>
                      </div>

                      {!teamReady && (
                        <div className="mt-1 text-[9px] text-rose-300">
                          {remainingTeam.toLocaleString("en-US")} remaining
                        </div>
                      )}
                    </td>

                    {/* GLOBAL INCOME */}
                    <td className="border-r border-white/10 px-1.5 py-2 sm:px-3 sm:py-2">
                      <span className="text-base font-extrabold text-white sm:text-lg">
                        ${money(level.income)}
                      </span>
                    </td>

                    {/* DAILY PAYOUT */}
                    <td className="px-1.5 py-2 sm:px-3 sm:py-2">
                      <div className="font-bold text-slate-100">
                        ${level.daily.toFixed(2)} × {level.days} days
                      </div>

                      <div
                        className={`mt-1 text-[10px] font-bold ${
                          achieved ? "text-emerald-300" : "text-slate-400"
                        }`}
                      >
                        {loading
                          ? "Checking..."
                          : achieved
                            ? "Qualified"
                            : "Not qualified"}
                      </div>
                    </td>

                  </tr>
                );
              })}
            </tbody>

          </table>
        </div>

        {/* FOOTER */}
     

      </div>
    </main>
  );
};

export default DailyROI;
