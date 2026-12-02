 

// import React from "react";
// import {
//   CheckCircle2,
//   Zap,
//   Landmark,
//   ArrowRightLeft,
//   Gift,
//   ShieldCheck,
//   ArrowDownLeft,
//   User,
//   CalendarDays,
//   Sparkles,
//   Layers3,
//   X
// } from "lucide-react";

// const SuccessModal = ({
//   isOpen,
//   onClose,
//   type = "credit",
//   userId = "",
//   userName = "",
//   amount = 0,
//   reward = 0,
//   spinQuantity = 0,
//   customTitle = "",
//   customMessage = "",
//   source = "",
// }) => {
//   if (!isOpen) return null;

//   const currentDate = new Date().toLocaleDateString("en-GB", {
//     day: "2-digit",
//     month: "short",
//     year: "numeric",
//   });

//   const formatAmount = (value) =>
//     Number(value || 0).toLocaleString("en-US", {
//       minimumFractionDigits: 2,
//       maximumFractionDigits: 2,
//     });

//   const getContent = () => {
//     if (customTitle || customMessage) {
//       return {
//         icon: CheckCircle2,
//         title: customTitle || "Success",
//         message: customMessage,
//         idLabel: null,
//       };
//     }

//     switch (type) {
//       case "withdrawal":
//         return {
//           icon: Landmark,
//           title: "Withdrawal Successful",
//           valueText: `$${formatAmount(amount)}`,
//           valueLabel: "Amount Processed",
//           idLabel: "User ID",
//         };

//       case "convert":
//         return {
//           icon: ArrowRightLeft,
//           title: "Conversion Completed",
//           valueText: `${formatAmount(amount)} CCT`,
//           valueLabel: "Converted Value",
//           idLabel: "User ID",
//         };

//       case "stake":
//         return {
//           icon: ShieldCheck,
//           title: "Staking Successful",
//           valueText: `${formatAmount(amount)} CCT`,
//           valueLabel: "Staked Amount",
//           idLabel: "Target ID",
//         };

//       case "deposit":
//         return {
//           icon: ArrowDownLeft,
//           title: "Deposit Successful",
//           valueText: `+$${formatAmount(amount)}`,
//           valueLabel: "Funds Added",
//           idLabel: null,
//         };

//       case "credit":
//         return {
//           icon: ArrowDownLeft,
//           title: "Wallet Credited",
//           valueText: `+$${formatAmount(amount)}`,
//           valueLabel: "Amount Added",
//           idLabel: null,
//           source,
//         };

//       case "transfer":
//       case "usdt_transfer":
//         return {
//           icon: ArrowRightLeft,
//           title:
//             type === "usdt_transfer"
//               ? "USDT Transfer Completed"
//               : "Wallet Transfer Completed",
//           valueText: `$${formatAmount(amount)}`,
//           valueLabel: "Transfer Amount",
//           idLabel: "Sent To",
//         };

//       case "cct_transfer":
//         return {
//           icon: ArrowRightLeft,
//           title: "CCT Transfer Completed",
//           valueText: `${formatAmount(amount)} CCT`,
//           valueLabel: "Transfer Amount",
//           idLabel: "Sent To",
//         };

//       case "topup":
//         return {
//           icon: Zap,
//           title: "Package Activated",
//           valueText: `$${formatAmount(amount)}`,
//           valueLabel: "Activation Amount",
//           idLabel: "Target ID",
//         };

//       case "auto_compound":
//         return {
//           icon: Layers3,
//           title: "Auto Compound Activated",
//           valueText: `$${formatAmount(amount)}`,
//           valueLabel: "Package Amount",
//           idLabel: "Target ID",
//         };

//       case "buy":
//         return {
//           icon: Gift,
//           title: "Spins Purchased",
//           valueText: `${spinQuantity} Spins`,
//           valueLabel: `Cost: $${formatAmount(amount)}`,
//           idLabel: null,
//         };

//       case "spin":
//         return {
//           icon: Gift,
//           title: "Spin Reward",
//           valueText: `$${formatAmount(reward)}`,
//           valueLabel: "Reward Received",
//           idLabel: null,
//         };

//       default:
//         return {
//           icon: CheckCircle2,
//           title: "Transaction Successful",
//           valueText: `$${formatAmount(amount)}`,
//           valueLabel: "Transaction Amount",
//           idLabel: userId ? "User ID" : null,
//         };
//     }
//   };

//   const content = getContent();
//   const Icon = content.icon;

//   const title = content.title;
//   const message = content.message;
//   const valueText = content.valueText;
//   const valueLabel = content.valueLabel;
//   const idLabel = content.idLabel;
//   const srcVal = content.source;

//   const handleClose = () => {
//     if (typeof onClose === "function") {
//       onClose();
//     }
//   };

//   return (
//     <div
//       className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-[#090d13]/90 backdrop-blur-lg animate-in fade-in duration-300"
//       onClick={handleClose}
//     >
//       <div
//         role="dialog"
//         aria-modal="true"
//         aria-labelledby="success-modal-title"
//         className="relative w-full max-w-sm overflow-hidden rounded-[28px] border border-[#d8b765]/20 bg-[#0b1018] shadow-[0_30px_100px_rgba(0,0,0,0.75)] animate-in zoom-in-95 duration-300"
//         onClick={(event) => event.stopPropagation()}
//       >
//         {/* Background Glow */}
//         <div className="absolute -top-24 left-1/2 h-52 w-52 -translate-x-1/2 rounded-full bg-[#d8b765]/15 blur-[75px] pointer-events-none" />

//         {/* Close Button */}
//         <button
//           type="button"
//           onClick={handleClose}
//           aria-label="Close success modal"
//           className="absolute right-4 top-4 z-20 rounded-full border border-white/10 bg-white/5 p-2 text-gray-400 transition hover:bg-white/10 hover:text-white"
//         >
//           <X size={17} />
//         </button>

//         {/* Header */}
//         <div className="relative overflow-hidden bg-gradient-to-b from-[#d8b765]/15 via-[#0b1018] to-[#0b1018] px-6 pb-12 pt-10 text-center">
//           <Sparkles className="absolute left-10 top-8 text-[#d8b765]/50" size={17} />
//           <Sparkles className="absolute right-12 top-16 text-[#d8b765]/40" size={13} />

//           <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
//             <div className="absolute inset-0 rounded-full border-2 border-[#d8b765]/30 animate-ping-slow" />
//             <div className="absolute inset-2 rounded-full border border-[#d8b765]/50" />

//             <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#ecd58c] to-[#b99548] shadow-[0_0_35px_rgba(216,183,101,0.28)]">
//               <Icon size={29} strokeWidth={2.5} className="text-[#0b1018]" />
//             </div>
//           </div>

//           <h2
//             id="success-modal-title"
//             className="relative mt-5 text-xl font-black uppercase tracking-wide text-white"
//           >
//             {title}
//           </h2>

//           <div className="relative mt-2 flex items-center justify-center gap-2">
//             <span className="h-px w-7 bg-[#d8b765]/40" />
//             <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#d8b765]">
//               Transaction Confirmed
//             </span>
//             <span className="h-px w-7 bg-[#d8b765]/40" />
//           </div>
//         </div>

//         {/* Ticket Divider */}
//         <div className="relative -mt-3">
//           <div className="absolute -left-3 top-0 h-6 w-6 rounded-full bg-[#090d13]" />
//           <div className="absolute -right-3 top-0 h-6 w-6 rounded-full bg-[#090d13]" />
//           <div className="mx-6 border-t border-dashed border-white/15" />
//         </div>

//         {/* Body */}
//         <div className="px-6 pb-7 pt-5">
//           {message ? (
//             <p className="rounded-2xl border border-white/5 bg-white/[0.03] px-4 py-5 text-center text-sm font-medium leading-relaxed text-gray-300">
//               {message}
//             </p>
//           ) : (
//             <>
//               {valueText && (
//                 <div className="mb-5 text-center">
//                   <span className="mb-2 block text-[10px] font-bold uppercase tracking-[0.2em] text-gray-500">
//                     {valueLabel}
//                   </span>

//                   <span className="break-all bg-gradient-to-r from-[#e2c36e] to-[#b99548] bg-clip-text text-4xl font-black text-transparent">
//                     {valueText}
//                   </span>
//                 </div>
//               )}

//               <div className="overflow-hidden rounded-2xl border border-white/5 bg-[#111925] divide-y divide-white/5">
//                 {idLabel && userId && (
//                   <div className="flex items-center justify-between gap-3 px-4 py-3">
//                     <span className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-gray-500">
//                       <User size={13} className="text-[#d8b765]" />
//                       {idLabel}
//                     </span>
//                     <span className="break-all text-right font-mono text-sm font-bold text-white">
//                       {userId}
//                     </span>
//                   </div>
//                 )}

//                 {idLabel && userName && userName !== "N/A" && (
//                   <div className="flex items-center justify-between gap-3 px-4 py-3">
//                     <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">
//                       Name
//                     </span>
//                     <span className="text-right text-xs font-black uppercase tracking-wider text-[#d8b765]">
//                       {userName}
//                     </span>
//                   </div>
//                 )}

//                 {srcVal && (
//                   <div className="flex items-center justify-between gap-3 px-4 py-3">
//                     <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">
//                       Source
//                     </span>
//                     <span className="text-right text-xs font-black uppercase tracking-wider text-[#d8b765]">
//                       {srcVal}
//                     </span>
//                   </div>
//                 )}

//                 <div className="flex items-center justify-between gap-3 px-4 py-3">
//                   <span className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-gray-500">
//                     <CalendarDays size={13} className="text-[#d8b765]" />
//                     Date
//                   </span>
//                   <span className="font-mono text-sm font-bold text-white">
//                     {currentDate}
//                   </span>
//                 </div>
//               </div>
//             </>
//           )}

//           {/* Security Label */}
//           <div className="mt-5 flex justify-center">
//             <span className="flex items-center gap-2 rounded-full border border-[#d8b765]/25 bg-[#d8b765]/10 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-[#d8b765]">
//               <ShieldCheck size={14} />
//               Secured Transaction
//             </span>
//           </div>

//           {/* Continue Button */}
//           <button
//             type="button"
//             onClick={handleClose}
//             className="mt-6 w-full rounded-xl bg-gradient-to-r from-[#b99548] to-[#d8b765] px-6 py-4 text-sm font-black uppercase tracking-widest text-[#090d13] shadow-[0_5px_25px_rgba(185,149,72,0.22)] transition-all hover:-translate-y-0.5 hover:brightness-105 active:scale-[0.98]"
//           >
//             Continue
//           </button>
//         </div>
//       </div>

//       <style>{`
//         @keyframes ping-slow {
//           0% { transform: scale(1); opacity: 1; }
//           75%, 100% { transform: scale(1.6); opacity: 0; }
//         }
//         .animate-ping-slow {
//           animation: ping-slow 2.2s cubic-bezier(0,0,0.2,1) infinite;
//         }
//       `}</style>
//     </div>
//   );
// };

// export default SuccessModal;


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
