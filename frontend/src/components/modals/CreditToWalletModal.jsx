
import React, { useEffect, useMemo, useState } from "react";
import api from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import SuccessModal from "./SuccessModal";

import Swal from "sweetalert2";

import {
  X,
  Eye,
  EyeOff,
  Zap,
  Users,
  ShieldCheck,
  Wallet,
  ArrowUpRight,
  LockKeyhole,
  Clock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Gift,
  Trophy,
} from "lucide-react";

// FORMAT AMOUNT
const formatExact = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number.toFixed(4) : "0.0000";
};

// GLOBAL ACHIEVEMENT LEVEL CONFIG
// TEAM REQUIREMENTS ARE CUMULATIVE
// DIRECT REQUIREMENTS ARE NOT DISPLAYED
// ==========================================

const GLOBAL_LEVEL_CONFIG = [
  { level: 1, requiredGlobalTeam: 10, totalReward: 10, dailyAmount: 1.00, payoutDays: 10 },
  { level: 2, requiredGlobalTeam: 30, totalReward: 15, dailyAmount: 1.50, payoutDays: 10 },
  { level: 3, requiredGlobalTeam: 70, totalReward: 25, dailyAmount: 2.50, payoutDays: 10 },
  { level: 4, requiredGlobalTeam: 150, totalReward: 50, dailyAmount: 2.50, payoutDays: 20 },
  { level: 5, requiredGlobalTeam: 310, totalReward: 80, dailyAmount: 4.00, payoutDays: 20 },
  { level: 6, requiredGlobalTeam: 630, totalReward: 150, dailyAmount: 5.00, payoutDays: 30 },
  { level: 7, requiredGlobalTeam: 1150, totalReward: 200, dailyAmount: 6.66, payoutDays: 30 },
  { level: 8, requiredGlobalTeam: 1970, totalReward: 350, dailyAmount: 350 / 40, payoutDays: 40 },
  { level: 9, requiredGlobalTeam: 3090, totalReward: 550, dailyAmount: 11.00, payoutDays: 50 },
  { level: 10, requiredGlobalTeam: 4510, totalReward: 800, dailyAmount: 16.00, payoutDays: 50 },
  { level: 11, requiredGlobalTeam: 6330, totalReward: 1100, dailyAmount: 22.00, payoutDays: 50 },
  { level: 12, requiredGlobalTeam: 8550, totalReward: 1400, dailyAmount: 1400 / 60, payoutDays: 60 },
  { level: 13, requiredGlobalTeam: 11170, totalReward: 1600, dailyAmount: 1600 / 60, payoutDays: 60 },
  { level: 14, requiredGlobalTeam: 14090, totalReward: 1900, dailyAmount: 1900 / 60, payoutDays: 60 },
  { level: 15, requiredGlobalTeam: 17410, totalReward: 2100, dailyAmount: 35.00, payoutDays: 60 },
  { level: 16, requiredGlobalTeam: 21230, totalReward: 2500, dailyAmount: 2500 / 60, payoutDays: 60 },
  { level: 17, requiredGlobalTeam: 25450, totalReward: 3000, dailyAmount: 3000 / 65, payoutDays: 65 },
  { level: 18, requiredGlobalTeam: 30170, totalReward: 3500, dailyAmount: 3500 / 65, payoutDays: 65 },
  { level: 19, requiredGlobalTeam: 35490, totalReward: 4000, dailyAmount: 4000 / 65, payoutDays: 65 },
  { level: 20, requiredGlobalTeam: 41490, totalReward: 5000, dailyAmount: 5000 / 70, payoutDays: 70 }
];

// ==========================================

// INCOME BOX
const IncomeBox = ({
  title,
  icon: Icon,
  color,
  earned,
  value,
  onChange,
  disabled,
}) => {
  const available = Math.max(0, Number(earned) || 0);

  return (
    <div
      className="overflow-hidden rounded-2xl border p-4 transition-all duration-300"
      style={{
        backgroundColor: "#080808",
        borderColor: `${color}45`,
      }}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border"
            style={{
              backgroundColor: `${color}12`,
              borderColor: `${color}40`,
              color,
            }}
          >
            <Icon size={20} />
          </div>

          <div className="min-w-0">
            <h3 className="text-xs font-extrabold tracking-wider text-white">
              {title}
            </h3>

            <p className="mt-1 text-[10px] leading-relaxed text-gray-400">
              Available balance{" "}
              <span className="font-bold text-emerald-400">
                ${formatExact(available)}
              </span>
            </p>
          </div>
        </div>

        <div className="w-[145px] shrink-0 sm:w-[175px]">
          <div className="mb-1 flex items-center justify-between">
            <span className="text-[9px] font-bold uppercase tracking-wider text-gray-500">
              Amount
            </span>

            <button
              type="button"
              disabled={disabled || available <= 0}
              onClick={() => onChange(formatExact(available))}
              className="rounded-md border border-violet-400/40 bg-violet-400/10 px-2.5 py-1 text-[9px] font-black text-violet-200 transition hover:bg-violet-400/20 disabled:cursor-not-allowed disabled:opacity-40"
            >
              MAX
            </button>
          </div>

          <div
            className="flex items-center rounded-lg border px-2"
            style={{
              backgroundColor: "#000",
              borderColor: `${color}50`,
            }}
          >
            <span
              className="mr-1 text-sm font-bold"
              style={{ color }}
            >
              $
            </span>

            <input
              type="number"
              min="0"
              max={available}
              step="0.0001"
              value={value}
              disabled={disabled}
              onChange={(e) => onChange(e.target.value)}
              placeholder="0.0000"
              aria-label={`${title} credit amount`}
              className="w-full min-w-0 bg-transparent py-2.5 text-right text-xs font-bold text-white outline-none placeholder:text-gray-600 disabled:opacity-50"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

// COMPACT GLOBAL ACHIEVEMENT LEVEL CARD
//
// FOUR AMOUNTS IN ONE ROW:
// 1. Total Reward
// 2. Earned So Far
// 3. Withdrawn / Requested
// 4. Available to Withdraw
//
// Only Global Team qualified levels are displayed.
// ==========================================

const GlobalAchievementBox = ({
  level,
  globalTeamCount,
  amount,
  onChange,
  disabled
}) => {
  // Currently available Global Achievement balance.
  const creditedBalance = Math.max(
    0,
    Number(level.creditedBalance) || 0
  );

  // Maximum reward configured for this level.
  const totalReward = Math.max(
    0,
    Number(level.totalReward) || 0
  );

  // Total amount ever credited by the daily payout cron.
  const totalEarned = Math.max(
    0,
    Number(level.totalCredited) || 0
  );

  // Withdrawal requests deduct creditedBalance,
  // while totalCredited remains unchanged.
  const withdrawnOrRequested = Math.max(
    0,
    totalEarned - creditedBalance
  );

  const requiredTeam = Math.max(
    0,
    Number(level.requiredGlobalTeam) || 0
  );

  const currentTeam = Math.max(
    0,
    Number(globalTeamCount) || 0
  );

  // Live Team count or saved teamQualified flag.
  const teamQualified =
    Boolean(level.teamQualified) ||
    (
      requiredTeam > 0 &&
      currentTeam >= requiredTeam
    );

  // Do not render levels whose Team requirement is incomplete.
  if (!teamQualified) {
    return null;
  }

  const completed = Boolean(level.completed);
  const payoutStarted = Boolean(level.payoutStartAt);

  const status = completed
    ? "COMPLETED"
    : payoutStarted
      ? "PAYOUT ACTIVE"
      : "TEAM QUALIFIED";

  const statusClass = completed
    ? "border-blue-400/30 bg-blue-400/10 text-blue-300"
    : payoutStarted
      ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
      : "border-amber-400/30 bg-amber-400/10 text-amber-200";

  // Four amount cards.
  const statCards = [
    {
      label: "TOTAL REWARD",
      value: totalReward,
      cardClass: "border-blue-400/20 bg-blue-400/[0.07]",
      valueClass: "text-blue-300"
    },
    // {
    //   label: "EARNED SO FAR",
    //   value: totalEarned,
    //   cardClass: "border-cyan-400/20 bg-cyan-400/[0.07]",
    //   valueClass: "text-cyan-300"
    // },
    // {
    //   label: "WITHDRAWN / REQUESTED",
    //   value: withdrawnOrRequested,
    //   cardClass: "border-amber-400/20 bg-amber-400/[0.07]",
    //   valueClass: "text-amber-300"
    // },
    {
      label: "AVAILABLE",
      value: creditedBalance,
      cardClass: "border-emerald-400/20 bg-emerald-400/[0.07]",
      valueClass: "text-emerald-300"
    }
  ];

  return (
    <div className="overflow-hidden rounded-[18px] border border-violet-400/20 bg-gradient-to-br from-[#171a2b] via-[#14172a] to-[#111321] shadow-[0_10px_30px_rgba(0,0,0,.16)]">

      {/* LEVEL HEADER - PRESERVED */}

      <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] bg-gradient-to-r from-[#211b42] via-[#171a30] to-[#111321] px-3 py-3 sm:px-4">

        <div className="flex min-w-0 items-center gap-2.5">

          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet-300/25 bg-violet-400/10 text-violet-300">
            <Trophy size={17} />
          </div>

          <div className="min-w-0">
            <h3 className="text-sm font-black text-white">
              GLOBAL LEVEL {level.level}
            </h3>

            <p className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              Team achievement reward
            </p>
          </div>

        </div>

        <span
          className={`shrink-0 rounded-full border px-2 py-1 text-[8px] font-black tracking-wider ${statusClass}`}
        >
          {status}
        </span>

      </div>

      <div className="space-y-3 p-2.5 sm:p-3">

        {/* FOUR AMOUNT BOXES - SAME ROW */}

        <div className="grid grid-cols-4 gap-1.5 sm:gap-2">

          {statCards.map((stat) => (
            <div
              key={stat.label}
              className={`min-w-0 rounded-lg border px-1.5 py-2 sm:rounded-xl sm:px-2.5 sm:py-2.5 ${stat.cardClass}`}
              title={stat.label}
            >
              <p className="min-h-[22px] break-words text-center text-[7px] font-extrabold leading-tight tracking-wide text-slate-400 sm:min-h-[24px] sm:text-[8px]">
                {stat.label}
              </p>

              <p className={`mt-1 break-all text-center text-[10px] font-black leading-tight sm:text-sm ${stat.valueClass}`}>
                ${formatExact(stat.value)}
              </p>
            </div>
          ))}

        </div>

        {/* WITHDRAWAL INPUT */}

        <div className="rounded-xl border border-fuchsia-300/20 bg-gradient-to-r from-violet-500/[0.10] to-fuchsia-500/[0.07] p-3">

          <div className="flex items-center justify-between gap-2">

            <p className="text-[9px] font-extrabold uppercase tracking-wider text-slate-300">
              Withdrawal Amount
            </p>

            <button
              type="button"
              disabled={disabled || creditedBalance <= 0}
              onClick={() => onChange(formatExact(creditedBalance))}
              className="rounded-md border border-violet-300/30 bg-violet-400/10 px-3 py-1.5 text-[9px] font-black text-violet-200 transition hover:bg-violet-400/20 disabled:cursor-not-allowed disabled:opacity-40"
            >
              MAX
            </button>

          </div>

          <div className="mt-2 flex items-center rounded-lg border border-violet-300/20 bg-[#080b18] px-3">

            <span className="mr-2 text-sm font-bold text-violet-300">
              $
            </span>

            <input
              type="number"
              min="0"
              // max={creditedBalance}
              max={totalReward}
              step="0.0001"
              value={amount}
              // disabled={disabled || creditedBalance <= 0}
              disabled={disabled}
              onChange={(e) => onChange(e.target.value)}
              placeholder="0.0000"
              className="w-full bg-transparent py-3 text-right text-sm font-bold text-white outline-none placeholder:text-slate-700 disabled:opacity-40"
            />

          </div>

          <p className="mt-1.5 text-[8px] leading-relaxed text-slate-500">
            Withdrawn / requested amount is calculated from earned income minus available balance.
          </p>

        </div>

      </div>

    </div>
  );
};

// ==========================================

// MAIN CREDIT TO WALLET MODAL
const CreditToWalletModal = ({ onClose, mode = "modal" }) => {
  const isPage = mode === "page";
  const handleClose = () => onClose?.();
  const { user, token } = useAuth();

  const isLeaderRole = String(user?.role || "").trim().toLowerCase() === "leader";

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  const [walletData, setWalletData] = useState({
    directIncome: 0,
    levelIncome: 0,
    globalAchievementBalance: 0,
    globalAchievementLevels: [],
    balance: 0,
  });

  const [directAmount, setDirectAmount] = useState("");
  const [levelAmount, setLevelAmount] = useState("");
  const [globalAmounts, setGlobalAmounts] = useState({});
  const [globalTeamCount, setGlobalTeamCount] = useState(0);
  const [teamProgressLoaded, setTeamProgressLoaded] = useState(false);

  // ==========================================
// EXPECTED GLOBAL POOL REWARD
// SAME GLOBAL TEAM CONDITION AS WITHDRAWAL
// DISPLAY ONLY - NOT ACTUAL WALLET CREDIT
// ==========================================

const expectedGlobalPool = useMemo(() => {
  return walletData.globalAchievementLevels.reduce((total, level) => {
    const requiredTeam = Number(level.requiredGlobalTeam) || 0;
    const currentTeam = Number(globalTeamCount) || 0;

    const teamQualified =
      Boolean(level.teamQualified) ||
      (requiredTeam > 0 && currentTeam >= requiredTeam);

    if (!teamQualified) return total;

    return total + (Number(level.totalReward) || 0);
  }, 0);
}, [walletData.globalAchievementLevels, globalTeamCount]);

const displayAvailableBalance =
  Number(walletData.balance || 0) + expectedGlobalPool;

  const [transactionPassword, setTransactionPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

    const [successModalOpen, setSuccessModalOpen] = useState(false);
  
      const [withdrawalSuccessDetails, setWithdrawalSuccessDetails] =
        useState({
          amount: 0,
          userId: "",
          name: ""
        });

  const [salaryInfo, setSalaryInfo] = useState(null);
  const [claimingSalary, setClaimingSalary] = useState(false);

  const [inlineMessage, setInlineMessage] = useState("");
  const [isError, setIsError] = useState(false);

  // SELECTED GLOBAL ACHIEVEMENT LEVELS
  const selectedGlobalLevels = useMemo(() => {
    return Object.entries(globalAmounts)
      .map(([level, amount]) => ({
        level: Number(level),
        amount: Number(amount) || 0,
      }))
      .filter((item) => item.amount > 0);
  }, [globalAmounts]);

  const globalSelectedTotal = useMemo(() => {
    return selectedGlobalLevels.reduce(
      (total, item) => total + item.amount,
      0
    );
  }, [selectedGlobalLevels]);

  // TOTAL CREDIT
  const totalSelection = useMemo(() => {
    return (
      (Number(directAmount) || 0) +
      (Number(levelAmount) || 0) +
      globalSelectedTotal
    );
  }, [directAmount, levelAmount, globalSelectedTotal]);

  // FETCH WALLET DATA
  const fetchWalletData = async () => {
    try {
      setFetching(true);

      const res = await api.get("/wallet/info", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const savedLevels = Array.isArray(res.data.globalAchievementLevels)
        ? res.data.globalAchievementLevels
        : [];

      // Merge saved progress with the same 20 configured levels as Withdrawal.
      const mergedLevels = GLOBAL_LEVEL_CONFIG.map((config) => {
        const saved =
          savedLevels.find((item) => Number(item.level) === config.level) || {};

        return {
          ...config,
          ...saved,
          requiredGlobalTeam: config.requiredGlobalTeam,
          totalReward: config.totalReward,
          dailyAmount: Number(saved.dailyAmount ?? config.dailyAmount),
          payoutDays: Number(saved.payoutDays ?? config.payoutDays),
          creditedBalance: Number(saved.creditedBalance || 0),
          totalCredited: Number(saved.totalCredited || 0),
          installmentsPaid: Number(saved.installmentsPaid || 0),
          payoutStartAt: saved.payoutStartAt || null,
          teamQualified: Boolean(saved.teamQualified),
          directQualified: Boolean(saved.directQualified),
          completed: Boolean(saved.completed),
        };
      });

      setWalletData({
        directIncome: Number(res.data.directIncome) || 0,
        levelIncome: Number(res.data.levelIncome) || 0,
        globalAchievementBalance:
          Number(res.data.globalAchievementBalance) || 0,
        globalAchievementLevels: mergedLevels,
        balance: Number(res.data.availableBalance) || 0,
      });

      setGlobalAmounts((previous) => {
        const next = {};
        mergedLevels.forEach((level) => {
          const levelNumber = Number(level.level);
          next[levelNumber] = previous[levelNumber] || "";
        });
        return next;
      });

      // Use the same live Global Team progress endpoint as Withdrawal.
      try {
        const progressResponse = await api.get(
          "/community/global-level-progress",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            params: { t: Date.now() },
          }
        );

        if (progressResponse.data?.success) {
          setGlobalTeamCount(
            Number(progressResponse.data.globalTeamCount) || 0
          );
          setTeamProgressLoaded(true);
        } else {
          setTeamProgressLoaded(false);
          setGlobalTeamCount(0);
        }
      } catch (teamError) {
        console.error(
          "Global Team progress fetch error:",
          teamError.response?.data || teamError.message
        );
        setTeamProgressLoaded(false);
        setGlobalTeamCount(0);
      }
    } catch (error) {
      console.error("Wallet fetch error:", error);

      setInlineMessage(
        error.response?.data?.message ||
          "Unable to load wallet information. Please try again."
      );
      setIsError(true);
    } finally {
      setFetching(false);
    }
  };

  // FETCH SALARY DATA
  const fetchSalaryData = async () => {
    if (!user?.userId || !token) return;

    try {
      const res = await api.get(
        `/user/salary-progress/${encodeURIComponent(user.userId)}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setSalaryInfo(res.data?.data || null);
    } catch (error) {
      console.error("Salary fetch error:", error);
      setSalaryInfo(null);
    }
  };

  useEffect(() => {
    if (!token) {
      setFetching(false);
      setInlineMessage("Your session has expired. Please login again.");
      setIsError(true);
      return;
    }

    fetchWalletData();
    fetchSalaryData();
  }, [token, user?.userId]);

  // AMOUNT INPUT HANDLER
  const handleAmountChange = (setter, value) => {
    if (value === "" || /^\d*\.?\d{0,4}$/.test(value)) {
      setter(value);
      setInlineMessage("");
      setIsError(false);
    }
  };

  // GLOBAL ACHIEVEMENT AMOUNT INPUT HANDLER
  const handleGlobalAmountChange = (levelNumber, value) => {
    // if (value === "" || /^\\d*\\.?\\d{0,4}$/.test(value)) {
    if (value === "" || /^\d*\.?\d{0,4}$/.test(value)) {
      setGlobalAmounts((previous) => ({
        ...previous,
        [levelNumber]: value,
      }));
      setInlineMessage("");
      setIsError(false);
    }
  };

  // CLAIM MONTHLY SALARY
  const handleClaimSalary = async () => {
    if (claimingSalary || loading || !token) return;

    setClaimingSalary(true);

    try {
      const res = await api.post(
        "/wallet/claim-salary",
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      await Swal.fire({
        icon: "success",
        title: "Salary Claimed!",
        text:
          res.data?.message ||
          "Your monthly salary has been claimed successfully.",
        background: "#111321",
        color: "#ffffff",
        confirmButtonColor: "#8b5cf6",
      });

      await Promise.all([fetchSalaryData(), fetchWalletData()]);
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Claim Failed",
        text:
          error.response?.data?.message ||
          error.message ||
          "Unable to claim salary. Please try again.",
        background: "#111321",
        color: "#ffffff",
        confirmButtonColor: "#8b5cf6",
      });
    } finally {
      setClaimingSalary(false);
    }
  };

  // CREDIT SUBMISSION
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isLeaderRole || loading || fetching) return;

    if (!token) {
      setInlineMessage("Your session has expired. Please login again.");
      setIsError(true);
      return;
    }

    const direct = Number(directAmount) || 0;
    const level = Number(levelAmount) || 0;
    const total = direct + level + globalSelectedTotal;

    // VALIDATE AMOUNTS
    if (
      !Number.isFinite(direct) ||
      !Number.isFinite(level) ||
      direct < 0 ||
      level < 0
    ) {
      setInlineMessage("Please enter valid credit amounts.");
      setIsError(true);
      return;
    }

    // INDIVIDUAL INCOME VALIDATION
    if (direct > walletData.directIncome) {
      setInlineMessage(
        `Direct income available is only $${formatExact(walletData.directIncome)}.`
      );
      setIsError(true);
      return;
    }

    if (level > walletData.levelIncome) {
      setInlineMessage(
        `Level income available is only $${formatExact(walletData.levelIncome)}.`
      );
      setIsError(true);
      return;
    }


    // VALIDATE EACH SELECTED GLOBAL ACHIEVEMENT LEVEL
    for (const selected of selectedGlobalLevels) {
      const levelInfo = walletData.globalAchievementLevels.find(
        (item) => Number(item.level) === selected.level
      );
      const available = Number(levelInfo?.creditedBalance || 0);

      if (selected.amount > available) {
        setInlineMessage(
          `Global Achievement Level ${selected.level} available balance is only $${formatExact(available)}.`
        );
        setIsError(true);
        return;
      }
    }

    // MINIMUM CREDIT
    if (total < 1) {
      setInlineMessage("Minimum credit amount is $1.");
      setIsError(true);
      return;
    }

    // TOTAL BALANCE VALIDATION
    if (total > walletData.balance) {
      setInlineMessage(
        `Insufficient total balance. Available: $${formatExact(walletData.balance)}`
      );
      setIsError(true);
      return;
    }

    // TRANSACTION PASSWORD
    if (!transactionPassword.trim()) {
      setInlineMessage("Please enter your transaction password.");
      setIsError(true);
      return;
    }

    setLoading(true);
    setInlineMessage("");
    setIsError(false);

    try {
      const response = await api.post(
        "/wallet/credit-to-wallet",
        {
          amount: Number(total.toFixed(4)),
          transactionPassword,
          details: {
            direct: directAmount || "0",
            level: levelAmount || "0",
            globalAchievement: selectedGlobalLevels,
          },
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Credit request failed."
        );
      }

      // await Swal.fire({
      //   icon: "success",
      //   title: "Credit Successful!",
      //   text:
      //     response.data.message ||
      //     "Your funds have been credited successfully.",
      //   background: "#111321",
      //   color: "#ffffff",
      //   confirmButtonColor: "#8b5cf6",
      //   confirmButtonText: "Continue",
      // });
   setWithdrawalSuccessDetails({
  amount: total,
  userId: user?.userId || "",
  name: user?.name || "",
});

setSuccessModalOpen(true);

// Yahan handleClose() MAT lagana.

     } catch (error) {
      console.error("Credit to wallet error:", error);

      const errorMsg =
        error.response?.data?.message ||
        error.message ||
        "Something went wrong. Please try again.";

      setInlineMessage(errorMsg);
      setIsError(true);
    } finally {
      setLoading(false);
    }
  };

  const salaryMonthsPaid = Number(salaryInfo?.salaryMonthsPaid || 0);

  const canShowSalary =
    salaryInfo?.status === "qualified" && salaryMonthsPaid < 6;

  // UI
  return (
    <div
      className={
        isPage
          ? "mx-auto min-h-[calc(100vh-5rem)] w-full max-w-4xl rounded-[26px] border border-violet-400/20 bg-[#111321] shadow-[0_24px_80px_rgba(0,0,0,.38)]"
          : "fixed inset-0 z-[99999] flex items-end justify-center bg-[#050611]/85 p-0 backdrop-blur-md sm:items-center sm:p-5"
      }
      onMouseDown={
        !isPage
          ? (e) => {
              if (e.target === e.currentTarget && !loading && !claimingSalary) {
                handleClose();
              }
            }
          : undefined
      }
    >
      <div
        className={
          isPage
            ? "relative flex w-full flex-col"
            : "flex max-h-[95dvh] w-full max-w-[480px] flex-col overflow-hidden rounded-t-[26px] border border-violet-400/20 bg-[#111321] shadow-[0_24px_80px_rgba(0,0,0,.58)] sm:max-h-[92dvh] sm:rounded-[26px]"
        }
      >

        {/* HEADER - SAME STRUCTURE AS WITHDRAWAL */}
        <div className="relative shrink-0 overflow-hidden border-b border-white/[0.07] bg-gradient-to-r from-[#211b42] via-[#171a30] to-[#111321] px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-violet-300/25 bg-violet-400/10 text-violet-300">
              <Wallet size={21} />
            </div>

            <div>
              <p className="text-[9px] font-extrabold uppercase tracking-[0.25em] text-violet-300">
                Nexa Global
              </p>
              <h2 className="mt-1 text-base font-black tracking-wide text-white">
                CREDIT TO WALLET
              </h2>
              <p className="mt-1 text-[9px] font-semibold tracking-[0.18em] text-gray-500">
                SECURE CREDIT CENTER
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={loading || claimingSalary}
            className="absolute right-5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg border border-white/10 text-gray-400 transition hover:border-violet-300/40 hover:bg-white/5 hover:text-white disabled:opacity-40"
          >
            <X size={19} />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="flex-1 space-y-5 overflow-y-auto bg-[#111321] px-4 py-5 sm:px-5">

            {/* AVAILABLE BALANCE */}
            <div className="rounded-2xl border border-violet-400/20 bg-[#171a29] p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Wallet size={16} className="text-violet-300" />
                  <p className="text-[10px] font-extrabold tracking-widest text-gray-400">
                    AVAILABLE INCOME BALANCE
                  </p>
                </div>

                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-[9px] font-bold text-emerald-400">
                  AVAILABLE
                </span>
              </div>

              <p className="mt-4 text-3xl font-black tracking-tight text-white">
                <span className="text-violet-400">$</span>
                {/* {fetching ? "------" : formatExact(walletData.balance)} */}
                {fetching ? "------" : formatExact(displayAvailableBalance)}
              </p>

              <p className="mt-2 text-[10px] text-gray-500">
                Transfer your eligible income into your fund wallet.
              </p>
            </div>

            {/* INCOME SECTION */}
            <div>
              <div className="mb-3">
                <h3 className="text-xs font-black tracking-widest text-white">
                  SELECT INCOME
                </h3>

                <p className="mt-1 text-[10px] text-gray-500">
                  Choose the amount from each available income source.
                </p>
              </div>

              <div className="space-y-3">
                <IncomeBox
                  title="DIRECT INCOME"
                  icon={Zap}
                  color="#a78bfa"
                  earned={walletData.directIncome}
                  value={directAmount}
                  onChange={(value) =>
                    handleAmountChange(setDirectAmount, value)
                  }
                  disabled={loading || fetching}
                />

                <IncomeBox
                  title="LEVEL INCOME"
                  icon={Users}
                  color="#60a5fa"
                  earned={walletData.levelIncome}
                  value={levelAmount}
                  onChange={(value) =>
                    handleAmountChange(setLevelAmount, value)
                  }
                  disabled={loading || fetching}
                />

              </div>
            </div>

            {/* GLOBAL ACHIEVEMENT - SAME AS WITHDRAWAL */}
            <div>
              <div className="mb-3">
                <div className="flex items-center gap-2">
                  <Trophy size={17} className="text-violet-300" />
                  <h3 className="text-xs font-black tracking-widest text-white">
                    GLOBAL TEAM LEVEL REWARDS
                  </h3>
                </div>
                <p className="mt-1 text-[10px] leading-relaxed text-gray-500">
                  View your qualified levels, total rewards, earned income, withdrawn amount and available balance.
                </p>
              </div>

              <div className="space-y-3">
                {!teamProgressLoaded && (
                  <div className="rounded-xl border border-amber-300/20 bg-amber-400/[0.06] px-3 py-2 text-[10px] leading-relaxed text-amber-200">
                    Team progress could not be refreshed. Please reopen this modal to load the latest count.
                  </div>
                )}

                {walletData.globalAchievementLevels
                  .slice()
                  .sort((a, b) => Number(a.level) - Number(b.level))
                  .filter((level) => {
                    const requiredTeam = Number(level.requiredGlobalTeam) || 0;
                    const liveTeamQualified =
                      requiredTeam > 0 && globalTeamCount >= requiredTeam;

                    return Boolean(level.teamQualified) || liveTeamQualified;
                  })
                  .map((level) => (
                    <GlobalAchievementBox
                      key={level.level}
                      level={level}
                      globalTeamCount={globalTeamCount}
                      amount={globalAmounts[level.level] || ""}
                      onChange={(value) =>
                        handleGlobalAmountChange(level.level, value)
                      }
                      disabled={loading || fetching}
                    />
                  ))}

                {teamProgressLoaded &&
                  !walletData.globalAchievementLevels.some((level) => {
                    const requiredTeam = Number(level.requiredGlobalTeam) || 0;
                    return (
                      Boolean(level.teamQualified) ||
                      (requiredTeam > 0 && globalTeamCount >= requiredTeam)
                    );
                  }) && (
                    <div className="rounded-xl border border-white/10 bg-[#171a29] p-4 text-center">
                      <Trophy size={22} className="mx-auto mb-2 text-violet-300" />
                      <p className="text-xs font-bold text-white">
                        No Global Level Qualified Yet
                      </p>
                      <p className="mt-1 text-[10px] text-gray-500">
                        Qualified Global Achievement levels will appear here.
                      </p>
                    </div>
                  )}
              </div>
            </div>

            {/* MONTHLY SALARY */}
            {canShowSalary && (
              <div className="rounded-2xl border border-violet-400/20 bg-[#171a29] p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="mb-2 flex items-center gap-2">
                      <Gift size={17} className="text-violet-300" />
                      <h3 className="text-xs font-black tracking-wider text-white">
                        MONTHLY SALARY
                      </h3>
                    </div>

                    <span className="rounded-full border border-violet-300/30 bg-violet-400/10 px-2.5 py-1 text-[10px] font-bold text-violet-200">
                      MONTH: {salaryMonthsPaid + 1} / 6
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleClaimSalary}
                    disabled={claimingSalary || loading}
                    className="flex shrink-0 items-center justify-center gap-2 rounded-lg border border-violet-300/30 bg-gradient-to-r from-[#6d4aff] to-[#a78bfa] px-4 py-3 text-[10px] font-black tracking-wider text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {claimingSalary ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Gift size={14} />
                    )}

                    {claimingSalary ? "WAIT..." : "CLAIM $100"}
                  </button>
                </div>
              </div>
            )}

            {/* TOTAL CREDIT */}
            <div className="rounded-2xl border border-violet-400/20 bg-[#171a29] p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-extrabold tracking-widest text-gray-400">
                    TOTAL CREDIT
                  </p>

                  <p className="mt-1 text-[10px] text-gray-600">
                    Direct + Level + Global Achievement
                  </p>
                </div>

                <p className="text-2xl font-black text-violet-200">
                  ${formatExact(totalSelection)}
                </p>
              </div>

              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-400 transition-all"
                  style={{
                    width: `${
                      walletData.balance > 0
                        ? Math.min(
                            (totalSelection / walletData.balance) * 100,
                            100
                          )
                        : 0
                    }%`,
                  }}
                />
              </div>

              <div className="mt-2 flex justify-between text-[9px] text-gray-500">
                <span>Selected: ${formatExact(totalSelection)}</span>
                <span>Available: ${formatExact(walletData.balance)}</span>
              </div>
            </div>

            {/* TRANSACTION PASSWORD */}
            <div className="rounded-2xl border border-white/[0.08] bg-[#171a29] p-4">
              <div className="mb-3 flex items-center gap-2">
                <LockKeyhole size={16} className="text-violet-300" />

                <label
                  htmlFor="credit-transaction-password"
                  className="text-[10px] font-extrabold tracking-wider text-gray-300"
                >
                  TRANSACTION PASSWORD
                </label>
              </div>

              <div className="flex items-center rounded-xl border border-white/15 bg-[#0d1020] px-3 focus-within:border-violet-300/60">
                <input
                  id="credit-transaction-password"
                  type={showPassword ? "text" : "password"}
                  value={transactionPassword}
                  onChange={(e) => {
                    setTransactionPassword(e.target.value);
                    setInlineMessage("");
                    setIsError(false);
                  }}
                  placeholder="Enter Transaction Password"
                  autoComplete="current-password"
                  disabled={loading}
                  className="w-full bg-transparent py-3.5 text-sm font-semibold text-white outline-none placeholder:text-gray-700"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  disabled={loading}
                  className="ml-2 text-gray-500 hover:text-violet-300 disabled:opacity-50"
                >
                  {showPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>
            </div>

            {/* ERROR MESSAGE */}
            {inlineMessage && (
              <div
                className={`flex items-start gap-2 rounded-xl border p-3 text-xs leading-relaxed ${
                  isError
                    ? "border-red-500/30 bg-red-500/5 text-red-300"
                    : "border-emerald-500/30 bg-emerald-500/5 text-emerald-300"
                }`}
              >
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <p>{inlineMessage}</p>
              </div>
            )}
 
          </div>

          {/* STICKY FOOTER */}
          <div className="shrink-0 border-t border-white/[0.07] bg-[#111321] p-4">
            <button
              type="submit"
              disabled={
                isLeaderRole ||
                loading ||
                fetching ||
                !transactionPassword.trim()
              }
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-violet-300/30 bg-gradient-to-r from-[#6d4aff] via-[#a78bfa] to-[#6d4aff] px-4 py-4 text-xs font-black tracking-[0.15em] text-white shadow-[0_0_20px_rgba(139,92,246,0.18)] transition-all hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {loading ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  PROCESSING CREDIT...
                </>
              ) : fetching ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  LOADING WALLET...
                </>
              ) : isLeaderRole ? (
                <>
                 
                </>
              ) : (
                <>
                  <ArrowUpRight size={17} />
                  CREDIT FUNDS
                </>
              )}
            </button>

            <div className="mt-3 flex items-center justify-center gap-1.5 text-[9px] font-semibold tracking-wider text-gray-600">
              <ShieldCheck size={12} className="text-emerald-500" />
              SECURE FUND TRANSFER
            </div>
          </div>
        </form>

      </div>

         <SuccessModal
        isOpen={successModalOpen}
        onClose={() => {
          setSuccessModalOpen(false);
          handleClose();
        }}
type="credit"
        userId={withdrawalSuccessDetails.userId}
        userName={withdrawalSuccessDetails.name}
        amount={withdrawalSuccessDetails.amount}
      />
    </div>
  );
};

export default CreditToWalletModal;
