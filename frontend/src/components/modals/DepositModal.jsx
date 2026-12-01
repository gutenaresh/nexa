 




// import React, { useEffect, useState } from "react";
// import api from "../../api/axios";
// import { QRCodeCanvas } from "qrcode.react";
// import {
//   ArrowDownToLine,
//   Check,
//   CheckCircle2,
//   ChevronLeft,
//   Copy,
//   Info,
//   LoaderCircle,
//   RefreshCw,
//   ShieldCheck,
//   Wallet,
//   X,
// } from "lucide-react";
// import Swal from "sweetalert2";

// const swalTheme = {
//   background: "#101722",
//   color: "#f8fafc",
//   confirmButtonColor: "#d6b45e",
// };

// const formatAddress = (value) => String(value || "").trim();

// export default function DepositModal({ onClose, userId }) {
//   const [address, setAddress] = useState("");
//   const [loading, setLoading] = useState(true);
//   const [copied, setCopied] = useState(false);
//   const [submitting, setSubmitting] = useState(false);
//   const [amount, setAmount] = useState("");
//   const [txnHash, setTxnHash] = useState("");
//   const [isSuccessMode, setIsSuccessMode] = useState(false);
//   const [successMessage, setSuccessMessage] = useState("");
//   const [step, setStep] = useState(1);

//   useEffect(() => {
//     let cancelled = false;

//     const fetchDepositAddress = async () => {
//       if (!userId) {
//         setLoading(false);
//         return;
//       }

//       try {
//         setLoading(true);
//         const token = localStorage.getItem("token");
//         const res = await api.get("/deposit/get-address", {
//           headers: { Authorization: `Bearer ${token}` },
//         });

//         if (!cancelled) {
//           setAddress(formatAddress(res?.data?.address));
//         }
//       } catch (error) {
//         console.error("Failed to fetch deposit address:", error);

//         if (!cancelled) {
//           await Swal.fire({
//             ...swalTheme,
//             icon: "error",
//             title: "Address unavailable",
//             text: "We could not load the deposit address. Please try again.",
//           });
//           onClose?.();
//         }
//       } finally {
//         if (!cancelled) setLoading(false);
//       }
//     };

//     fetchDepositAddress();

//     return () => {
//       cancelled = true;
//     };
//   }, [userId, onClose]);

//   const copyText = async () => {
//     if (!address) return;

//     try {
//       if (navigator.clipboard?.writeText) {
//         await navigator.clipboard.writeText(address);
//       } else {
//         const textArea = document.createElement("textarea");
//         textArea.value = address;
//         textArea.style.position = "fixed";
//         textArea.style.opacity = "0";
//         document.body.appendChild(textArea);
//         textArea.select();
//         const copiedSuccessfully = document.execCommand("copy");
//         document.body.removeChild(textArea);

//         if (!copiedSuccessfully) throw new Error("Clipboard copy failed");
//       }

//       setCopied(true);
//       window.setTimeout(() => setCopied(false), 2000);
//     } catch (error) {
//       console.error("Address copy failed:", error);
//       await Swal.fire({
//         ...swalTheme,
//         icon: "info",
//         title: "Copy unavailable",
//         text: "Please select and copy the wallet address manually.",
//       });
//     }
//   };

//   const handleReset = () => {
//     setAmount("");
//     setTxnHash("");
//     setStep(1);
//   };

//   const handleNextStep = async () => {
//     const numericAmount = Number(amount);

//     if (!amount.trim() || !Number.isFinite(numericAmount) || numericAmount <= 0) {
//       await Swal.fire({
//         ...swalTheme,
//         icon: "warning",
//         title: "Enter deposit amount",
//         text: "Please enter a valid amount greater than zero before continuing.",
//         confirmButtonText: "OK",
//       });
//       return;
//     }

//     if (!address) {
//       await Swal.fire({
//         ...swalTheme,
//         icon: "warning",
//         title: "Deposit wallet unavailable",
//         text: "The deposit wallet address is not ready. Please wait and try again.",
//         confirmButtonText: "OK",
//       });
//       return;
//     }

//     setStep(2);
//   };

//   const handleSubmit = async () => {
//     const numericAmount = Number(amount);
//     const cleanHash = txnHash.trim();

//     if (!amount.trim() || !Number.isFinite(numericAmount) || numericAmount <= 0) {
//       await Swal.fire({
//         ...swalTheme,
//         icon: "warning",
//         title: "Invalid deposit amount",
//         text: "Enter an amount greater than zero to continue.",
//       });
//       return;
//     }

//     if (!cleanHash) {
//       await Swal.fire({
//         ...swalTheme,
//         icon: "warning",
//         title: "Transaction hash required",
//         text: "Paste the transaction hash from your USDT BEP-20 transfer.",
//       });
//       return;
//     }

//     if (!address) {
//       await Swal.fire({
//         ...swalTheme,
//         icon: "warning",
//         title: "Deposit wallet not ready",
//         text: "Your deposit address is not available yet. Please try again shortly.",
//       });
//       return;
//     }

//     try {
//       setSubmitting(true);
//       const token = localStorage.getItem("token");
//       const response = await api.post(
//         "/deposit/verify-deposit",
//         {
//           amount: numericAmount,
//           transactionHash: cleanHash,
//         },
//         {
//           headers: { Authorization: `Bearer ${token}` },
//         }
//       );

//       if (response?.data?.success) {
//         setSuccessMessage(
//           response.data.message || "Your deposit request has been received and is awaiting verification."
//         );
//         setIsSuccessMode(true);
//       } else {
//         await Swal.fire({
//           ...swalTheme,
//           icon: "info",
//           title: "Deposit request received",
//           text:
//             response?.data?.message ||
//             "Your deposit request is being reviewed. Please wait for a status update.",
//         });
//       }
//     } catch (error) {
//       await Swal.fire({
//         ...swalTheme,
//         icon: "info",
//         title: "Deposit verification pending",
//         text:
//           error.response?.data?.message ||
//           "We could not confirm the request right now. Please check your transaction status before trying again.",
//       });
//     } finally {
//       setSubmitting(false);
//     }
//   };

//   if (isSuccessMode) {
//     return (
//       <div className="fixed inset-0 z-[2100] flex items-center justify-center bg-[#02050a]/95 p-4 backdrop-blur-md">
//         <div className="relative w-full max-w-md overflow-hidden rounded-[28px] border border-emerald-400/20 bg-[#0b1420] px-6 py-9 text-center shadow-[0_25px_100px_rgba(0,0,0,0.7)]">
//           <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-emerald-400/[0.08] blur-3xl" />
//           <div className="relative mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-emerald-300/30 bg-emerald-400/10 text-emerald-300 shadow-[0_0_35px_rgba(52,211,153,0.12)]">
//             <CheckCircle2 size={42} strokeWidth={1.8} />
//           </div>
//           <p className="relative mt-7 text-[10px] font-extrabold uppercase tracking-[0.24em] text-emerald-300">
//             Deposit request received
//           </p>
//           <h2 className="relative mt-2 text-2xl font-black tracking-tight text-white">
//             Submitted for Review
//           </h2>
//           <p className="relative mx-auto mt-3 max-w-sm text-sm leading-relaxed text-slate-400">
//             {successMessage || "Your deposit request has been received and is awaiting verification."}
//           </p>
//           <div className="relative mt-6 rounded-2xl border border-white/10 bg-black/20 p-4 text-left">
//             <div className="flex items-center justify-between gap-3 text-xs">
//               <span className="text-slate-500">Deposit amount</span>
//               <span className="font-bold text-[#e6c978]">
//                 {Number(amount).toLocaleString(undefined, { maximumFractionDigits: 4 })} USDT
//               </span>
//             </div>
//             <div className="mt-3 flex items-center justify-between gap-3 text-xs">
//               <span className="text-slate-500">Status</span>
//               {/* <span className="rounded-full border border-amber-300/20 bg-amber-300/10 px-2.5 py-1 font-bold text-amber-200">
//                 Pending verification
//               </span> */}
//               <span className="rounded-full border border-green-300/20 bg-green-300/10 px-2.5 py-1 font-bold text-green-300">
//   Success
// </span>
//             </div>
//           </div>
//           <button
//             type="button"
//             onClick={() => onClose?.()}
//             className="relative mt-7 w-full rounded-xl bg-gradient-to-r from-[#c6a24e] via-[#e8ce82] to-[#c6a24e] px-5 py-3.5 text-xs font-black uppercase tracking-[0.15em] text-[#17130a] transition hover:brightness-110"
//           >
//             Done
//           </button>
//         </div>
//       </div>
//     );
//   }

//   return (
//     <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-[#02050a]/90 p-0 backdrop-blur-md sm:p-4">
//       <div className="relative flex h-full w-full flex-col overflow-hidden bg-[#080e18] text-white shadow-[0_25px_100px_rgba(0,0,0,0.65)] sm:h-auto sm:max-h-[94vh] sm:max-w-2xl sm:rounded-[28px] sm:border sm:border-[#d6b45e]/25">
//         {/* Ambient background accents */}
//         <div className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-[#d6b45e]/[0.08] blur-3xl" />
//         <div className="pointer-events-none absolute -bottom-32 -left-24 h-72 w-72 rounded-full bg-cyan-500/[0.06] blur-3xl" />

//         {/* Header */}
//         <div className="relative flex items-center justify-between border-b border-white/[0.08] px-4 py-4 sm:px-6 sm:py-5">
//           <div className="flex min-w-0 items-center gap-3">
//             <button
//               type="button"
//               onClick={onClose}
//               className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-300 transition hover:border-[#d6b45e]/50 hover:text-[#f0d58c]"
//               aria-label="Close deposit window"
//             >
//               <ChevronLeft size={21} />
//             </button>
//             <div className="min-w-0">
//               <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#d6b45e]">
//                 Wallet
//               </p>
//               <h2 className="mt-0.5 truncate text-lg font-extrabold tracking-wide text-white sm:text-xl">
//                 Add Funds
//               </h2>
//             </div>
//           </div>

//           <div className="flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-400/[0.07] px-2.5 py-1.5">
//             <ShieldCheck size={13} className="text-emerald-300" />
//             <span className="text-[9px] font-bold uppercase tracking-[0.13em] text-emerald-200 sm:text-[10px]">
//               Secure Deposit
//             </span>
//           </div>
//         </div>

//         <div className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain">
//           <div className={`grid gap-5 p-4 sm:gap-6 sm:p-6 ${step === 2 ? "grid-cols-1 md:grid-cols-[0.92fr_1fr]" : "grid-cols-1"}`}>
//             {step === 2 && (
//               <section className="min-w-0 rounded-[22px] border border-[#d6b45e]/20 bg-gradient-to-b from-[#121b29] to-[#0c1420] p-4 sm:p-5">
//                 <div className="mb-4 flex items-center justify-between gap-3">
//                   <div>
//                     <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#d6b45e]">
//                       Send USDT to
//                     </p>
//                     <h3 className="mt-1 text-sm font-extrabold text-white">Deposit wallet</h3>
//                   </div>
//                   <div className="flex items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-400/[0.07] px-2.5 py-1.5">
//                     <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
//                     <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-200">
//                       BEP-20
//                     </span>
//                   </div>
//                 </div>

//                 <div className="flex flex-col items-center rounded-2xl border border-white/[0.07] bg-[#070c14]/70 px-3 py-5">
//                   {loading ? (
//                     <div className="flex h-[180px] w-[180px] flex-col items-center justify-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03]">
//                       <LoaderCircle size={25} className="animate-spin text-[#d6b45e]" />
//                       <span className="text-[10px] font-semibold text-slate-400">
//                         Loading wallet...
//                       </span>
//                     </div>
//                   ) : address ? (
//                     <div className="rounded-2xl border border-[#d6b45e]/50 bg-white p-2.5 shadow-[0_0_28px_rgba(214,180,94,0.12)]">
//                       <QRCodeCanvas value={address} size={164} level="H" includeMargin />
//                     </div>
//                   ) : (
//                     <div className="flex h-[185px] w-[185px] flex-col items-center justify-center gap-2 rounded-2xl border border-rose-400/20 bg-rose-400/[0.04] px-4 text-center">
//                       <Wallet size={25} className="text-rose-300" />
//                       <span className="text-xs font-bold text-rose-200">
//                         Address unavailable
//                       </span>
//                       <span className="text-[10px] leading-relaxed text-slate-500">
//                         Close this window and try again.
//                       </span>
//                     </div>
//                   )}

//                   <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">
//                     Wallet address
//                   </p>
//                   <div className="mt-2 w-full rounded-xl border border-white/10 bg-black/25 p-3">
//                     <p className="break-all text-center font-mono text-[10px] leading-relaxed text-[#e6c978] sm:text-[11px]">
//                       {loading ? "Loading address..." : address || "No deposit address available"}
//                     </p>
//                   </div>

//                   <button
//                     type="button"
//                     onClick={copyText}
//                     disabled={!address || loading}
//                     className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#d6b45e]/35 bg-[#d6b45e]/[0.08] px-4 py-3 text-[10px] font-extrabold tracking-[0.13em] text-[#f0d58c] transition hover:bg-[#d6b45e]/[0.15] disabled:cursor-not-allowed disabled:opacity-40"
//                   >
//                     {copied ? <Check size={14} /> : <Copy size={14} />}
//                     {copied ? "ADDRESS COPIED" : "COPY WALLET ADDRESS"}
//                   </button>
//                 </div>

//                 <div className="mt-4 flex gap-2.5 rounded-xl border border-amber-300/15 bg-amber-300/[0.045] p-3">
//                   <Info size={15} className="mt-0.5 shrink-0 text-[#e5c36c]" />
//                   <p className="text-[10px] leading-relaxed text-slate-400">
//                     Send <span className="font-bold text-[#e5c36c]">USDT on BEP-20 only</span>.
//                     Sending funds through another network may result in loss of funds.
//                   </p>
//                 </div>
//               </section>
//             )}

//             {/* Deposit details */}
//             <section className="min-w-0 space-y-5">
//               <div>
//                 <div className="mb-2 flex items-center gap-2">
//                   <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#d6b45e]/10 text-[#e6c978]">
//                     <ArrowDownToLine size={16} />
//                   </span>
//                   <h3 className="text-sm font-bold text-white">
//                     {step === 1 ? "Enter Deposit Amount" : "Enter Transaction Hash"}
//                   </h3>
//                 </div>
//                 <p className="pl-10 text-xs leading-relaxed text-slate-400">
//                   {step === 1 ? "Step 1 of 2 — enter the amount you transferred, then continue." : "Step 2 of 2 — paste your transaction hash and submit for verification."}
//                 </p>
//               </div>

//               <div className="space-y-4">
//                 {step === 1 ? (
//                   <div>
//                     <label
//                       htmlFor="deposit-amount"
//                       className="mb-2 block text-[11px] font-bold uppercase tracking-[0.12em] text-slate-300"
//                     >
//                       Deposit amount
//                     </label>
//                     <div className="flex items-center rounded-2xl border border-white/10 bg-[#101927] px-4 transition focus-within:border-[#d6b45e]/70 focus-within:ring-2 focus-within:ring-[#d6b45e]/10">
//                       <span className="mr-3 text-sm font-extrabold text-[#e5c36c]">USDT</span>
//                       <input
//                         id="deposit-amount"
//                         type="number"
//                         min="0"
//                         step="any"
//                         inputMode="decimal"
//                         value={amount}
//                         onChange={(event) => setAmount(event.target.value)}
//                         placeholder="0.00"
//                         className="min-w-0 w-full bg-transparent py-4 text-lg font-semibold text-white outline-none placeholder:text-slate-600"
//                       />
//                     </div>
//                     <p className="mt-2 text-[10px] text-slate-500">
//                       Enter the exact amount sent to the deposit wallet.
//                     </p>
//                   </div>
//                 ) : (
//                   <div>
//                     <label
//                       htmlFor="deposit-hash"
//                       className="mb-2 block text-[11px] font-bold uppercase tracking-[0.12em] text-slate-300"
//                     >
//                       Transaction hash
//                     </label>
//                     <textarea
//                       id="deposit-hash"
//                       rows={4}
//                       value={txnHash}
//                       onChange={(event) => setTxnHash(event.target.value)}
//                       placeholder="Paste your transaction hash here"
//                       spellCheck={false}
//                       className="w-full resize-none rounded-2xl border border-white/10 bg-[#101927] px-4 py-3.5 font-mono text-xs leading-relaxed text-white outline-none transition placeholder:font-sans placeholder:text-slate-600 focus:border-[#d6b45e]/70 focus:ring-2 focus:ring-[#d6b45e]/10"
//                     />
//                     <p className="mt-2 flex items-start gap-1.5 text-[10px] leading-relaxed text-slate-500">
//                       <Info size={12} className="mt-0.5 shrink-0 text-[#d6b45e]" />
//                       Make sure the hash belongs to your USDT transfer on the BEP-20 network.
//                     </p>
//                   </div>
//                 )}
//               </div>

//               <div className="flex flex-col-reverse gap-2.5 pt-1 sm:flex-row">
//                 {step === 1 ? (
//                   <>
//                     <button
//                       type="button"
//                       onClick={handleReset}
//                       disabled={submitting}
//                       className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.035] px-4 py-3 text-xs font-bold tracking-wide text-slate-300 transition hover:border-white/20 hover:bg-white/[0.07] disabled:opacity-50 sm:flex-1"
//                     >
//                       <RefreshCw size={14} />
//                       CLEAR AMOUNT
//                     </button>
//                     <button
//                       type="button"
//                       onClick={handleNextStep}
//                       disabled={submitting || loading || !address}
//                       className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#c6a24e] via-[#e8ce82] to-[#c6a24e] px-4 py-3.5 text-xs font-black tracking-[0.12em] text-[#17130a] shadow-[0_8px_25px_rgba(198,162,78,0.18)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-[1.35]"
//                     >
//                       NEXT
//                       <ArrowDownToLine size={15} />
//                     </button>
//                   </>
//                 ) : (
//                   <>
//                     <button
//                       type="button"
//                       onClick={() => setStep(1)}
//                       disabled={submitting}
//                       className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.035] px-4 py-3 text-xs font-bold tracking-wide text-slate-300 transition hover:border-white/20 hover:bg-white/[0.07] disabled:opacity-50 sm:flex-1"
//                     >
//                       <ChevronLeft size={15} />
//                       BACK
//                     </button>
//                     <button
//                       type="button"
//                       onClick={handleSubmit}
//                       disabled={submitting || loading || !address || !txnHash.trim()}
//                       className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#c6a24e] via-[#e8ce82] to-[#c6a24e] px-4 py-3.5 text-xs font-black tracking-[0.12em] text-[#17130a] shadow-[0_8px_25px_rgba(198,162,78,0.18)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-[1.35]"
//                     >
//                       {submitting ? (
//                         <>
//                           <LoaderCircle size={15} className="animate-spin" />
//                           VERIFYING & SUBMITTING...
//                         </>
//                       ) : (
//                         <>
//                           <ShieldCheck size={15} />
//                           VERIFY & SUBMIT
//                         </>
//                       )}
//                     </button>
//                   </>
//                 )}
//               </div>
//             </section>

          
//           </div>
//         </div>

//         <div className="relative flex items-center justify-center gap-2 border-t border-white/[0.07] px-4 py-3 text-center">
//           <ShieldCheck size={12} className="text-emerald-400" />
//           <p className="text-[9px] font-medium tracking-wide text-slate-500">
//             Always verify the network and wallet address before sending funds.
//           </p>
//         </div>
//       </div>
//     </div>
//   );
// }

import React, { useEffect, useState } from "react";
import api from "../../api/axios";
import { QRCodeCanvas } from "qrcode.react";
import {
  ArrowDownToLine,
  Check,
  CheckCircle2,
  ChevronLeft,
  Copy,
  Info,
  LoaderCircle,
  RefreshCw,
  ShieldCheck,
  Wallet,
  X,
} from "lucide-react";
import Swal from "sweetalert2";

const swalTheme = {
  background: "#15172a",
  color: "#f8fafc",
  confirmButtonColor: "#8b5cf6",
};

const formatAddress = (value) => String(value || "").trim();

const formatAmount = (value) =>
  Number(value || 0).toLocaleString(undefined, {
    maximumFractionDigits: 4,
  });

export default function DepositModal({
  onClose,
  onDepositSuccess,
  userId,
  walletAddress = "",
  isOpen = true,
}) {
  const [address, setAddress] = useState(formatAddress(walletAddress));
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [amount, setAmount] = useState("");
  const [txnHash, setTxnHash] = useState("");
  const [isSuccessMode, setIsSuccessMode] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [step, setStep] = useState(1);

  useEffect(() => {
    let cancelled = false;

    const fetchDepositAddress = async () => {
      if (!isOpen) return;

      // Use the admin wallet address supplied by Modals.jsx when available.
      if (formatAddress(walletAddress)) {
        setAddress(formatAddress(walletAddress));
        setLoading(false);
        return;
      }

      if (!userId) {
        setAddress("");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const token = localStorage.getItem("token");
        const res = await api.get("/deposit/get-address", {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!cancelled) {
          setAddress(formatAddress(res?.data?.address));
        }
      } catch (error) {
        console.error("Failed to fetch deposit address:", error);

        if (!cancelled) {
          await Swal.fire({
            ...swalTheme,
            icon: "error",
            title: "Address unavailable",
            text: "We could not load the deposit address. Please try again.",
          });
          onClose?.();
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchDepositAddress();

    return () => {
      cancelled = true;
    };
  }, [userId, walletAddress, isOpen]);

  const copyText = async () => {
    if (!address) return;

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(address);
      } else {
        const textArea = document.createElement("textarea");
        textArea.value = address;
        textArea.style.position = "fixed";
        textArea.style.opacity = "0";
        document.body.appendChild(textArea);
        textArea.select();
        const copiedSuccessfully = document.execCommand("copy");
        document.body.removeChild(textArea);

        if (!copiedSuccessfully) throw new Error("Clipboard copy failed");
      }

      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error("Address copy failed:", error);
      await Swal.fire({
        ...swalTheme,
        icon: "info",
        title: "Copy unavailable",
        text: "Please select and copy the wallet address manually.",
      });
    }
  };

  const handleReset = () => {
    setAmount("");
    setTxnHash("");
    setStep(1);
  };

  const handleNextStep = async () => {
    const numericAmount = Number(amount);

    if (
      !amount.trim() ||
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0
    ) {
      await Swal.fire({
        ...swalTheme,
        icon: "warning",
        title: "Enter deposit amount",
        text: "Please enter a valid amount greater than zero before continuing.",
        confirmButtonText: "OK",
      });
      return;
    }

    if (!address) {
      await Swal.fire({
        ...swalTheme,
        icon: "warning",
        title: "Deposit wallet unavailable",
        text: "The deposit wallet address is not ready. Please wait and try again.",
        confirmButtonText: "OK",
      });
      return;
    }

    setStep(2);
  };

  const handleSubmit = async () => {
    const numericAmount = Number(amount);
    const cleanHash = txnHash.trim();

    if (
      !amount.trim() ||
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0
    ) {
      await Swal.fire({
        ...swalTheme,
        icon: "warning",
        title: "Invalid deposit amount",
        text: "Enter an amount greater than zero to continue.",
      });
      return;
    }

    if (!cleanHash) {
      await Swal.fire({
        ...swalTheme,
        icon: "warning",
        title: "Transaction hash required",
        text: "Paste the transaction hash from your USDT BEP-20 transfer.",
      });
      return;
    }

    if (!address) {
      await Swal.fire({
        ...swalTheme,
        icon: "warning",
        title: "Deposit wallet not ready",
        text: "Your deposit address is not available yet. Please try again shortly.",
      });
      return;
    }

    try {
      setSubmitting(true);
      const token = localStorage.getItem("token");
      const response = await api.post(
        "/deposit/verify-deposit",
        {
          amount: numericAmount,
          transactionHash: cleanHash,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (response?.data?.success) {
        const message =
          response.data.message ||
          "Your deposit request has been received and is awaiting verification.";

        setSuccessMessage(message);

        // Notify the parent modal controller so it can close this view and
        // display the common success modal with the user's ID and amount.
        if (typeof onDepositSuccess === "function") {
          onDepositSuccess(numericAmount);
        } else {
          setIsSuccessMode(true);
        }
      } else {
        await Swal.fire({
          ...swalTheme,
          icon: "info",
          title: "Deposit request received",
          text:
            response?.data?.message ||
            "Your deposit request is being reviewed. Please wait for a status update.",
        });
      }
    } catch (error) {
      await Swal.fire({
        ...swalTheme,
        icon: "info",
        title: "Deposit verification pending",
        text:
          error.response?.data?.message ||
          "We could not confirm the request right now. Please check your transaction status before trying again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  if (isSuccessMode) {
    return (
      <div className="fixed inset-0 z-[2100] flex items-center justify-center bg-[#070817]/90 p-3 backdrop-blur-xl sm:p-5">
        <div className="relative w-full max-w-md overflow-hidden rounded-[30px] border border-emerald-400/20 bg-[#15172a] px-5 py-8 text-center shadow-[0_30px_100px_rgba(0,0,0,0.65)] sm:px-7 sm:py-10">
          <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-emerald-400/[0.09] blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-20 h-56 w-56 rounded-full bg-violet-500/[0.10] blur-3xl" />

          <div className="relative mx-auto flex h-20 w-20 items-center justify-center rounded-[26px] border border-emerald-300/25 bg-emerald-400/10 text-emerald-300 shadow-[0_0_40px_rgba(52,211,153,0.12)]">
            <CheckCircle2 size={42} strokeWidth={1.8} />
          </div>

          <p className="relative mt-6 text-[10px] font-extrabold uppercase tracking-[0.24em] text-emerald-300">
            Deposit request received
          </p>
          <h2 className="relative mt-2 text-2xl font-black tracking-tight text-white sm:text-3xl">
            Submitted for Review
          </h2>
          <p className="relative mx-auto mt-3 max-w-sm text-sm leading-relaxed text-slate-400">
            {successMessage ||
              "Your deposit request has been received and is awaiting verification."}
          </p>

          <div className="relative mt-6 rounded-2xl border border-white/[0.08] bg-black/20 p-4 text-left">
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="text-slate-500">Deposit amount</span>
              <span className="font-extrabold text-violet-200">
                {formatAmount(amount)} USDT
              </span>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3 text-xs">
              <span className="text-slate-500">Status</span>
              <span className="rounded-full border border-emerald-300/20 bg-emerald-300/10 px-2.5 py-1 font-bold text-emerald-300">
                Received
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onClose?.()}
            className="relative mt-7 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 via-violet-500 to-indigo-500 px-5 py-3.5 text-xs font-black uppercase tracking-[0.15em] text-white shadow-[0_10px_30px_rgba(124,58,237,0.25)] transition hover:brightness-110 active:scale-[0.99]"
          >
            <Check size={16} />
            Done
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-[#070817]/85 p-0 backdrop-blur-xl sm:p-4">
      <div className="relative flex h-full w-full flex-col overflow-hidden bg-[#0d0e19] text-white shadow-[0_30px_100px_rgba(0,0,0,0.7)] sm:h-auto sm:max-h-[94vh] sm:max-w-2xl sm:rounded-[30px] sm:border sm:border-violet-400/20">
        {/* Background accents */}
        <div className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-violet-600/[0.13] blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-24 h-72 w-72 rounded-full bg-cyan-500/[0.07] blur-3xl" />

        {/* Header */}
        <div className="relative flex items-center justify-between border-b border-white/[0.08] px-4 py-4 sm:px-6 sm:py-5">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-300 transition hover:border-violet-300/40 hover:bg-violet-400/10 hover:text-white"
              aria-label="Close deposit window"
            >
              <ChevronLeft size={21} />
            </button>

            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-violet-300">
                NEXA WALLET
              </p>
              <h2 className="mt-0.5 truncate text-lg font-extrabold tracking-wide text-white sm:text-xl">
                Add Funds
              </h2>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-400/[0.07] px-2.5 py-1.5">
            <ShieldCheck size={13} className="text-emerald-300" />
            <span className="text-[9px] font-bold uppercase tracking-[0.13em] text-emerald-200 sm:text-[10px]">
              Secure Deposit
            </span>
          </div>
        </div>

        {/* Step indicator */}
        <div className="relative px-4 pt-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex flex-1 items-center gap-2">
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-extrabold ${
                  step >= 1
                    ? "bg-violet-500 text-white"
                    : "bg-white/10 text-slate-400"
                }`}
              >
                1
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300 sm:text-xs">
                Amount
              </span>
              <div className="h-px flex-1 bg-white/10" />
            </div>
            <div className="flex flex-1 items-center gap-2">
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-extrabold ${
                  step === 2
                    ? "bg-violet-500 text-white"
                    : "bg-white/10 text-slate-400"
                }`}
              >
                2
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300 sm:text-xs">
                Transfer details
              </span>
            </div>
          </div>
        </div>

        <div className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div
            className={`grid gap-5 p-4 sm:gap-6 sm:p-6 ${
              step === 2
                ? "grid-cols-1 md:grid-cols-[0.92fr_1fr]"
                : "grid-cols-1"
            }`}
          >
            {step === 2 && (
              <section className="min-w-0 rounded-[24px] border border-violet-400/20 bg-gradient-to-b from-[#1b1d35] to-[#121426] p-4 sm:p-5">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-violet-300">
                      Send USDT to
                    </p>
                    <h3 className="mt-1 text-sm font-extrabold text-white">
                      Deposit wallet
                    </h3>
                  </div>
                  <div className="flex items-center gap-1.5 rounded-full border border-cyan-400/20 bg-cyan-400/[0.07] px-2.5 py-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-cyan-300" />
                    <span className="text-[9px] font-bold uppercase tracking-wider text-cyan-200">
                      BEP-20
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-center rounded-2xl border border-white/[0.07] bg-[#090b18]/75 px-3 py-5">
                  {loading ? (
                    <div className="flex h-[180px] w-[180px] flex-col items-center justify-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03]">
                      <LoaderCircle
                        size={25}
                        className="animate-spin text-violet-300"
                      />
                      <span className="text-[10px] font-semibold text-slate-400">
                        Loading wallet...
                      </span>
                    </div>
                  ) : address ? (
                    <div className="rounded-2xl border border-violet-300/50 bg-white p-2.5 shadow-[0_0_28px_rgba(139,92,246,0.16)]">
                      <QRCodeCanvas
                        value={address}
                        size={164}
                        level="H"
                        includeMargin
                      />
                    </div>
                  ) : (
                    <div className="flex h-[185px] w-[185px] flex-col items-center justify-center gap-2 rounded-2xl border border-rose-400/20 bg-rose-400/[0.04] px-4 text-center">
                      <Wallet size={25} className="text-rose-300" />
                      <span className="text-xs font-bold text-rose-200">
                        Address unavailable
                      </span>
                      <span className="text-[10px] leading-relaxed text-slate-500">
                        Close this window and try again.
                      </span>
                    </div>
                  )}

                  <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">
                    Wallet address
                  </p>
                  <div className="mt-2 w-full rounded-xl border border-white/10 bg-black/25 p-3">
                    <p className="break-all text-center font-mono text-[10px] leading-relaxed text-violet-200 sm:text-[11px]">
                      {loading
                        ? "Loading address..."
                        : address || "No deposit address available"}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={copyText}
                    disabled={!address || loading}
                    className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-violet-400/30 bg-violet-500/[0.10] px-4 py-3 text-[10px] font-extrabold tracking-[0.13em] text-violet-200 transition hover:border-violet-300/50 hover:bg-violet-500/[0.17] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                    {copied ? "ADDRESS COPIED" : "COPY WALLET ADDRESS"}
                  </button>
                </div>

                <div className="mt-4 flex gap-2.5 rounded-xl border border-amber-300/15 bg-amber-300/[0.045] p-3">
                  <Info size={15} className="mt-0.5 shrink-0 text-amber-300" />
                  <p className="text-[10px] leading-relaxed text-slate-400">
                    Send{" "}
                    <span className="font-bold text-amber-200">
                      USDT on BEP-20 only
                    </span>
                    . Sending funds through another network may result in loss
                    of funds.
                  </p>
                </div>
              </section>
            )}

            {/* Deposit details */}
            <section className="min-w-0 space-y-5">
              <div>
                <div className="mb-2 flex items-center gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-violet-400/20 bg-violet-500/10 text-violet-200">
                    <ArrowDownToLine size={17} />
                  </span>
                  <h3 className="text-sm font-bold text-white">
                    {step === 1
                      ? "Enter Deposit Amount"
                      : "Enter Transaction Hash"}
                  </h3>
                </div>
                <p className="pl-11 text-xs leading-relaxed text-slate-400">
                  {step === 1
                    ? "Step 1 of 2 — enter the amount you transferred, then continue."
                    : "Step 2 of 2 — paste your transaction hash and submit for verification."}
                </p>
              </div>

              <div className="space-y-4">
                {step === 1 ? (
                  <div>
                    <label
                      htmlFor="deposit-amount"
                      className="mb-2 block text-[11px] font-bold uppercase tracking-[0.12em] text-slate-300"
                    >
                      Deposit amount
                    </label>
                    <div className="flex items-center rounded-2xl border border-white/10 bg-[#17192c] px-4 transition focus-within:border-violet-400/70 focus-within:ring-2 focus-within:ring-violet-400/10">
                      <span className="mr-3 rounded-lg bg-violet-500/10 px-2 py-1.5 text-xs font-extrabold text-violet-200">
                        USDT
                      </span>
                      <input
                        id="deposit-amount"
                        type="number"
                        min="0"
                        step="any"
                        inputMode="decimal"
                        value={amount}
                        onChange={(event) => setAmount(event.target.value)}
                        placeholder="0.00"
                        className="min-w-0 w-full bg-transparent py-4 text-lg font-semibold text-white outline-none placeholder:text-slate-600"
                      />
                    </div>
                    <p className="mt-2 text-[10px] text-slate-500">
                      Enter the exact amount sent to the deposit wallet.
                    </p>
                  </div>
                ) : (
                  <div>
                    <label
                      htmlFor="deposit-hash"
                      className="mb-2 block text-[11px] font-bold uppercase tracking-[0.12em] text-slate-300"
                    >
                      Transaction hash
                    </label>
                    <textarea
                      id="deposit-hash"
                      rows={4}
                      value={txnHash}
                      onChange={(event) => setTxnHash(event.target.value)}
                      placeholder="Paste your transaction hash here"
                      spellCheck={false}
                      className="w-full resize-none rounded-2xl border border-white/10 bg-[#17192c] px-4 py-3.5 font-mono text-xs leading-relaxed text-white outline-none transition placeholder:font-sans placeholder:text-slate-600 focus:border-violet-400/70 focus:ring-2 focus:ring-violet-400/10"
                    />
                    <p className="mt-2 flex items-start gap-1.5 text-[10px] leading-relaxed text-slate-500">
                      <Info size={12} className="mt-0.5 shrink-0 text-violet-300" />
                      Make sure the hash belongs to your USDT transfer on the
                      BEP-20 network.
                    </p>
                  </div>
                )}
              </div>

              <div className="flex flex-col-reverse gap-2.5 pt-1 sm:flex-row">
                {step === 1 ? (
                  <>
                    <button
                      type="button"
                      onClick={handleReset}
                      disabled={submitting}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.035] px-4 py-3 text-xs font-bold tracking-wide text-slate-300 transition hover:border-white/20 hover:bg-white/[0.07] disabled:opacity-50 sm:flex-1"
                    >
                      <RefreshCw size={14} />
                      CLEAR AMOUNT
                    </button>
                    <button
                      type="button"
                      onClick={handleNextStep}
                      disabled={submitting || loading || !address}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-violet-500 to-indigo-500 px-4 py-3.5 text-xs font-black tracking-[0.12em] text-white shadow-[0_8px_25px_rgba(124,58,237,0.24)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-[1.35]"
                    >
                      NEXT
                      <ArrowDownToLine size={15} />
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      disabled={submitting}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.035] px-4 py-3 text-xs font-bold tracking-wide text-slate-300 transition hover:border-white/20 hover:bg-white/[0.07] disabled:opacity-50 sm:flex-1"
                    >
                      <ChevronLeft size={15} />
                      BACK
                    </button>
                    <button
                      type="button"
                      onClick={handleSubmit}
                      disabled={
                        submitting || loading || !address || !txnHash.trim()
                      }
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-violet-500 to-indigo-500 px-4 py-3.5 text-xs font-black tracking-[0.12em] text-white shadow-[0_8px_25px_rgba(124,58,237,0.24)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-[1.35]"
                    >
                      {submitting ? (
                        <>
                          <LoaderCircle size={15} className="animate-spin" />
                          VERIFYING & SUBMITTING...
                        </>
                      ) : (
                        <>
                          <ShieldCheck size={15} />
                          VERIFY & SUBMIT
                        </>
                      )}
                    </button>
                  </>
                )}
              </div>
            </section>
          </div>
        </div>

        <div className="relative flex items-center justify-center gap-2 border-t border-white/[0.07] px-4 py-3 text-center">
          <ShieldCheck size={12} className="text-emerald-400" />
          <p className="text-[9px] font-medium tracking-wide text-slate-500">
            Always verify the network and wallet address before sending funds.
          </p>
        </div>
      </div>
    </div>
  );
}
