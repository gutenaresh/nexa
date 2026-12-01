
// import React, { useEffect, useState } from "react";
// import axios from "axios";
// import {
//   Network,
//   Globe
// } from "lucide-react";

// import { useAuth } from "../../context/AuthContext";

// import TotalEarningBox from "../../components/dashboard/TotalEarningBox";
// import DailyROI from "../../components/dashboard/DailyROI";
// import ReferralLink from "../../components/dashboard/ReferralLink";

// // =====================================================
// // SEPARATE DASHBOARD API
// // Existing axios.js interceptor will not run here.
// // =====================================================
// const dashboardApi = axios.create({
//   baseURL: window.location.hostname.includes("localhost")
//     ? "http://localhost:5000/api"
//     : "/api",
//   headers: {
//     "Cache-Control": "no-cache",
//     Pragma: "no-cache"
//   }
// });

// // =====================================================
// // TEAM COUNT CARD
// // =====================================================
// const TeamCountCard = ({
//   title,
//   subtitle,
//   count,
//   icon: Icon,
//   color
// }) => {
//   const styles = {
//     violet: {
//       icon: "bg-violet-500/10 text-violet-400 border-violet-400/20",
//       number: "text-violet-400",
//       border: "hover:border-violet-400/30",
//       bar: "bg-violet-400/70"
//     },
//     cyan: {
//       icon: "bg-cyan-500/10 text-cyan-400 border-cyan-400/20",
//       number: "text-cyan-400",
//       border: "hover:border-cyan-400/30",
//       bar: "bg-cyan-400/70"
//     }
//   };

//   const style = styles[color] || styles.violet;

//   return (
//     <div
//       className={`min-w-0 rounded-[22px] border border-white/[0.09] bg-gradient-to-br from-[#1b1d2b] via-[#151724] to-[#11131f] p-4 shadow-[0_14px_38px_rgba(0,0,0,.18)] transition ${style.border} sm:p-5`}
//     >
//       <div className="flex items-center gap-3">
//         <span
//           className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] border ${style.icon}`}
//         >
//           <Icon size={23} />
//         </span>

//         <div className="min-w-0">
//           <h3 className="truncate text-sm font-bold text-[#e8e7fa] sm:text-base">
//             {title}
//           </h3>

//           <p className="mt-0.5 text-[10px] text-[#969bb3] sm:text-xs">
//             {subtitle}
//           </p>
//         </div>
//       </div>

//       <div className="mt-4 flex items-end justify-between">
//         <p
//           className={`text-[30px] font-extrabold leading-none tabular-nums ${style.number}`}
//         >
//           {Number(count || 0).toLocaleString("en-US")}
//         </p>

//         <span className="text-[10px] font-semibold text-[#777d96]">
//           MEMBERS
//         </span>
//       </div>

//       <div className="mt-4 h-[6px] overflow-hidden rounded-full bg-white/[0.07]">
//         <div className={`h-full w-full rounded-full ${style.bar}`} />
//       </div>
//     </div>
//   );
// };

// // =====================================================
// // DASHBOARD
// // =====================================================
// const Dashboard = () => {
//   const { user, token } = useAuth();

//   const [globalCount, setGlobalCount] = useState(0);
//   const [downlineCount, setDownlineCount] = useState(0);

//   const [countsLoading, setCountsLoading] = useState(false);

//   // ===================================================
//   // FETCH GLOBAL + SEQUENCE-BASED DOWNLINE COUNTS
//   // ===================================================
//   useEffect(() => {
//     if (!token || !user?.userId) return;

//     let isMounted = true;

//     const loadTeamCounts = async () => {
//       setCountsLoading(true);

//       const headers = {
//         Authorization: `Bearer ${token}`
//       };

//       try {
//         const [globalResponse, downlineResponse] =
//           await Promise.allSettled([
//             dashboardApi.get("/community/global-counts", {
//               headers,
//               params: { t: Date.now() }
//             }),

//             dashboardApi.get("/community/my-downline-count", {
//               headers,
//               params: { t: Date.now() }
//             })
//           ]);

//         if (!isMounted) return;

//         // TOTAL GLOBAL TEAM
//         if (globalResponse.status === "fulfilled") {
//           const data = globalResponse.value.data;

//           if (data?.success) {
//             setGlobalCount(
//               Number(data.totalUsers ?? data.count ?? 0)
//             );
//           }
//         } else {
//           console.error(
//             "Global team count failed:",
//             globalResponse.reason?.response?.data ||
//               globalResponse.reason?.message
//           );
//         }

//         // MY GLOBAL DOWNLINE TEAM
//         if (downlineResponse.status === "fulfilled") {
//           const data = downlineResponse.value.data;

//           if (data?.success) {
//             setDownlineCount(
//               Number(data.downlineCount ?? data.count ?? 0)
//             );
//           }
//         } else {
//           console.error(
//             "My global downline count failed:",
//             downlineResponse.reason?.response?.data ||
//               downlineResponse.reason?.message
//           );
//         }

//       } catch (error) {
//         console.error(
//           "Dashboard team count error:",
//           error.response?.data || error.message
//         );
//       } finally {
//         if (isMounted) {
//           setCountsLoading(false);
//         }
//       }
//     };

//     loadTeamCounts();

//     return () => {
//       isMounted = false;
//     };
//   }, [user?.userId, token]);

//   // ===================================================
//   // LOADING
//   // ===================================================
//   if (!user) {
//     return (
//       <div className="flex min-h-[45vh] w-full items-center justify-center bg-[#0d0e19]">
//         <div className="text-center">
//           <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-violet-300/20 border-t-violet-300" />

//           <p className="mt-3 text-[10px] font-semibold uppercase tracking-[.16em] text-violet-200/70">
//             Loading account
//           </p>
//         </div>
//       </div>
//     );
//   }

//   // ===================================================
//   // REFERRAL LINK
//   // ===================================================
//   const referralLink = `${window.location.origin}/register?ref=${encodeURIComponent(
//     user.userId
//   )}`;

//   // ===================================================
//   // DASHBOARD UI
//   // ===================================================
//   return (
//     <main className="relative min-h-screen w-full overflow-hidden bg-[#0d0e19] px-3 pb-10 pt-3 font-sans text-white sm:px-5 sm:pt-5 lg:px-8">

//       <div className="pointer-events-none absolute -right-40 -top-32 h-[360px] w-[360px] rounded-full bg-violet-600/[.09] blur-[110px]" />

//       <div className="pointer-events-none absolute -left-40 top-[520px] h-[360px] w-[360px] rounded-full bg-cyan-500/[.045] blur-[110px]" />

//       <div className="relative mx-auto max-w-[1440px] space-y-5 sm:space-y-6">

//         {/* TOTAL GLOBAL + MY DOWNLINE TEAM */}
//         <section className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">

//           <TeamCountCard
//             title="Total Global Team"
//              count={globalCount}
//             icon={Globe}
//             color="violet"
//           />

//           <TeamCountCard
//             title="My Downline Team"
//             subtitle="Members placed after you globally"
//             count={downlineCount}
//             icon={Network}
//             color="cyan"
//           />

//         </section>

//         {/* TOTAL EARNING */}
//         <section className="min-w-0">
//           <TotalEarningBox user={user} />
//         </section>

//         {/* DAILY ROI */}
//         <section className="min-w-0">
//           <DailyROI />
//         </section>

//         {/* REFERRAL LINK */}
//         <section className="min-w-0">
//           <ReferralLink link={referralLink} />
//         </section>

//       </div>
//     </main>
//   );
// };

// export default Dashboard;



import React, { useEffect, useState } from "react";
import axios from "axios";
import {
  Network,
  Globe
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

import TotalEarningBox from "../../components/dashboard/TotalEarningBox";
import DailyROI from "../../components/dashboard/DailyROI";
import ReferralLink from "../../components/dashboard/ReferralLink";
import QuickActions from "../../components/dashboard/QuickActions";

// =====================================================
// SEPARATE DASHBOARD API
// Existing axios.js interceptor will not run here.
// =====================================================
const dashboardApi = axios.create({
  baseURL: window.location.hostname.includes("localhost")
    ? "http://localhost:5000/api"
    : "/api",
  headers: {
    "Cache-Control": "no-cache",
    Pragma: "no-cache"
  }
});

// =====================================================
// TEAM COUNT CARD
// =====================================================
const TeamCountCard = ({
  title,
  subtitle,
  count,
  icon: Icon,
  color
}) => {
  const styles = {
    violet: {
      icon: "bg-violet-500/10 text-violet-400 border-violet-400/20",
      number: "text-violet-400",
      border: "hover:border-violet-400/30",
      bar: "bg-violet-400/70"
    },
    cyan: {
      icon: "bg-cyan-500/10 text-cyan-400 border-cyan-400/20",
      number: "text-cyan-400",
      border: "hover:border-cyan-400/30",
      bar: "bg-cyan-400/70"
    }
  };

  const style = styles[color] || styles.violet;

  return (
    <div
      className={`min-w-0 rounded-[22px] border border-white/[0.09] bg-gradient-to-br from-[#1b1d2b] via-[#151724] to-[#11131f] p-4 shadow-[0_14px_38px_rgba(0,0,0,.18)] transition ${style.border} sm:p-5`}
    >
      <div className="flex items-center gap-3">
        <span
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] border ${style.icon}`}
        >
          <Icon size={23} />
        </span>

        <div className="min-w-0">
          <h3 className="truncate text-sm font-bold text-[#e8e7fa] sm:text-base">
            {title}
          </h3>

          <p className="mt-0.5 text-[10px] text-[#969bb3] sm:text-xs">
            {subtitle}
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-end justify-between">
        <p
          className={`text-[30px] font-extrabold leading-none tabular-nums ${style.number}`}
        >
          {Number(count || 0).toLocaleString("en-US")}
        </p>

        <span className="text-[10px] font-semibold text-[#777d96]">
          MEMBERS
        </span>
      </div>

      <div className="mt-4 h-[6px] overflow-hidden rounded-full bg-white/[0.07]">
        <div className={`h-full w-full rounded-full ${style.bar}`} />
      </div>
    </div>
  );
};

// =====================================================
// DASHBOARD
// =====================================================
const Dashboard = ({ modalState, setModalState }) => {
  const { user, token } = useAuth();

  const [globalCount, setGlobalCount] = useState(0);
  const [downlineCount, setDownlineCount] = useState(0);

  const [countsLoading, setCountsLoading] = useState(false);

  // ===================================================
  // OPEN DEPOSIT MODAL ON DASHBOARD
  // ===================================================
  const handleDepositClick = () => {
    if (typeof setModalState !== "function") {
      console.error(
        "Deposit modal error: setModalState was not received from UserLayout."
      );
      return;
    }

    setModalState((prev) => ({
      ...prev,
      showDeposit: true
    }));
  };

  // ===================================================
  // FETCH GLOBAL + SEQUENCE-BASED DOWNLINE COUNTS
  // ===================================================
  useEffect(() => {
    if (!token || !user?.userId) return;

    let isMounted = true;

    const loadTeamCounts = async () => {
      setCountsLoading(true);

      const headers = {
        Authorization: `Bearer ${token}`
      };

      try {
        const [globalResponse, downlineResponse] =
          await Promise.allSettled([
            dashboardApi.get("/community/global-counts", {
              headers,
              params: { t: Date.now() }
            }),

            dashboardApi.get("/community/my-downline-count", {
              headers,
              params: { t: Date.now() }
            })
          ]);

        if (!isMounted) return;

        // TOTAL GLOBAL TEAM
        if (globalResponse.status === "fulfilled") {
          const data = globalResponse.value.data;

          if (data?.success) {
            setGlobalCount(
              Number(data.totalUsers ?? data.count ?? 0)
            );
          }
        } else {
          console.error(
            "Global team count failed:",
            globalResponse.reason?.response?.data ||
              globalResponse.reason?.message
          );
        }

        // MY GLOBAL DOWNLINE TEAM
        if (downlineResponse.status === "fulfilled") {
          const data = downlineResponse.value.data;

          if (data?.success) {
            setDownlineCount(
              Number(data.downlineCount ?? data.count ?? 0)
            );
          }
        } else {
          console.error(
            "My global downline count failed:",
            downlineResponse.reason?.response?.data ||
              downlineResponse.reason?.message
          );
        }

      } catch (error) {
        console.error(
          "Dashboard team count error:",
          error.response?.data || error.message
        );
      } finally {
        if (isMounted) {
          setCountsLoading(false);
        }
      }
    };

    loadTeamCounts();

    return () => {
      isMounted = false;
    };
  }, [user?.userId, token]);

  // ===================================================
  // LOADING
  // ===================================================
  if (!user) {
    return (
      <div className="flex min-h-[45vh] w-full items-center justify-center bg-[#0d0e19]">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-violet-300/20 border-t-violet-300" />

          <p className="mt-3 text-[10px] font-semibold uppercase tracking-[.16em] text-violet-200/70">
            Loading account
          </p>
        </div>
      </div>
    );
  }

  // ===================================================
  // REFERRAL LINK
  // ===================================================
  const referralLink = `${window.location.origin}/register?ref=${encodeURIComponent(
    user.userId
  )}`;

  // ===================================================
  // DASHBOARD UI
  // ===================================================
  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-[#0d0e19] px-3 pb-10 pt-3 font-sans text-white sm:px-5 sm:pt-5 lg:px-8">

      <div className="pointer-events-none absolute -right-40 -top-32 h-[360px] w-[360px] rounded-full bg-violet-600/[.09] blur-[110px]" />

      <div className="pointer-events-none absolute -left-40 top-[520px] h-[360px] w-[360px] rounded-full bg-cyan-500/[.045] blur-[110px]" />

      <div className="relative mx-auto max-w-[1440px] space-y-5 sm:space-y-6">

        {/* TOTAL GLOBAL + MY DOWNLINE TEAM */}
        <section className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">

          <TeamCountCard
            title="Total Global Team"
            count={globalCount}
            icon={Globe}
            color="violet"
          />

          <TeamCountCard
            title="My Downline Team"
            subtitle="Members placed after you globally"
            count={downlineCount}
            icon={Network}
            color="cyan"
          />

        </section>

      

        {/* TOTAL EARNING */}
        <section className="min-w-0">
          <TotalEarningBox user={user} />
        </section>

          {/* QUICK ACTIONS */}
        <section className="min-w-0">
          <QuickActions
            referralLink={referralLink}
            onDepositClick={handleDepositClick}
          />
        </section>

        {/* DAILY ROI */}
        <section className="min-w-0">
          <DailyROI />
        </section>

        {/* REFERRAL LINK */}
        <section className="min-w-0">
          <ReferralLink link={referralLink} />
        </section>

      </div>
    </main>
  );
};

export default Dashboard;
