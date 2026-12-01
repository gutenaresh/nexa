 
 


// import React, { useEffect, useMemo, useState } from "react";
// import api from "../../api/axios";
// import {
//   X,
//   TrendingUp,
//   Wallet,
//   RotateCcw,
//   Check,
//   Users,
//   Network,
//   Layers,
//   Activity,
//   Sparkles ,
//   Coins,
//   BriefcaseBusiness,
// } from "lucide-react";

// const getAmount = (...values) => {
//   for (const value of values) {
//     if (value === undefined || value === null || value === "") continue;
//     const raw =
//       typeof value === "object" && value.$numberDecimal !== undefined
//         ? value.$numberDecimal
//         : value;
//     const number = Number(raw);
//     if (Number.isFinite(number)) return number;
//   }
//   return 0;
// };

// const formatAmount = (value) => getAmount(value).toFixed(2);

// const TotalEarningBox = ({ user }) => {
//   const userId = user?.userId;
//   const isPromo = user?.role === "promo";

//   const [myTopupDisplay, setMyTopupDisplay] = useState(0);
//   const [promoEarning, setPromoEarning] = useState(() =>
//     userId ? localStorage.getItem(`promo_earning_${userId}`) : null
//   );
//   const [promoTopup, setPromoTopup] = useState(() =>
//     userId ? localStorage.getItem(`promo_topup_${userId}`) : null
//   );

//   const [isModalOpen, setIsModalOpen] = useState(false);
//   const [editType, setEditType] = useState("");
//   const [editLabel, setEditLabel] = useState("");
//   const [editValue, setEditValue] = useState("");
//   const [promoFieldOverrides, setPromoFieldOverrides] = useState(() => {
//     if (!userId) return {};
//     try {
//       return JSON.parse(localStorage.getItem(`promo_income_fields_${userId}`) || "{}");
//     } catch {
//       return {};
//     }
//   });
// const [autoCompoundProfit, setAutoCompoundProfit] = useState(0);
//   // Current income-wallet balances (available balances).
//   const currentIncome = useMemo(
//     () => ({
//       direct: getAmount(user?.directIncome, user?.directEarning),
//       level: getAmount(user?.levelIncome),
//       levelRoi: getAmount(user?.levelRoiIncome),
//       roi: getAmount(user?.roiIncome, user?.packageRoiIncome),
// autoCompound: autoCompoundProfit,
//     }),
// [user, autoCompoundProfit]
//   );

//   // Lifetime totals. Use the explicit total field where available, otherwise
//   // fall back to its current wallet field. Do not add current + lifetime values.
//   const lifetimeIncome = useMemo(
//     () => ({
//       direct: getAmount(user?.totalDirectIncome, user?.directIncome, user?.directEarning),
//       level: getAmount(user?.totalLevelIncome, user?.levelIncome),
//       levelRoi: getAmount(user?.totalLevelRoiIncome, user?.levelRoiIncome),
//       roi: getAmount(user?.totalRoiIncome, user?.roiIncome, user?.packageRoiIncome),
//  autoCompound: autoCompoundProfit,
//        reward: getAmount(user?.totalRewardIncome, user?.rewardIncome),
//       fastTrack: getAmount(user?.totalFastTrackIncome, user?.fastTrackIncome),
//       royalty: getAmount(
//         user?.totalRoyaltyPoolIncome,
//         user?.royaltyPoolIncome,
//         user?.poolIncome
//       ),
//       salary: getAmount(user?.salaryTotalIncome),
//     }),
// [user, autoCompoundProfit]
//   );

//   const calculatedTotal = Object.values(lifetimeIncome).reduce(
//     (sum, amount) => sum + amount,
//     0
//   );

//   // Prefer the component's full breakdown so newly added income types are not
//   // omitted by an older/stale totalEarnings field on the profile object.
//   const totalEarningDisplay = formatAmount(calculatedTotal);

//   useEffect(() => {
//     let cancelled = false;

//     const extractPackageList = (response) => {
//       const data = response?.data;
//       if (Array.isArray(data)) return data;
//       if (Array.isArray(data?.packages)) return data.packages;
//       if (Array.isArray(data?.data)) return data.data;
//       if (Array.isArray(data?.userPackages)) return data.userPackages;
//       return [];
//     };

//     const getPackageInvestment = (item) =>
//       getAmount(
//         item?.investmentAmount,
//         item?.packageAmount,
//         item?.amountInvested,
//         item?.principal,
//         item?.packagePrice,
//         item?.price,
//         item?.amount,
//         item?.investment,
//         item?.value
//       );

//     const fetchTotalInvestment = async () => {
//       if (!userId) {
//         setMyTopupDisplay(0);
//         return;
//       }

//       try {
//         // These are the two package-list endpoints exposed by package.js:
//         // normal packages: /user/:userId
//         // Auto Compound V2 packages: /auto-compound/:userId
//         const [normalResponse, autoCompoundResponse] = await Promise.all([
//           api.get(`/package/user/${encodeURIComponent(userId)}?t=${Date.now()}`),
//           api.get(`/package/auto-compound/${encodeURIComponent(userId)}?t=${Date.now()}`),
//         ]);

//         if (cancelled) return;

//         const normalPackages = extractPackageList(normalResponse);
//         const autoCompoundPackages = extractPackageList(autoCompoundResponse);

//         // Both endpoints return separate package collections, so count the
//         // purchase value from each collection exactly once.
//         const normalTotal = normalPackages.reduce(
//           (sum, item) => sum + Math.abs(getPackageInvestment(item)),
//           0
//         );
//         const autoCompoundTotal = autoCompoundPackages.reduce(
//           (sum, item) => sum + Math.abs(getPackageInvestment(item)),
//           0
//         );

//         const autoProfit = autoCompoundPackages.reduce(
//   (sum, pkg) => {
//     const currentBalance = getAmount(pkg.currentBalance);
//     const packageAmount = getAmount(pkg.packageAmount);

//     return sum + Math.max(0, currentBalance - packageAmount);
//   },
//   0
// );

// setAutoCompoundProfit(autoProfit);

//         setMyTopupDisplay(normalTotal + autoCompoundTotal);
//       } catch (error) {
//         console.error("Package investment fetch error in TotalEarningBox:", error);
//       }
//     };

//     fetchTotalInvestment();

//     return () => {
//       cancelled = true;
//     };
//   }, [userId]);

//   useEffect(() => {
//     setPromoEarning(
//       userId ? localStorage.getItem(`promo_earning_${userId}`) : null
//     );
//     setPromoTopup(
//       userId ? localStorage.getItem(`promo_topup_${userId}`) : null
//     );
//   }, [userId]);

//   useEffect(() => {
//     if (!userId) {
//       setPromoFieldOverrides({});
//       return;
//     }
//     try {
//       setPromoFieldOverrides(
//         JSON.parse(localStorage.getItem(`promo_income_fields_${userId}`) || "{}")
//       );
//     } catch {
//       setPromoFieldOverrides({});
//     }
//   }, [userId]);

//   const displayEarning = getAmount(
//     promoFieldOverrides.earning,
//     promoEarning !== null ? promoEarning : totalEarningDisplay
//   ).toFixed(2);
//   const displayTopup = getAmount(
//     promoFieldOverrides.topup,
//     promoTopup !== null ? promoTopup : myTopupDisplay
//   ).toFixed(2);

//   const handleTripleClick = (event, type, label, value) => {
//     if (!isPromo || event.detail !== 3) return;
//     setEditType(type);
//     setEditLabel(label);
//     setEditValue(formatAmount(value));
//     setIsModalOpen(true);
//   };

//   const getPromoFieldValue = (type, originalValue) =>
//     isPromo && promoFieldOverrides[type] !== undefined
//       ? formatAmount(promoFieldOverrides[type])
//       : formatAmount(originalValue);

//   const handleSavePromo = () => {
//     const numericValue = Number(editValue);
//     if (!userId || !Number.isFinite(numericValue) || numericValue < 0) return;

//     const value = formatAmount(numericValue);
//     const nextOverrides = { ...promoFieldOverrides, [editType]: value };
//     setPromoFieldOverrides(nextOverrides);
//     localStorage.setItem(`promo_income_fields_${userId}`, JSON.stringify(nextOverrides));

//     // Keep the original Total Income / My Investment override keys compatible.
//     if (editType === "earning") {
//       setPromoEarning(value);
//       localStorage.setItem(`promo_earning_${userId}`, value);
//     } else if (editType === "topup") {
//       setPromoTopup(value);
//       localStorage.setItem(`promo_topup_${userId}`, value);
//     }
//     setIsModalOpen(false);
//   };

//   const handleResetPromo = () => {
//     if (!userId) return;
//     const nextOverrides = { ...promoFieldOverrides };
//     delete nextOverrides[editType];
//     setPromoFieldOverrides(nextOverrides);
//     localStorage.setItem(`promo_income_fields_${userId}`, JSON.stringify(nextOverrides));

//     if (editType === "earning") {
//       setPromoEarning(null);
//       localStorage.removeItem(`promo_earning_${userId}`);
//     } else if (editType === "topup") {
//       setPromoTopup(null);
//       localStorage.removeItem(`promo_topup_${userId}`);
//     }
//     setIsModalOpen(false);
//   };

//   const cards = [
//     { title: "Direct Income", amount: currentIncome.direct, total: lifetimeIncome.direct, icon: Users, tone: "text-cyan-300", glow: "bg-cyan-400/10", border: "border-cyan-400/20" },
//     { title: "Level Income", amount: currentIncome.level, total: lifetimeIncome.level, icon: Network, tone: "text-blue-300", glow: "bg-blue-400/10", border: "border-blue-400/20" },
//     { title: "Level ROI Income", amount: currentIncome.levelRoi, total: lifetimeIncome.levelRoi, icon: Layers, tone: "text-violet-300", glow: "bg-violet-400/10", border: "border-violet-400/20" },
//     { title: "Package ROI Income", amount: currentIncome.roi, total: lifetimeIncome.roi, icon: Activity, tone: "text-emerald-300", glow: "bg-emerald-400/10", border: "border-emerald-400/20" },
//     { title: "Auto Compound Income", amount: currentIncome.autoCompound, total: lifetimeIncome.autoCompound, icon: Coins, tone: "text-amber-300", glow: "bg-amber-400/10", border: "border-amber-400/20" },
//     { title: "Salary Income", amount: 0, total: lifetimeIncome.salary, icon: BriefcaseBusiness, tone: "text-indigo-300", glow: "bg-indigo-400/10", border: "border-indigo-400/20" },
//   ];

//   return (
//     <>
//       <section className="relative mb-6 overflow-hidden rounded-[2px] border border-[#b99548]/25 bg-[#090d13] text-white shadow-[0_16px_45px_rgba(0,0,0,0.28)]">
//         <div className="pointer-events-none absolute -right-16 -top-24 h-56 w-56 rounded-full bg-[#c7a451]/[0.09] blur-3xl" />
//         <div className="pointer-events-none absolute bottom-0 left-1/3 h-px w-2/3 bg-gradient-to-r from-transparent via-[#d8b765]/40 to-transparent" />

//         <div className="relative flex items-center justify-between border-b border-white/[0.07] px-3 py-3 sm:px-4">
//           <div>
//             <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#e2c36e]">
//               Income Overview
//             </p>
          
//           </div>
//           {/* {isPromo && (
//             <span className="rounded-full border border-[#d3b15d]/30 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.15em] text-[#e2c36e]">
//               Promo edit enabled
//             </span>
//           )} */}
//         </div>

//         <div className="relative grid grid-cols-2 divide-x divide-white/[0.08]">
//           <button
//             type="button"
//             onClick={(event) => handleTripleClick(event, "earning", "Total Income", displayEarning)}
//             className={`group min-w-0 px-3 py-4 text-left transition-colors hover:bg-white/[0.025] sm:px-4 sm:py-5 ${isPromo ? "cursor-pointer" : "cursor-default"}`}
//             aria-label={isPromo ? "Double click to edit Total Income" : "Total Income"}
//           >
//             <div className="mb-3 flex items-center justify-between gap-2">
//               <span className="flex items-center gap-2 whitespace-nowrap text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400 sm:text-[10px]">
//                 <TrendingUp size={14} className="shrink-0 text-emerald-400" /> Total Income
//               </span>
//             </div>
//             <div className="flex items-start gap-1">
//               <span className="mt-1 text-sm font-semibold text-emerald-400 sm:text-base">$</span>
//               <span className="break-all text-[clamp(1.2rem,5vw,2rem)] font-semibold leading-none tracking-[-0.055em] text-white tabular-nums">{displayEarning}</span>
//             </div>
//           </button>

//           <button
//             type="button"
//             onClick={(event) => handleTripleClick(event, "topup", "My Investment", displayTopup)}
//             className={`group min-w-0 px-3 py-4 text-left transition-colors hover:bg-white/[0.025] sm:px-4 sm:py-5 ${isPromo ? "cursor-pointer" : "cursor-default"}`}
//             aria-label={isPromo ? "Double click to edit My Investment" : "My Investment"}
//           >
//             <div className="mb-3 flex items-center justify-between gap-2">
//               <span className="flex items-center gap-2 whitespace-nowrap text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400 sm:text-[10px]">
//                 <Wallet size={14} className="shrink-0 text-[#e2bd62]" /> My Investment
//               </span>
//             </div>
//             <div className="flex items-start gap-1">
//               <span className="mt-1 text-sm font-semibold text-[#e2bd62] sm:text-base">$</span>
//               <span className="break-all text-[clamp(1.2rem,5vw,2rem)] font-semibold leading-none tracking-[-0.055em] text-white tabular-nums">{displayTopup}</span>
//             </div>
//           </button>
//         </div>

//         <div className="relative border-t border-white/[0.07] px-3 py-2.5 sm:px-4">
//           <div className="mb-2 flex items-center gap-2">
//             <Sparkles size={13} className="text-[#d8b765]" />
//             <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#d8b765]">
//               Income Breakdown
//             </p>
//           </div>
//           <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
//             {cards.map(({ title, total, icon: Icon, tone, glow, border }) => {
//               const fieldKey = `card:${title}`;
//               const shownTotal = getPromoFieldValue(fieldKey, total);
//               return (
//               <div
//                 key={title}
//                 onClick={(event) => handleTripleClick(event, fieldKey, title, shownTotal)}
//                 className={`min-w-0 rounded-xl border ${border} bg-white/[0.025] p-2.5 sm:p-3 ${isPromo ? "cursor-pointer select-none" : ""}`}
//                 title={isPromo ? "Triple-click to edit" : undefined}
//               >
//                 <div className="flex items-center gap-1.5">
//                   <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${glow} ${tone}`}>
//                     <Icon size={14} />
//                   </span>
//                   <p className="min-w-0 text-[9px] font-bold uppercase leading-tight tracking-[0.08em] text-slate-400">
//                     {title}
//                   </p>
//                 </div>
//                 <p className="mt-2 break-all text-[13px] font-semibold text-white tabular-nums">
//                   ${shownTotal}
//                 </p>
//               </div>
//               );
//             })}
//           </div>
//           {/* <div className="mt-3 flex items-center justify-between rounded-xl border border-[#d3b15d]/20 bg-[#d3b15d]/[0.05] px-3 py-2.5">
//             <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#d8b765]">
//               Total lifetime income
//             </span>
//             <span className="text-sm font-bold text-white tabular-nums">
//               ${formatAmount(calculatedTotal)}
//             </span>
//           </div> */}
//         </div>

//         {isPromo && (
//           <div className="border-t border-white/[0.07] px-4 py-2.5 text-center text-[10px] text-slate-500 sm:px-5">
//             {/* Triple-click any amount to customise its display */}
//           </div>
//         )}
//       </section>

//       {isModalOpen && isPromo && (
//         <div
//           className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
//           onMouseDown={(event) => {
//             if (event.target === event.currentTarget) setIsModalOpen(false);
//           }}
//         >
//           <div className="w-full max-w-[390px] overflow-hidden rounded-[22px] border border-[#d3b15d]/30 bg-[#0b1018] shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
//             <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
//               <div>
//                 <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#d7b65f]">Promo controls</p>
//                 <h2 className="mt-1 text-lg font-semibold text-white">
//                   Edit {editLabel}
//                 </h2>
//               </div>
//               <button
//                 type="button"
//                 onClick={() => setIsModalOpen(false)}
//                 className="rounded-xl border border-white/10 p-2 text-slate-400 transition hover:border-white/20 hover:text-white"
//                 aria-label="Close"
//               >
//                 <X size={17} />
//               </button>
//             </div>

//             <div className="p-5">
//               <label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
//                 Custom amount (USD)
//               </label>
//               <div className="flex items-center rounded-xl border border-white/10 bg-[#111925] px-4 transition focus-within:border-[#d3b15d]/70">
//                 <span className="mr-2 text-lg font-semibold text-[#d9b960]">$</span>
//                 <input
//                   type="number"
//                   min="0"
//                   step="0.01"
//                   value={editValue}
//                   onChange={(event) => setEditValue(event.target.value)}
//                   className="w-full bg-transparent py-3.5 text-lg font-semibold text-white outline-none placeholder:text-slate-600"
//                   placeholder="0.00"
//                   autoFocus
//                 />
//               </div>
//               <p className="mt-2 text-[10px] leading-relaxed text-slate-500">
//                 This changes only the displayed value for this promo user on this browser.
//               </p>

//               <div className="mt-5 grid grid-cols-2 gap-2.5">
//                 <button
//                   type="button"
//                   onClick={handleResetPromo}
//                   className="flex items-center justify-center gap-2 rounded-xl border border-rose-500/25 bg-rose-500/[0.07] px-3 py-3 text-xs font-bold text-rose-300 transition hover:bg-rose-500/[0.13]"
//                 >
//                   <RotateCcw size={14} /> Reset original
//                 </button>
//                 <button
//                   type="button"
//                   onClick={handleSavePromo}
//                   disabled={!editValue.trim() || !Number.isFinite(Number(editValue)) || Number(editValue) < 0}
//                   className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#c5a04c] to-[#ecd58c] px-3 py-3 text-xs font-extrabold text-[#17130a] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-40"
//                 >
//                   <Check size={15} /> Save amount
//                 </button>
//               </div>
//             </div>
//           </div>
//         </div>
//       )}
//     </>
//   );
// };

// export default TotalEarningBox;


import React, { useEffect, useMemo, useState } from "react";
import api from "../../api/axios";
import { Eye, EyeOff, AlertCircle, TrendingUp, Landmark } from "lucide-react";
import QuickActions from "./QuickActions";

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

const TotalEarningBox = ({ user, onDepositClick }) => {
  const userId = user?.userId;
  const [capital, setCapital] = useState(0);
  const [autoCompoundProfit, setAutoCompoundProfit] = useState(0);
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
    ];
    return incomeFields.reduce((sum, amount) => sum + amount, 0);
  }, [user, autoCompoundProfit]);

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
        setHasPackage(false);
        return;
      }

      try {
        setPackageLoadError(false);
        const [normalResponse, autoCompoundResponse] = await Promise.all([
          api.get(`/package/user/${encodeURIComponent(userId)}?t=${Date.now()}`),
          api.get(`/package/auto-compound/${encodeURIComponent(userId)}?t=${Date.now()}`),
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

  return (
    <section className="relative mb-6 overflow-hidden rounded-[28px] border border-violet-400/25 bg-gradient-to-br from-[#302064] via-[#171536] to-[#101b35] p-4 text-white shadow-[0_18px_48px_rgba(0,0,0,0.38)] sm:rounded-[32px] sm:p-6">
      <div className="pointer-events-none absolute -right-12 -top-24 h-64 w-64 rounded-full border border-violet-200/[0.08]" />
      <div className="pointer-events-none absolute -right-4 -top-14 h-48 w-48 rounded-full border border-violet-200/[0.07]" />
      <div className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-cyan-400/[0.07] blur-3xl" />

      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm font-semibold text-violet-100/80 sm:text-base">
            <span>Total balance</span>
            <button
              type="button"
              onClick={() => setShowBalance((value) => !value)}
              aria-label={showBalance ? "Hide total balance" : "Show total balance"}
              className="rounded-full p-1 text-violet-200/70 transition hover:bg-white/10 hover:text-white"
            >
              {showBalance ? <Eye size={19} /> : <EyeOff size={19} />}
            </button>
          </div>
          <p className="mt-2 text-[clamp(2.35rem,9vw,3.65rem)] font-extrabold leading-none tracking-[-0.065em] tabular-nums">
            {showBalance ? `$${formatAmount(walletBalance)}` : masked}
          </p>
        </div>

        <div className={`flex shrink-0 items-center gap-2 rounded-full border px-3 py-2 text-[11px] font-bold sm:px-4 sm:text-sm ${
          hasPackage
            ? "border-emerald-300/30 bg-emerald-400/[0.08] text-emerald-200"
            : "border-amber-300/35 bg-amber-400/[0.07] text-amber-300"
        }`}>
          {hasPackage ? (
            <TrendingUp size={15} />
          ) : (
            <AlertCircle size={15} />
          )}
          {hasPackage ? "Active package" : "No package"}
        </div>
      </div>

      <div className="relative mt-5 grid grid-cols-2 overflow-hidden rounded-[22px] border border-white/[0.12] bg-[#0b0d20]/80 sm:mt-6 sm:rounded-[25px]">
        <div className="min-w-0 border-r border-white/[0.10] px-3 py-4 sm:px-5 sm:py-5">
          <div className="flex items-center gap-2 text-[12px] font-medium text-violet-100/70 sm:text-sm">
            <Landmark size={17} className="shrink-0 text-violet-300" />
            <span>Capital</span>
          </div>
          <p className="mt-2 break-all text-[clamp(1.35rem,5vw,1.8rem)] font-bold leading-none tracking-[-0.04em] tabular-nums">
            {showBalance ? `$${formatAmount(capital)}` : masked}
          </p>
        </div>

        <div className="min-w-0 px-3 py-4 sm:px-5 sm:py-5">
          <div className="flex items-center gap-2 text-[12px] font-medium text-violet-100/70 sm:text-sm">
            <TrendingUp size={17} className="shrink-0 text-cyan-300" />
            <span>Profit</span>
          </div>
          <p className="mt-2 break-all text-[clamp(1.35rem,5vw,1.8rem)] font-bold leading-none tracking-[-0.04em] tabular-nums">
            {showBalance ? `$${formatAmount(profit)}` : masked}
          </p>
        </div>
      </div>

      <QuickActions onDepositClick={onDepositClick} />

      {packageLoadError && (
        <p className="relative mt-2 text-[10px] text-amber-200/80">
          Package details could not be refreshed. Capital may be temporarily outdated.
        </p>
      )}
    </section>
  );
};

export default TotalEarningBox;
