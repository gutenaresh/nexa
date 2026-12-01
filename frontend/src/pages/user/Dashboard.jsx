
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
// DASHBOARD API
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

const API_LIMIT = 100;
const REFRESH_INTERVAL = 30000;

// =====================================================
// TEAM COUNT CARD
// =====================================================
const TeamCountCard = ({
  title,
  subtitle,
  count,
  icon: Icon,
  color,
  loading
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
          {loading
            ? "..."
            : Number(count || 0).toLocaleString("en-US")}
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
  const [countsLoading, setCountsLoading] = useState(true);

  // ===================================================
  // OPEN DEPOSIT MODAL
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
  // FETCH GLOBAL TEAM
  // SAME LOGIC AS GlobalTeam.jsx
  // ===================================================
  const fetchGlobalTeamCount = async (headers) => {
    const firstResponse = await dashboardApi.get(
      "/community/global-list",
      {
        headers,
        params: {
          page: 1,
          limit: API_LIMIT,
          t: Date.now()
        }
      }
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

    // FETCH REMAINING PAGES
    for (let page = 2; page <= totalPages; page += 1) {
      const response = await dashboardApi.get(
        "/community/global-list",
        {
          headers,
          params: {
            page,
            limit: API_LIMIT,
            t: Date.now()
          }
        }
      );

      if (
        response.data?.success &&
        Array.isArray(response.data.data)
      ) {
        allMembers.push(...response.data.data);
      }
    }

    // SAME DUPLICATE REMOVAL AS GlobalTeam.jsx
    const uniqueMembers = [];
    const seenMembers = new Set();

    for (const member of allMembers) {
      if (!member.userId) continue;

      const key = String(member.userId);

      if (seenMembers.has(key)) continue;

      seenMembers.add(key);
      uniqueMembers.push(member);
    }

    return uniqueMembers.length;
  };

  // ===================================================
  // FETCH MY DOWNLINE COUNT
  // ===================================================
  const fetchMyDownlineCount = async (headers) => {
    const response = await dashboardApi.get(
      "/community/my-downline-count",
      {
        headers,
        params: {
          t: Date.now()
        }
      }
    );

    const data = response.data;

    if (!data?.success) {
      throw new Error(
        data?.message || "Unable to fetch downline count"
      );
    }

    return Number(
      data.downlineCount ?? data.count ?? 0
    );
  };

  // ===================================================
  // LOAD TEAM COUNTS + AUTO REFRESH
  // ===================================================
  useEffect(() => {
    if (!token || !user?.userId) {
      setCountsLoading(false);
      return;
    }

    let mounted = true;
    let requestRunning = false;
    let interval;

    const loadTeamCounts = async () => {
      if (!mounted || requestRunning) return;

      requestRunning = true;
      setCountsLoading(true);

      const headers = {
        Authorization: `Bearer ${token}`
      };

      try {
        const [globalResult, downlineResult] =
          await Promise.allSettled([
            fetchGlobalTeamCount(headers),
            fetchMyDownlineCount(headers)
          ]);

        if (!mounted) return;

        // TOTAL GLOBAL TEAM
        if (globalResult.status === "fulfilled") {
          setGlobalCount(globalResult.value);
        } else {
          console.error(
            "Global team count failed:",
            globalResult.reason?.response?.data ||
              globalResult.reason?.message
          );
        }

        // MY DOWNLINE TEAM
        if (downlineResult.status === "fulfilled") {
          setDownlineCount(downlineResult.value);
        } else {
          console.error(
            "My downline count failed:",
            downlineResult.reason?.response?.data ||
              downlineResult.reason?.message
          );
        }
      } finally {
        requestRunning = false;

        if (mounted) {
          setCountsLoading(false);
        }
      }
    };

    // INITIAL LOAD
    loadTeamCounts();

    // REFRESH EVERY 30 SECONDS
    interval = setInterval(() => {
      loadTeamCounts();
    }, REFRESH_INTERVAL);

    return () => {
      mounted = false;
      clearInterval(interval);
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

        {/* GLOBAL TEAM + MY DOWNLINE */}
        <section className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">

          <TeamCountCard
            title="Total Global Team"
            subtitle="All globally placed members"
            count={globalCount}
            icon={Globe}
            color="violet"
            loading={countsLoading}
          />

          <TeamCountCard
            title="My Downline Team"
            subtitle="Members placed after you globally"
            count={downlineCount}
            icon={Network}
            color="cyan"
            loading={countsLoading}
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
