 

import React, { useEffect, useMemo, useState } from "react";
import api from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import Swal from "sweetalert2";
import SuccessModal from "./SuccessModal";
import {
  ArrowLeftRight,
  ArrowUpRight,
  CheckCircle2,
  Eye,
  EyeOff,
  LockKeyhole,
  ShieldCheck,
  UserRound,
  Wallet,
  X,
  AlertCircle,
  LoaderCircle,
} from "lucide-react";

const swalTheme = {
  background: "#0b1018",
  color: "#e5e7eb",
  confirmButtonColor: "#7654e8",
};

const formatUSD = (value) =>
  Number(value || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const WalletTransferModal = ({ onClose = () => {}, mode = "modal" }) => {
  const isPage = mode === "page";
  const { token } = useAuth();

  const [loading, setLoading] = useState(false);
  const [walletData, setWalletData] = useState({ balance: 0 });
  const [receiverId, setReceiverId] = useState("");
  const [amount, setAmount] = useState("");
  const [transactionPassword, setTransactionPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [receiverName, setReceiverName] = useState("");
  const [isCheckingName, setIsCheckingName] = useState(false);
  const [walletLoading, setWalletLoading] = useState(true);
const [successOpen, setSuccessOpen] = useState(false);

const [successDetails, setSuccessDetails] = useState({
  amount: 0,
  userId: "",
  name: ""
});

  const normalizedReceiverId = receiverId.trim().toUpperCase();
  const numericAmount = Number(amount);
  const balance = Number(walletData.balance) || 0;

  const hasValidAmount =
    amount.trim() !== "" &&
    Number.isFinite(numericAmount) &&
    numericAmount >= 1;

  const canSubmit =
    !loading &&
    !walletLoading &&
    !isCheckingName &&
    normalizedReceiverId.length >= 5 &&
    Boolean(receiverName) &&
    receiverName !== "Invalid User ID" &&
    hasValidAmount &&
    numericAmount <= balance &&
    Boolean(transactionPassword.trim());

  const quickAmounts = [1, 5, 10, 20, 50];

  useEffect(() => {
    let active = true;

    const fetchWalletData = async () => {
      setWalletLoading(true);
      try {
        const response = await api.get("/wallet/info", {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (active) {
          setWalletData({
            balance: Number(response.data?.walletBalance) || 0,
          });
        }
      } catch (error) {
        console.error("Failed to fetch wallet data:", error);
        if (active) {
          Swal.fire({
            ...swalTheme,
            icon: "error",
            title: "Wallet unavailable",
            text: error.response?.data?.message || "Could not load your wallet balance.",
          });
        }
      } finally {
        if (active) setWalletLoading(false);
      }
    };

    if (token) fetchWalletData();
    else setWalletLoading(false);

    return () => {
      active = false;
    };
  }, [token]);

  // Debounced receiver lookup. Cleanup prevents older requests from replacing
  // the validation result for a newer ID.
  useEffect(() => {
    let active = true;
    const currentId = normalizedReceiverId;

    if (currentId.length < 5) {
      setReceiverName("");
      setIsCheckingName(false);
      return undefined;
    }

    setReceiverName("");
    setIsCheckingName(true);

    const timeoutId = window.setTimeout(async () => {
      try {
        const response = await api.get(
          `/user/check-sponsor/${encodeURIComponent(currentId)}`
        );

        if (!active) return;
        const name = response.data?.name;
        setReceiverName(
          typeof name === "string" && name.trim()
            ? name.trim()
            : "Invalid User ID"
        );
      } catch (error) {
        if (active) setReceiverName("Invalid User ID");
      } finally {
        if (active) setIsCheckingName(false);
      }
    }, 500);

    return () => {
      active = false;
      window.clearTimeout(timeoutId);
    };
  }, [normalizedReceiverId]);

  const handleQuickAmount = (value) => {
    setAmount(String(value));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!normalizedReceiverId) {
      return Swal.fire({
        ...swalTheme,
        icon: "warning",
        title: "User ID required",
        text: "Please enter the receiver's User ID.",
      });
    }

    if (normalizedReceiverId.length < 5 || isCheckingName) {
      return Swal.fire({
        ...swalTheme,
        icon: "info",
        title: "Checking receiver",
        text: "Please wait until the receiver ID has been verified.",
      });
    }

    if (!receiverName || receiverName === "Invalid User ID") {
      return Swal.fire({
        ...swalTheme,
        icon: "error",
        title: "Invalid receiver",
        text: "Please enter a valid User ID.",
      });
    }

    if (!hasValidAmount) {
      return Swal.fire({
        ...swalTheme,
        icon: "warning",
        title: "Invalid amount",
        text: "Minimum transfer amount is $1.",
      });
    }

    if (numericAmount > balance) {
      return Swal.fire({
        ...swalTheme,
        icon: "warning",
        title: "Insufficient balance",
        text: "Transfer amount cannot exceed your available fund balance.",
      });
    }

    if (!transactionPassword.trim()) {
      return Swal.fire({
        ...swalTheme,
        icon: "warning",
        title: "Password required",
        text: "Please enter your transaction password.",
      });
    }

    setLoading(true);

    try {
      const response = await api.post(
        "/wallet/transfer",
        {
          receiverId: normalizedReceiverId,
          amount: numericAmount,
          transactionPassword,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

     if (response.data?.success) {
  setSuccessDetails({
    amount: numericAmount,
    userId: normalizedReceiverId,
    name: receiverName
  });

  setSuccessOpen(true);
} else {
        await Swal.fire({
          ...swalTheme,
          icon: "error",
          title: "Transfer not completed",
          text: response.data?.message || "The transfer could not be completed.",
        });
      }
    } catch (error) {
      await Swal.fire({
        ...swalTheme,
        icon: "error",
        title: "Transfer failed",
        text: error.response?.data?.message || "Something went wrong. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  const amountRemaining = useMemo(
    () => Math.max(balance - (hasValidAmount ? numericAmount : 0), 0),
    [balance, hasValidAmount, numericAmount]
  );

  

  return (
    <div
      className={isPage ? "relative z-10 mx-auto w-full max-w-5xl px-2 py-5 sm:px-5 lg:px-8" : "fixed inset-0 z-[99999] flex items-center justify-center bg-[#020408]/85 p-2.5 backdrop-blur-md sm:p-4"}
      onMouseDown={(event) => {
        if (!isPage && event.target === event.currentTarget && !loading) onClose();
      }}
    >
      <section
        role={isPage ? undefined : "dialog"}
        aria-modal={isPage ? undefined : "true"}
        aria-labelledby="wallet-transfer-title"
        className={`relative flex w-full ${isPage ? "max-w-3xl min-h-[620px]" : "max-h-[94dvh] max-w-[470px]"} flex-col overflow-hidden rounded-[26px] border border-violet-400/25 bg-[#111321] text-white shadow-[0_28px_90px_rgba(0,0,0,0.45)]`}
      >
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full border border-[#a78bfa]/10" />
        <div className="pointer-events-none absolute -right-10 -top-14 h-44 w-44 rounded-full border border-[#a78bfa]/10" />

        <header className="relative flex items-center justify-between border-b border-white/[0.08] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[#9b7bff]/25 bg-[#9b7bff]/[0.09] text-[#c4b5fd]">
              <ArrowLeftRight size={19} />
            </div>
            <div>
            
              <h2 id="wallet-transfer-title" className="mt-0.5 text-base font-semibold text-white">
                Fund transfer
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label={isPage ? "Back from wallet transfer" : "Close transfer modal"}
            className="rounded-xl border border-white/10 p-2 text-slate-400 transition hover:border-white/20 hover:text-white disabled:opacity-40"
          >
            <X size={17} />
          </button>
        </header>

        <div className="relative flex-1 overflow-y-auto">
          <div className="px-5 pb-5 pt-4 sm:px-6">
            <div className="relative overflow-hidden rounded-[20px] border border-[#8b75ee]/25 bg-gradient-to-br from-[#1a2028] via-[#111923] to-[#0d131c] p-4 sm:p-5">
              <div className="pointer-events-none absolute -right-6 -top-10 h-32 w-32 rounded-full bg-[#9b7bff]/[0.09] blur-2xl" />
              <div className="relative flex items-start justify-between gap-3">
                <div>
                  <p className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.17em] text-slate-400">
                    <Wallet size={12} className="text-[#a78bfa]" />
                    Available fund balance
                  </p>
                  <p className="mt-2 text-[clamp(1.8rem,7vw,2.35rem)] font-semibold leading-none tracking-tight text-white tabular-nums">
                    <span className="mr-1 text-lg text-[#a78bfa]">$</span>
                    {walletLoading ? "—" : formatUSD(balance)}
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-300/15 bg-emerald-300/[0.07] p-2.5 text-emerald-300">
                  <ShieldCheck size={19} />
                </div>
              </div>
              <div className="relative mt-4 flex items-center justify-between border-t border-white/[0.08] pt-3">
                <span className="text-[10px] text-slate-500">Minimum transfer</span>
                <span className="text-xs font-bold text-[#c4b5fd]">$1.00</span>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label htmlFor="transfer-receiver" className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">
                    Recipient User ID
                  </label>
                  <span className="text-[9px] text-slate-600">Enter account ID</span>
                </div>
                <div className={`flex items-center gap-2 rounded-xl border bg-[#111925] px-3.5 transition focus-within:border-[#9b7bff]/60 ${
                  receiverName === "Invalid User ID" ? "border-rose-500/50" : "border-white/[0.09]"
                }`}>
                  <UserRound size={16} className="shrink-0 text-slate-500" />
                  <input
                    id="transfer-receiver"
                    type="text"
                    autoComplete="off"
                    value={receiverId}
                    onChange={(event) => setReceiverId(event.target.value.toUpperCase())}
                     className="min-w-0 w-full bg-transparent py-3.5 text-sm font-semibold uppercase tracking-wide text-white outline-none placeholder:font-normal placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-600"
                  />
                  {isCheckingName && <LoaderCircle size={16} className="shrink-0 animate-spin text-[#b8a5ff]" />}
                </div>

                <div className="mt-2 min-h-[22px]">
                  {isCheckingName ? (
                    <span className="flex items-center gap-1.5 text-[10px] text-slate-500">
                      <LoaderCircle size={12} className="animate-spin" /> Verifying account…
                    </span>
                  ) : receiverName && receiverName !== "Invalid User ID" ? (
                    <span className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
                      <CheckCircle2 size={13} /> Recipient verified: {receiverName}
                    </span>
                  ) : receiverName === "Invalid User ID" ? (
                    <span className="flex items-center gap-1.5 text-[11px] font-semibold text-rose-300">
                      <AlertCircle size={13} /> User ID not found. Check and try again.
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-600">Recipient name will appear after ID verification.</span>
                  )}
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label htmlFor="transfer-amount" className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">
                    Transfer amount
                  </label>
                  <span className="text-[9px] text-slate-600">USD · Minimum $1</span>
                </div>
                <div className="flex items-center rounded-xl border border-white/[0.09] bg-[#111925] px-3.5 transition focus-within:border-[#9b7bff]/60">
                  <span className="mr-2 text-lg font-semibold text-[#a78bfa]">$</span>
                  <input
                    id="transfer-amount"
                    type="number"
                    inputMode="decimal"
                    min="1"
                    max={balance}
                    step="0.01"
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                    placeholder="0.00"
                    className="w-full bg-transparent py-3.5 text-lg font-semibold text-white outline-none placeholder:text-slate-600"
                  />
                </div>
             
         

                {hasValidAmount && numericAmount > balance && (
                  <p className="mt-2 text-[10px] font-medium text-rose-300">
                    Amount is higher than your available balance.
                  </p>
                )}
                {hasValidAmount && numericAmount <= balance && (
                  <p className="mt-2 text-[10px] text-slate-500">
                    Remaining after transfer: <span className="font-semibold text-slate-300">${formatUSD(amountRemaining)}</span>
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="transfer-password" className="mb-2 block text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">
                  Transaction password
                </label>
                <div className="flex items-center rounded-xl border border-white/[0.09] bg-[#111925] px-3.5 transition focus-within:border-[#9b7bff]/60">
                  <LockKeyhole size={16} className="mr-2.5 shrink-0 text-slate-500" />
                  <input
                    id="transfer-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={transactionPassword}
                    onChange={(event) => setTransactionPassword(event.target.value)}
                    placeholder="Enter transaction password"
                    className="w-full bg-transparent py-3.5 text-sm text-white outline-none placeholder:text-slate-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="ml-2 shrink-0 text-slate-500 transition hover:text-white"
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={!canSubmit}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-500 px-4 text-xs font-extrabold uppercase tracking-[0.13em] text-white shadow-[0_8px_24px_rgba(197,160,76,0.14)] transition hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0"
              >
                {loading ? (
                  <>
                    <LoaderCircle size={16} className="animate-spin" />
                    Processing transfer…
                  </>
                ) : (
                  <>
                    Confirm transfer <ArrowUpRight size={16} />
                  </>
                )}
              </button>
            </form>

          
          </div>
        </div>
      </section>

     
<SuccessModal
  isOpen={successOpen}
  onClose={() => {
    setSuccessOpen(false);
    onClose();
  }}
  type="transfer"
  userId={successDetails.userId}
  userName={successDetails.name}
  amount={successDetails.amount}
/>

    </div>
    
  );
};

export default WalletTransferModal;
