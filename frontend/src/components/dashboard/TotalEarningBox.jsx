import React, { useEffect, useMemo, useState } from "react";
import api from "../../api/axios";
import { Eye, EyeOff, AlertCircle, TrendingUp } from "lucide-react";

const getAmount = (...values) => {
  for (const value of values) {
    if (value === undefined || value === null || value === "") continue;
    const raw =
      typeof value === "object" && value.$numberDecimal !== undefined
        ? value.$numberDecimal
        : value;
    const number = Number(raw);
    if (Number.isFinite(number)) return number;
  }
  return 0;
};

const formatAmount = (value) =>
  getAmount(value).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

// Same Global Team thresholds and income values used in DailyROI.jsx.
const GLOBAL_LEVELS = [
  { globalTeam: 10, income: 10 },
  { globalTeam: 20, income: 15 },
  { globalTeam: 40, income: 25 },
  { globalTeam: 80, income: 50 },
  { globalTeam: 160, income: 80 },
  { globalTeam: 320, income: 150 },
  { globalTeam: 520, income: 200 },
  { globalTeam: 820, income: 350 },
  { globalTeam: 1120, income: 550 },
  { globalTeam: 1420, income: 800 },
  { globalTeam: 1820, income: 1100 },
  { globalTeam: 2220, income: 1400 },
  { globalTeam: 2620, income: 1600 },
  { globalTeam: 2920, income: 1900 },
  { globalTeam: 3320, income: 2100 },
  { globalTeam: 3820, income: 2500 },
  { globalTeam: 4220, income: 3000 },
  { globalTeam: 4720, income: 3500 },
  { globalTeam: 5320, income: 4000 },
  { globalTeam: 6000, income: 5000 },
];

const getGlobalTeamIncome = (teamCount) => {
  let cumulativeTeam = 0;
  let totalIncome = 0;

  for (const level of GLOBAL_LEVELS) {
    cumulativeTeam += level.globalTeam;
    if (teamCount >= cumulativeTeam) {
      totalIncome += level.income;
    }
  }

  return totalIncome;
};

const TotalEarningBox = ({ user }) => {
  const userId = user?.userId;
  const [capital, setCapital] = useState(0);
  const [autoCompoundProfit, setAutoCompoundProfit] = useState(0);
  const [globalTeamIncome, setGlobalTeamIncome] = useState(0);
  const [hasPackage, setHasPackage] = useState(false);
  const [showBalance, setShowBalance] = useState(true);
  const [packageLoadError, setPackageLoadError] = useState(false);

  // Lifetime profit from the income fields already used by this component.
  const profit = useMemo(() => {
    const incomeFields = [
      getAmount(user?.totalDirectIncome, user?.directIncome, user?.directEarning),
      getAmount(user?.totalLevelIncome, user?.levelIncome),
      getAmount(user?.totalLevelRoiIncome, user?.levelRoiIncome),
      getAmount(user?.totalRoiIncome, user?.roiIncome, user?.packageRoiIncome),
      getAmount(user?.totalRewardIncome, user?.rewardIncome),
      getAmount(user?.totalFastTrackIncome, user?.fastTrackIncome),
      getAmount(user?.totalRoyaltyPoolIncome, user?.royaltyPoolIncome, user?.poolIncome),
      getAmount(user?.salaryTotalIncome),
      autoCompoundProfit,
      globalTeamIncome,
    ];
    return incomeFields.reduce((sum, amount) => sum + amount, 0);
  }, [user, autoCompoundProfit, globalTeamIncome]);


 

  const walletBalance = getAmount(user?.walletBalance);

  useEffect(() => {
    let cancelled = false;

    const extractPackageList = (response) => {
      const data = response?.data;
      if (Array.isArray(data)) return data;
      if (Array.isArray(data?.packages)) return data.packages;
      if (Array.isArray(data?.data)) return data.data;
      if (Array.isArray(data?.userPackages)) return data.userPackages;
      return [];
    };

    const getPackageInvestment = (item) =>
      getAmount(
        item?.investmentAmount,
        item?.packageAmount,
        item?.amountInvested,
        item?.principal,
        item?.packagePrice,
        item?.price,
        item?.amount,
        item?.investment,
        item?.value
      );

    const fetchCapital = async () => {
      if (!userId) {
        setCapital(0);
        setAutoCompoundProfit(0);
        setGlobalTeamIncome(0);
        setHasPackage(false);
        return;
      }

      try {
        setPackageLoadError(false);
        const [normalResponse, autoCompoundResponse] = await Promise.all([
          api.get(`/package/user/${encodeURIComponent(userId)}?t=${Date.now()}`),
         ]);

        if (cancelled) return;

        const normalPackages = extractPackageList(normalResponse);
        const autoCompoundPackages = extractPackageList(autoCompoundResponse);
        const normalTotal = normalPackages.reduce(
          (sum, item) => sum + Math.abs(getPackageInvestment(item)),
          0
        );
        const autoCompoundTotal = autoCompoundPackages.reduce(
          (sum, item) => sum + Math.abs(getPackageInvestment(item)),
          0
        );
        const autoProfit = autoCompoundPackages.reduce((sum, item) => {
          const currentBalance = getAmount(item?.currentBalance);
          const packageAmount = getAmount(item?.packageAmount);
          return sum + Math.max(0, currentBalance - packageAmount);
        }, 0);

        setAutoCompoundProfit(autoProfit);
        setCapital(normalTotal + autoCompoundTotal);
        setHasPackage(normalPackages.length + autoCompoundPackages.length > 0);

        // Global Level Income is added using cumulative Global Team only.
        // Direct qualification is intentionally not checked here.
        try {
          const levelProgressResponse = await api.get(
            "/community/global-level-progress",
            { params: { t: Date.now() } }
          );

          if (cancelled) return;

          const levelProgress = levelProgressResponse?.data;
          if (levelProgress?.success) {
            const activeGlobalTeam = Math.max(
              0,
              Number(levelProgress.globalTeamCount) || 0
            );
            setGlobalTeamIncome(getGlobalTeamIncome(activeGlobalTeam));
          } else {
            setGlobalTeamIncome(0);
          }
        } catch (levelError) {
          console.error(
            "Global team income fetch error in TotalEarningBox:",
            levelError.response?.data || levelError.message
          );
          if (!cancelled) setGlobalTeamIncome(0);
        }
      } catch (error) {
        console.error("Package investment fetch error in TotalEarningBox:", error);
        if (!cancelled) setPackageLoadError(true);
      }
    };

    fetchCapital();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const masked = "••••••";

  // return (
  //   <section className="relative mb-4 w-full min-w-0 overflow-hidden rounded-2xl border border-violet-400/25 bg-gradient-to-br from-[#302064] via-[#171536] to-[#101b35] p-3 text-white shadow-[0_0_24px_rgba(124,58,237,.14),0_12px_32px_rgba(0,0,0,.30)] sm:mb-5 sm:rounded-3xl sm:p-4">
  //     <div className="pointer-events-none absolute -right-12 -top-24 h-48 w-48 rounded-full border border-violet-200/[0.08]" />
  //     <div className="pointer-events-none absolute -right-4 -top-14 h-36 w-36 rounded-full border border-violet-200/[0.07]" />
  //     <div className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-cyan-400/[0.07] blur-3xl" />

  //     <div className="relative flex items-start justify-between gap-2">
  //       <div className="min-w-0">
  //         <div className="flex items-center gap-2 text-xs font-semibold text-violet-100/80 sm:text-sm">
  //           <span>Total Earning</span>
  //           <button
  //             type="button"
  //             onClick={() => setShowBalance((value) => !value)}
  //             aria-label={showBalance ? "Hide total balance" : "Show total balance"}
  //             className="rounded-full p-1 text-violet-200/70 transition hover:bg-white/10 hover:text-white"
  //           >
  //             {showBalance ? <Eye size={16} /> : <EyeOff size={16} />}
  //           </button>
  //         </div>
  //         <p className="mt-2 text-[clamp(1.8rem,6vw,2.8rem)] font-extrabold leading-none tracking-[-0.065em] tabular-nums">
  //           {showBalance ? `$${formatAmount(profit)}` : masked}
  //         </p>
          
  //         <p className="mt-2 text-[10px] font-medium text-cyan-200/80 sm:text-xs">
  //           Package Amount:{" "}
  //           <span className="font-bold text-white tabular-nums">
  //             {showBalance ? `$${formatAmount(capital)}` : masked}
  //           </span>
  //         </p>
  //       </div>

  //       <div className={`flex max-w-[44%] shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[9px] font-bold sm:px-3 sm:py-2 sm:text-xs ${
  //         hasPackage
  //           ? "border-emerald-300/30 bg-emerald-400/[0.08] text-emerald-200"
  //           : "border-amber-300/35 bg-amber-400/[0.07] text-amber-300"
  //       }`}>
  //         {hasPackage ? (
  //           <TrendingUp size={13} />
  //         ) : (
  //           <AlertCircle size={13} />
  //         )}
  //         {hasPackage ? "Active package" : "No package"}
  //       </div>
  //     </div>

  //     {packageLoadError && (
  //       <p className="relative mt-2 text-[10px] text-amber-200/80">
  //         Package details could not be refreshed. Capital may be temporarily outdated.
  //       </p>
  //     )}
  //   </section>
  // );


return (
  <section className="relative mb-4 w-full min-w-0 overflow-hidden rounded-2xl border border-violet-400/25 bg-gradient-to-br from-[#302064] via-[#171536] to-[#101b35] p-1 text-white shadow-[0_0_24px_rgba(124,58,237,.14),0_12px_32px_rgba(0,0,0,.30)] sm:mb-1 sm:rounded-3xl sm:p-1">

    {/* BACKGROUND DECORATION */}
    <div className="pointer-events-none absolute -right-12 -top-24 h-48 w-48 rounded-full border border-violet-200/[0.08]" />
    <div className="pointer-events-none absolute -right-4 -top-14 h-36 w-36 rounded-full border border-violet-200/[0.07]" />
    <div className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-cyan-400/[0.07] blur-3xl" />

    <div className="relative grid min-w-0 grid-cols-2 gap-2.5 sm:gap-4">

      {/* LEFT BOX - TOTAL EARNING */}
      <div className="flex min-w-0 flex-col justify-center rounded-2xl border border-violet-300/20 bg-white/[0.045] p-3 sm:p-5">

        <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-violet-100 sm:gap-2 sm:text-base">
          <span>Total Earning</span>

          <button
            type="button"
            onClick={() => setShowBalance((value) => !value)}
            aria-label={showBalance ? "Hide total balance" : "Show total balance"}
            className="rounded-full p-1 text-violet-200/80 transition hover:bg-white/10 hover:text-white"
          >
            {showBalance ? <Eye size={18} /> : <EyeOff size={18} />}
          </button>
        </div>

        <p className="mt-3 break-all text-[clamp(1.45rem,6vw,3rem)] font-extrabold leading-none tracking-[-0.055em] tabular-nums sm:mt-4">
          {showBalance ? `$${formatAmount(profit)}` : masked}
        </p>

      </div>

      {/* RIGHT BOX - PACKAGE AMOUNT + STATUS */}
      <div className="flex min-w-0 flex-col justify-center rounded-2xl border border-cyan-300/25 bg-gradient-to-br from-cyan-400/[0.09] to-violet-400/[0.08] p-3 sm:p-5">

        {/* PACKAGE STATUS */}
        <div className={`flex w-fit max-w-full items-center gap-1.5 rounded-full border px-2 py-1.5 text-[9px] font-extrabold sm:gap-2 sm:px-3 sm:py-2 sm:text-xs ${
          hasPackage
            ? "border-emerald-300/30 bg-emerald-400/[0.10] text-emerald-200"
            : "border-amber-300/35 bg-amber-400/[0.09] text-amber-300"
        }`}>
          {hasPackage ? (
            <TrendingUp size={15} />
          ) : (
            <AlertCircle size={15} />
          )}

          <span>{hasPackage ? "Active package" : "No package"}</span>
        </div>

        {/* PACKAGE AMOUNT */}
        <p className="mt-4 text-xs font-bold text-cyan-200 sm:mt-5 sm:text-sm">
          Package Amount
        </p>

        <p className="mt-2 break-all text-[clamp(1.15rem,4vw,2rem)] font-extrabold leading-tight text-white tabular-nums">
          {showBalance ? `$${formatAmount(capital)}` : masked}
        </p>

      </div>
    </div>

    {/* PACKAGE LOAD ERROR */}
    {packageLoadError && (
      <p className="relative mt-3 rounded-xl border border-amber-300/20 bg-amber-400/[0.06] px-3 py-2 text-[10px] font-medium text-amber-200/90 sm:text-xs">
        Package details could not be refreshed. Capital may be temporarily outdated.
      </p>
    )}

  </section>
);

};

export default TotalEarningBox;





