 

import React, { useState } from "react";
import {
  CheckCircle2,
  Zap,
  Landmark,
  ArrowRightLeft,
  Gift,
  ShieldCheck,
  ArrowDownLeft,
  User,
  CalendarDays,
  Layers3,
  Wallet,
  Copy,
  Check,
  ArrowRight,
} from "lucide-react";

const SuccessModal = ({
  isOpen,
  onClose,
  type = "credit",
  userId = "",
  userName = "",
  amount = 0,
  reward = 0,
  spinQuantity = 0,
  customTitle = "",
  customMessage = "",
  source = "",
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const currentDate = new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const formatAmount = (value) =>
    Number(value || 0).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const getContent = () => {
    if (customTitle || customMessage) {
      return {
        icon: CheckCircle2,
        title: customTitle || "Success",
        message: customMessage,
        valueText: null,
        valueLabel: "",
        idLabel: userId ? "User ID" : null,
      };
    }

    switch (type) {
      case "withdrawal":
        return {
          icon: Landmark,
          title: "Withdrawal Successful",
          valueText: `$${formatAmount(amount)}`,
          valueLabel: "Amount Processed",
          idLabel: "User ID",
        };

      case "convert":
        return {
          icon: ArrowRightLeft,
          title: "Conversion Completed",
          valueText: `${formatAmount(amount)} CCT`,
          valueLabel: "Converted Value",
          idLabel: "User ID",
        };

      case "stake":
        return {
          icon: ShieldCheck,
          title: "Staking Successful",
          valueText: `${formatAmount(amount)} CCT`,
          valueLabel: "Staked Amount",
          idLabel: "Target ID",
        };

      case "deposit":
        return {
          icon: ArrowDownLeft,
          title: "Deposit Successful",
          valueText: `+$${formatAmount(amount)}`,
          valueLabel: "Funds Added",
          idLabel: null,
        };

      case "credit":
        return {
          icon: ArrowDownLeft,
          title: "Wallet Credited",
          valueText: `+$${formatAmount(amount)}`,
          valueLabel: "Amount Added",
          idLabel: userId ? "User ID" : null,
          source,
        };

      case "transfer":
      case "usdt_transfer":
        return {
          icon: ArrowRightLeft,
          title:
            type === "usdt_transfer"
              ? "USDT Transfer Completed"
              : "Wallet Transfer Completed",
          valueText: `$${formatAmount(amount)}`,
          valueLabel: "Transfer Amount",
          idLabel: "Sent To",
        };

      case "cct_transfer":
        return {
          icon: ArrowRightLeft,
          title: "CCT Transfer Completed",
          valueText: `${formatAmount(amount)} CCT`,
          valueLabel: "Transfer Amount",
          idLabel: "Sent To",
        };

      case "topup":
        return {
          icon: Zap,
          title: "Activation Details",
          valueText: `$${formatAmount(amount)}`,
          valueLabel: "Package Amount",
          idLabel: "User ID",
        };

      case "auto_compound":
        return {
          icon: Layers3,
          title: "Auto Compound Activated",
          valueText: `$${formatAmount(amount)}`,
          valueLabel: "Package Amount",
          idLabel: "User ID",
        };

      case "buy":
        return {
          icon: Gift,
          title: "Spins Purchased",
          valueText: `${spinQuantity} Spins`,
          valueLabel: `Cost: $${formatAmount(amount)}`,
          idLabel: null,
        };

      case "spin":
        return {
          icon: Gift,
          title: "Spin Reward",
          valueText: `$${formatAmount(reward)}`,
          valueLabel: "Reward Received",
          idLabel: null,
        };

      default:
        return {
          icon: CheckCircle2,
          title: "Transaction Successful",
          valueText: `$${formatAmount(amount)}`,
          valueLabel: "Transaction Amount",
          idLabel: userId ? "User ID" : null,
        };
    }
  };

  const content = getContent();
  const Icon = content.icon;
  const hasIdentity = Boolean((content.idLabel && userId) || (userName && userName !== "N/A"));
  const isActivation = type === "topup";

  const handleClose = () => {
    if (typeof onClose === "function") onClose();
  };

  const handleCopy = async () => {
    if (!userId) return;
    try {
      await navigator.clipboard.writeText(String(userId));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch (error) {
      console.error("Unable to copy user ID:", error);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto bg-[#030515]/95 px-3 py-3 backdrop-blur-md animate-in fade-in duration-300 sm:px-5 sm:py-4"
      onClick={handleClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="success-modal-title"
        className="relative my-auto w-full max-w-[520px] overflow-hidden rounded-[28px] border border-fuchsia-400/70 bg-[#050923] text-white shadow-[0_0_24px_rgba(217,70,239,.55),0_0_75px_rgba(79,70,229,.35),0_30px_100px_rgba(0,0,0,.8)] animate-in zoom-in-95 duration-300"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Neon frame and ambient glow */}
        <div className="pointer-events-none absolute inset-0 rounded-[34px] border border-cyan-300/30" />
        <div className="pointer-events-none absolute -left-16 -top-24 h-48 w-[120%] rotate-[-8deg] rounded-[50%] border-t-[5px] border-fuchsia-500/80 blur-[2px] shadow-[0_-8px_24px_rgba(217,70,239,.8)]" />
        <div className="pointer-events-none absolute -right-20 top-10 h-64 w-64 rounded-full bg-blue-600/20 blur-[90px]" />
        <div className="pointer-events-none absolute -left-20 bottom-16 h-64 w-64 rounded-full bg-fuchsia-600/15 blur-[90px]" />

        <div className="relative p-4 sm:p-6">
          {/* Account centre header */}
          <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-fuchsia-400/50 bg-gradient-to-br from-violet-700 to-blue-950 text-white shadow-[0_0_22px_rgba(168,85,247,.45)] sm:h-16 sm:w-16">
                <Wallet size={31} strokeWidth={2.2} />
              </span>
              <div className="min-w-0">
                <div className="text-xl font-black leading-none tracking-tight sm:text-[27px]">
                  NEXA <span className="text-fuchsia-400">GLOBAL</span>
                </div>
                <div className="mt-1 text-[11px] font-semibold tracking-[0.15em] text-slate-300 sm:text-sm">
                  ACCOUNT CENTRE
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 rounded-xl border border-fuchsia-500/70 bg-fuchsia-950/40 px-3 py-2 text-[10px] font-bold text-white shadow-[0_0_16px_rgba(217,70,239,.25)] sm:px-4 sm:text-sm">
              <CalendarDays size={17} className="text-fuchsia-200 sm:h-5 sm:w-5" />
              <span>{currentDate}</span>
            </div>
          </div>

          {/* Activation / success heading */}
          <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-violet-400/60 bg-gradient-to-r from-violet-800/80 via-indigo-950 to-blue-950/80 px-4 py-3 shadow-[0_0_18px_rgba(124,58,237,.28)] sm:px-6">
            <h2
              id="success-modal-title"
              className="text-sm font-black uppercase tracking-wide text-white sm:text-xl"
            >
              {content.title}
            </h2>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-300/60 bg-emerald-500/20 px-3 py-2 text-[9px] font-black uppercase tracking-wide text-emerald-200 shadow-[0_0_16px_rgba(16,185,129,.25)] sm:px-4 sm:text-xs">
              <CheckCircle2 size={15} strokeWidth={3} />
              Verified
            </span>
          </div>

          {/* Main amount card */}
          {content.valueText && (
            <div className="relative mt-4 overflow-hidden rounded-[22px] border border-violet-400/50 bg-gradient-to-br from-[#17104c] via-[#10143d] to-[#1b0644] px-4 py-4 shadow-[0_0_22px_rgba(124,58,237,.3)] sm:px-6 sm:py-5">
              <div className="pointer-events-none absolute -right-8 -top-12 h-36 w-36 rounded-full bg-fuchsia-500/20 blur-3xl" />
              <div className="relative flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-black uppercase tracking-[0.12em] text-slate-100 sm:text-base">
                    {content.valueLabel}
                  </p>
                  <p className={`mt-2 break-all text-3xl font-black leading-none tracking-tight sm:text-5xl text-yellow-300 drop-shadow-[0_0_12px_rgba(250,204,21,.2)] sm:text-6xl ${isActivation ? "" : ""}`}>
                    {content.valueText}
                  </p>
                </div>
                <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-fuchsia-400/70 bg-gradient-to-br from-violet-700/80 to-indigo-950 text-fuchsia-100 shadow-[0_0_22px_rgba(217,70,239,.5)] sm:h-20 sm:w-20">
                  <Icon size={38} strokeWidth={1.8} />
                </span>
              </div>
            </div>
          )}

          {/* Details */}
          {content.message ? (
            <div className="mt-5 rounded-2xl border border-cyan-300/30 bg-slate-950/70 px-5 py-5 text-center text-sm font-medium leading-relaxed text-slate-200">
              {content.message}
            </div>
          ) : (
            <div className="mt-1 overflow-hidden rounded-[20px] border border-blue-400/40 bg-gradient-to-br from-[#0b1538] via-[#080f2c] to-[#101638] px-4 shadow-[0_0_18px_rgba(59,130,246,.18)] sm:px-6">
              {hasIdentity && (
                <>
                  {content.idLabel && userId && (
                    <div className="flex min-h-[62px] items-center justify-between gap-3 border-b border-white/10 py-3">
                      <span className="flex shrink-0 items-center gap-3 text-xs font-black uppercase tracking-wide text-slate-100 sm:text-base">
                        <User size={24} className="text-violet-200" />
                        {content.idLabel}
                      </span>
                      <div className="flex min-w-0 items-center gap-2 rounded-xl border border-fuchsia-500/70 bg-fuchsia-950/30 px-3 py-3 shadow-[0_0_15px_rgba(217,70,239,.18)] sm:px-4">
                        <span className="min-w-0 break-all text-right font-mono text-xs font-black text-white sm:text-lg">
                          {userId}
                        </span>
                        <button
                          type="button"
                          onClick={handleCopy}
                          aria-label="Copy user ID"
                          className="shrink-0 rounded-md p-1 text-fuchsia-100 transition hover:bg-fuchsia-400/15"
                        >
                          {copied ? <Check size={20} className="text-emerald-300" /> : <Copy size={20} />}
                        </button>
                      </div>
                    </div>
                  )}

                  {userName && userName !== "N/A" && (
                    <div className="flex min-h-[62px] items-center justify-between gap-3 py-3">
                      <span className="flex shrink-0 items-center gap-3 text-xs font-black uppercase tracking-wide text-slate-100 sm:text-base">
                        <User size={24} className="text-cyan-300" />
                        User Name
                      </span>
                      <span className="break-words text-right text-sm font-bold text-white sm:text-lg">
                        {userName}
                      </span>
                    </div>
                  )}
                </>
              )}

              {content.source && (
                <div className="flex items-center justify-between gap-3 border-t border-white/10 py-3">
                  <span className="text-xs font-black uppercase tracking-wide text-slate-400">Source</span>
                  <span className="text-sm font-bold text-fuchsia-200">{content.source}</span>
                </div>
              )}

              {!hasIdentity && !content.source && (
                <div className="flex items-center justify-center gap-3 py-6 text-sm font-semibold text-slate-300">
                  <CheckCircle2 className="text-emerald-300" />
                  Transaction confirmed successfully
                </div>
              )}
            </div>
          )}

          {/* Continue action */}
          <button
            type="button"
            onClick={handleClose}
            className="mt-7 flex min-h-[62px] w-full items-center justify-center gap-4 rounded-[28px] bg-gradient-to-r from-[#00f044] via-[#00edb7] to-[#00ed36] px-6 py-4 text-2xl font-black uppercase tracking-wide text-[#031326] shadow-[0_0_24px_rgba(0,255,130,.45)] transition duration-200 hover:brightness-110 active:scale-[0.98] sm:min-h-[72px] sm:text-2xl"
          >
            GOT IT <ArrowRight size={34} strokeWidth={3} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default SuccessModal;
