import React, { useEffect, useMemo, useState } from "react";
import {
  X,
  Info,
  CheckCircle2,
  AlertCircle,
  TriangleAlert,
  ShieldCheck,
  ArrowRight,
  UserRound,
  PackageCheck,
  Copy,
  CalendarDays,
  Wallet,
} from "lucide-react";

const MessageModal = ({
  isOpen,
  onClose,
  title = "Message",
  message = "",
  type = "info",
  zIndex = 9998,
  receiverName = "",
  transactionDetails = null,
  successNote = "",
}) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const activationDetails = useMemo(() => {
    const text = String(message || "").replace(/\*/g, "").trim();
    const amountMatch =
      text.match(/(?:package\s+of|amount\s*(?:of|:)?|for)\s*\$?\s*([\d,]+(?:\.\d{1,2})?)/i) ||
      text.match(/\$\s*([\d,]+(?:\.\d{1,2})?)/);
    const userIdMatch = text.match(/\b[A-Z]{2,}[A-Z0-9]*\d{3,}\b/i);
    const isPackageActivation =
      /package/i.test(text) && /activat(?:ed|ion)/i.test(text) && Boolean(amountMatch);
    if (!isPackageActivation) return null;
    const amount = Number(amountMatch[1].replace(/,/g, ""));
    if (!Number.isFinite(amount)) return null;
    return {
      amount: amount.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }),
      userId: userIdMatch?.[0] || "",
    };
  }, [message]);

  const displayDetails = transactionDetails
    ? {
        amount: Number(transactionDetails.amount || 0).toLocaleString("en-US", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }),
        userId: transactionDetails.userId || "",
      }
    : activationDetails;

  const isWithdrawal = Boolean(transactionDetails);
  const themes = {
    success: {
      Icon: CheckCircle2,
      label: "Completed",
      heading: displayDetails && !isWithdrawal ? "Your package is active" : "Transaction complete",
      accent: "#35d6a2",
      iconBg: "rgba(53,214,162,.12)",
      border: "rgba(53,214,162,.24)",
      button: "from-emerald-400 to-teal-400",
    },
    error: {
      Icon: AlertCircle,
      label: "Not completed",
      heading: "We couldn't complete this",
      accent: "#fb7185",
      iconBg: "rgba(251,113,133,.12)",
      border: "rgba(251,113,133,.25)",
      button: "from-rose-500 to-orange-400",
    },
    warning: {
      Icon: TriangleAlert,
      label: "Needs attention",
      heading: "Please review this",
      accent: "#fbbf24",
      iconBg: "rgba(251,191,36,.12)",
      border: "rgba(251,191,36,.25)",
      button: "from-amber-400 to-orange-400",
    },
    info: {
      Icon: Info,
      label: "Account update",
      heading: title,
      accent: "#a78bfa",
      iconBg: "rgba(167,139,250,.12)",
      border: "rgba(167,139,250,.25)",
      button: "from-violet-500 to-indigo-500",
    },
  };

  const theme = themes[type] || themes.info;
  const StatusIcon = theme.Icon;
  const dateLabel = new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  if (!isOpen) return null;

  const handleClose = () => onClose?.();

  const copyUserId = async () => {
    const id = displayDetails?.userId;
    if (!id || !navigator?.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(id);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch (error) {
      console.error("Unable to copy user ID:", error);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[9998] flex items-center justify-center overflow-y-auto bg-[#050711]/85 p-3 backdrop-blur-md sm:p-6"
      style={{ zIndex }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) handleClose();
      }}
    >
      <section
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="nexa-message-title"
        aria-describedby="nexa-message-description"
        className="relative my-auto w-full max-w-[430px] overflow-hidden rounded-[26px] border border-white/10 bg-[#111525] text-white shadow-[0_28px_90px_rgba(0,0,0,.65)]"
      >
        {/* Compact header — no side panel or oversized brand section */}
        <div className="relative px-5 pb-5 pt-5 sm:px-6 sm:pt-6">
          <div
            className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full blur-3xl"
            style={{ background: `${theme.accent}16` }}
          />
          <div className="relative flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-400/10 text-violet-300">
                <Wallet size={16} />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-[.2em] text-violet-300">NEXA GLOBAL</p>
                <p className="mt-0.5 text-[9px] font-semibold uppercase tracking-[.13em] text-slate-500">Account centre</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close message"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-400 transition hover:bg-white/10 hover:text-white"
            >
              <X size={17} />
            </button>
          </div>
 
        </div>

        {/* Transaction content */}
        {displayDetails ? (
          <div className="px-5 pb-5 sm:px-6 sm:pb-6">
            <div className="overflow-hidden rounded-2xl border border-white/[0.09] bg-[#171d30]">
              <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3">
                <span className="text-[9px] font-extrabold uppercase tracking-[.18em] text-slate-500">
                  {isWithdrawal ? "Withdrawal details" : "Activation details"}
                </span>
                <span className="rounded-full px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider" style={{ color: theme.accent, background: theme.iconBg }}>
                  {type === "success" ? "Verified" : theme.label}
                </span>
              </div>

              <div className="p-4 sm:p-5">
                <p className="text-[9px] font-bold uppercase tracking-[.17em] text-slate-500">
                  {isWithdrawal ? "Withdrawal amount" : "Package amount"}
                </p>
                <div className="mt-1 flex items-center justify-between gap-3">
                  <p className="break-all text-[38px] font-black leading-none tracking-[-.055em] text-white sm:text-[44px]">
                    <span className="mr-1 text-[23px] font-bold text-slate-500">$</span>{displayDetails.amount}
                  </p>
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border" style={{ color: theme.accent, background: theme.iconBg, borderColor: theme.border }}>
                    {isWithdrawal ? <ShieldCheck size={20} /> : <PackageCheck size={20} />}
                  </div>
                </div>

                {(displayDetails.userId || receiverName) && (
                  <div className="mt-5 divide-y divide-white/[0.07] border-t border-white/[0.07]">
                    {displayDetails.userId && (
                      <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                        <span className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.13em] text-slate-500">
                          <UserRound size={14} className="text-violet-300" /> User ID
                        </span>
                        <button type="button" onClick={copyUserId} className="inline-flex max-w-full items-center gap-2 rounded-lg border border-white/[0.08] bg-[#0e1322] px-2.5 py-2 font-mono text-[11px] font-bold text-slate-100 hover:border-violet-300/30">
                          <span className="break-all">{displayDetails.userId}</span>
                          <Copy size={12} className="shrink-0 text-violet-300" />
                          <span className="sr-only">{copied ? "Copied" : "Copy user ID"}</span>
                        </button>
                      </div>
                    )}
                    {receiverName && receiverName !== "Invalid User ID" && (
                      <div className="flex items-center justify-between gap-3 py-3">
                        <span className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.13em] text-slate-500">
                          <UserRound size={14} className="text-cyan-300" /> User name
                        </span>
                        <span className="break-all text-right text-xs font-bold text-white">{receiverName}</span>
                      </div>
                    )}
                  </div>
                )}

              
              </div>
            </div>
          </div>
        ) : (
          <div className="px-5 pb-5 sm:px-6 sm:pb-6">
            <div id="nexa-message-description" className="rounded-2xl border border-white/[0.08] bg-[#171d30] p-4">
              <p className="mb-2 text-[9px] font-extrabold uppercase tracking-[.17em] text-slate-500">Message</p>
              <p className="whitespace-pre-wrap break-words text-[13px] leading-6 text-slate-200">
                {message || "No additional information available."}
              </p>
            </div>
          </div>
        )}

        {/* Minimal footer */}
        <div className="flex flex-col gap-3 border-t border-white/[0.07] bg-[#0d1120] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center justify-center gap-2 text-[10px] font-medium text-slate-500 sm:justify-start">
            <CalendarDays size={13} className="text-violet-300" />
            {dateLabel}
          </div>
          <button
            type="button"
            onClick={handleClose}
            className={`inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r ${theme.button} px-5 py-3 text-[10px] font-black uppercase tracking-[.17em] text-[#081018] shadow-lg transition hover:brightness-110 active:scale-[.99] sm:w-auto sm:min-w-[150px]`}
          >
            Got it <ArrowRight size={15} />
          </button>
        </div>
      </section>
    </div>
  );
};

export default MessageModal;
