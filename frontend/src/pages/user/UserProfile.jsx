
// import React, { useState } from "react";
// import { useAuth } from "../../context/AuthContext";

// import {
//   UserRound,
//   ShieldCheck,
//   CalendarDays,
//   Mail,
//   Globe2,
//   Wallet,
//   Copy,
//   Check,
//   Sparkles,
//   Fingerprint,
//   BadgeCheck,
//   Crown,
//   ArrowUpRight
// } from "lucide-react";

// // =====================================================
// // NEXA GLOBAL - USER PROFILE
// // PREMIUM DARK VIOLET + CYAN THEME
// // =====================================================
// function UserProfile() {
//   const { user } = useAuth();

//   const [copied, setCopied] = useState(false);

//   // ===================================================
//   // LOGIN REQUIRED
//   // ===================================================
//   if (!user) {
//     return (
//       <main className="flex min-h-[70vh] items-center justify-center bg-[#0d0e19] px-4 font-sans text-white">

//         <div className="relative w-full max-w-sm overflow-hidden rounded-[26px] border border-white/[0.09] bg-gradient-to-br from-[#1c1d32] to-[#111421] p-8 text-center shadow-2xl">

//           <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-violet-500/10 blur-3xl" />

//           <div className="relative mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-violet-400/20 bg-violet-400/10 text-violet-300">
//             <ShieldCheck size={30} />
//           </div>

//           <h2 className="relative text-xl font-extrabold text-white">
//             Login Required
//           </h2>

//           <p className="relative mt-2 text-sm leading-6 text-slate-400">
//             Please log in to view your account profile.
//           </p>

//         </div>
//       </main>
//     );
//   }

//   // ===================================================
//   // JOINING DATE
//   // PRESERVE EXISTING DISPLAY RULE
//   // ===================================================
//   let joinDate = "N/A";

//   if (user?.createdAt) {
//     const userDate = new Date(user.createdAt);
//     const thresholdDate = new Date("2026-08-01T00:00:00");

//     if (!Number.isNaN(userDate.getTime())) {
//       if (userDate < thresholdDate) {
//         joinDate = "01-Aug-2026";
//       } else {
//         joinDate = userDate
//           .toLocaleDateString("en-GB", {
//             day: "2-digit",
//             month: "short",
//             year: "numeric"
//           })
//           .replace(/ /g, "-");
//       }
//     }
//   }

//   // ===================================================
//   // USER DATA
//   // ===================================================
//   const walletAddress = user.walletAddress || "Not Provided";

//   const sponsorName =
//     user.sponsorName ||
//     user.sponsor?.name ||
//     user.referrerName ||
//     "N/A";

//   // ===================================================
//   // COPY WALLET ADDRESS
//   // ===================================================
//   const handleCopyWallet = async () => {
//     if (!user.walletAddress) return;

//     try {
//       await navigator.clipboard.writeText(user.walletAddress);

//       setCopied(true);

//       window.setTimeout(() => {
//         setCopied(false);
//       }, 1800);
//     } catch (error) {
//       console.error("Unable to copy wallet address:", error);
//     }
//   };

//   // ===================================================
//   // PROFILE DETAILS
//   // ===================================================
//   const details = [
//     {
//       label: "Sponsor ID",
//       value: user.sponsorId || "N/A",
//       icon: Fingerprint,
//       color: "violet"
//     },
//     {
//       label: "Sponsor Name",
//       value: sponsorName,
//       icon: UserRound,
//       color: "cyan"
//     },
//     {
//       label: "Full Name",
//       value: user.name || "N/A",
//       icon: UserRound,
//       color: "violet"
//     },
//     {
//       label: "Member ID",
//       value: user.userId || "N/A",
//       icon: BadgeCheck,
//       color: "cyan"
//     },
//     {
//       label: "Joining Date",
//       value: joinDate,
//       icon: CalendarDays,
//       color: "violet"
//     },
//     {
//       label: "Email Address",
//       value: user.email || "N/A",
//       icon: Mail,
//       color: "cyan"
//     },
//     {
//       label: "Country",
//       value: user.country || "India",
//       icon: Globe2,
//       color: "violet"
//     }
//   ];

//   // ===================================================
//   // MAIN UI
//   // ===================================================
//   return (
//     <main className="relative min-h-screen w-full overflow-hidden bg-[#0d0e19] px-3 pb-14 pt-5 font-sans text-white sm:px-5 sm:pt-7 lg:px-8">

//       {/* BACKGROUND EFFECTS */}
//       <div className="pointer-events-none absolute -right-40 -top-32 h-[420px] w-[420px] rounded-full bg-violet-600/[0.11] blur-[120px]" />

//       <div className="pointer-events-none absolute -left-40 top-[480px] h-[400px] w-[400px] rounded-full bg-cyan-500/[0.055] blur-[120px]" />

//       <div className="pointer-events-none absolute right-[20%] top-[900px] h-[300px] w-[300px] rounded-full bg-violet-500/[0.05] blur-[110px]" />

//       <div className="relative mx-auto max-w-[1150px]">

//         {/* =================================================
//             PAGE HEADER
//         ================================================= */}
//         <header className="mb-7 sm:mb-8">

//           <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-400/[0.07] px-3 py-1.5">
//             <Sparkles size={13} className="text-violet-300" />

//             <span className="text-[9px] font-extrabold uppercase tracking-[0.25em] text-violet-200">
//               NEXA GLOBAL / ACCOUNT
//             </span>
//           </div>

//           <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">

//             <div>
//               <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
//                 My <span className="text-violet-300">Profile</span>
//               </h1>

//               <p className="mt-2 text-sm text-slate-400">
//                 Your personal and account information in one place.
//               </p>
//             </div>

//             <div className="inline-flex w-fit items-center gap-2 rounded-full border border-emerald-400/15 bg-emerald-400/[0.06] px-3 py-2 text-[9px] font-extrabold uppercase tracking-[0.15em] text-emerald-300">
//               <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]" />
//               Account Profile
//             </div>

//           </div>
//         </header>

//         {/* =================================================
//             NEW MEMBER OVERVIEW SECTION
//         ================================================= */}
//         <section className="relative mb-6 overflow-hidden rounded-[26px] border border-white/10 bg-[#15182a] shadow-xl">
//           <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-cyan-500/10 blur-[90px]" />
//           <div className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-violet-600/10 blur-[90px]" />

//           <div className="relative p-5 sm:p-7">
//             <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
//               <div className="flex min-w-0 items-center gap-4">
//                 <div className="flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-cyan-500 text-white shadow-lg shadow-violet-500/20">
//                   <UserRound size={32} strokeWidth={1.7} />
//                 </div>
//                 <div className="min-w-0">
//                   <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-cyan-300">
//                     Welcome to Nexa Global
//                   </p>
//                   <h2 className="mt-1 break-words text-2xl font-extrabold text-white sm:text-3xl">
//                     {user.name || "Member"}
//                   </h2>
//                   <p className="mt-1 text-xs text-slate-400">
//                     Your member account overview
//                   </p>
//                 </div>
//               </div>

//               <div className="flex w-fit items-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-400/[0.07] px-4 py-3">
//                 <span className="h-2 w-2 rounded-full bg-emerald-400" />
//                 <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
//                   Account Active
//                 </span>
//               </div>
//             </div>

//             <div className="mt-6 flex flex-col gap-2 rounded-2xl border border-cyan-400/15 bg-[#0d1221] p-4 sm:flex-row sm:items-center sm:justify-between">
//               <div>
//                 <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-slate-500">
//                   Your Unique Member ID
//                 </p>
//                 <p className="mt-1 break-all font-mono text-xl font-extrabold tracking-wider text-cyan-300">
//                   {user.userId || "N/A"}
//                 </p>
//               </div>
//               <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
//                 <ShieldCheck size={17} className="text-cyan-400" />
//                 Verified Member
//               </div>
//             </div>

//             <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
//               <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
//                 <div className="mb-3 flex items-center gap-2 text-violet-300">
//                   <Fingerprint size={17} />
//                   <span className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400">Sponsor ID</span>
//                 </div>
//                 <p className="break-all text-sm font-bold text-white">{user.sponsorId || "N/A"}</p>
//               </div>

//               <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
//                 <div className="mb-3 flex items-center gap-2 text-cyan-300">
//                   <UserRound size={17} />
//                   <span className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400">Sponsor Name</span>
//                 </div>
//                 <p className="break-words text-sm font-bold text-white">{sponsorName}</p>
//               </div>

//               <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
//                 <div className="mb-3 flex items-center gap-2 text-violet-300">
//                   <CalendarDays size={17} />
//                   <span className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400">Joining Date</span>
//                 </div>
//                 <p className="text-sm font-bold text-white">{joinDate}</p>
//               </div>
//             </div>
//           </div>
//         </section>

//         {/* =================================================
//             PERSONAL INFORMATION
//         ================================================= */}
//         <section className="mb-5 overflow-hidden rounded-[24px] border border-white/[0.08] bg-gradient-to-b from-[#191b2c] to-[#111421] shadow-[0_18px_55px_rgba(0,0,0,0.22)]">

//           {/* SECTION HEADER */}
//           <div className="flex items-center gap-3 border-b border-white/[0.07] px-5 py-4 sm:px-6">

//             <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-400/20 bg-violet-400/[0.08] text-violet-300">
//               <UserRound size={18} />
//             </span>

//             <div>
//               <h3 className="text-sm font-extrabold text-white">
//                 Personal Information
//               </h3>

//               <p className="mt-0.5 text-[10px] text-slate-500">
//                 Basic details linked to your account
//               </p>
//             </div>

//           </div>

//           {/* DETAILS GRID */}
//           <div className="grid grid-cols-1 gap-px bg-white/[0.045] sm:grid-cols-2">

//             {details.map((item) => {
//               const Icon = item.icon;

//               const iconStyle =
//                 item.color === "cyan"
//                   ? "border-cyan-400/15 bg-cyan-400/[0.07] text-cyan-300"
//                   : "border-violet-400/15 bg-violet-400/[0.07] text-violet-300";

//               return (
//                 <div
//                   key={item.label}
//                   className="flex min-w-0 items-start gap-3 bg-[#151827] px-5 py-4 transition hover:bg-[#1a1d30] sm:px-6"
//                 >

//                   <span className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${iconStyle}`}>
//                     <Icon size={17} strokeWidth={1.8} />
//                   </span>

//                   <div className="min-w-0 flex-1">

//                     <p className="text-[9px] font-extrabold uppercase tracking-[0.17em] text-slate-500">
//                       {item.label}
//                     </p>

//                     <p className="mt-1.5 break-words text-sm font-semibold leading-6 text-slate-200">
//                       {item.value}
//                     </p>

//                   </div>

//                 </div>
//               );
//             })}

//           </div>

//         </section>

//         {/* =================================================
//             WALLET INFORMATION
//         ================================================= */}
//         <section className="overflow-hidden rounded-[24px] border border-cyan-400/[0.14] bg-gradient-to-br from-[#192032] via-[#151827] to-[#111421] shadow-[0_18px_55px_rgba(0,0,0,0.22)]">

//           {/* WALLET HEADER */}
//           <div className="flex items-center gap-3 border-b border-white/[0.07] px-5 py-4 sm:px-6">

//             <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/20 bg-cyan-400/[0.08] text-cyan-300">
//               <Wallet size={18} />
//             </span>

//             <div>
//               <h3 className="text-sm font-extrabold text-white">
//                 Wallet Information
//               </h3>

//               <p className="mt-0.5 text-[10px] text-slate-500">
//                 Registered BEP20 wallet address
//               </p>
//             </div>

//             <span className="ml-auto rounded-full border border-cyan-400/15 bg-cyan-400/[0.05] px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider text-cyan-300">
//               BEP20
//             </span>

//           </div>

//           {/* WALLET BODY */}
//           <div className="p-5 sm:p-6">

//             <p className="mb-2 text-[9px] font-extrabold uppercase tracking-[0.18em] text-cyan-300/70">
//               Registered Wallet Address
//             </p>

//             <div className="flex flex-col gap-3 rounded-2xl border border-cyan-400/10 bg-[#0d1120]/80 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">

//               <p className="min-w-0 break-all font-mono text-xs leading-6 text-cyan-200 sm:text-sm">
//                 {walletAddress}
//               </p>

//               {user.walletAddress && (
//                 <button
//                   type="button"
//                   onClick={handleCopyWallet}
//                   className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-xl border border-cyan-400/20 bg-cyan-400/[0.07] px-4 py-2.5 text-xs font-bold text-cyan-200 transition hover:border-cyan-300/50 hover:bg-cyan-400/[0.13] active:scale-95 sm:self-auto"
//                 >
//                   {copied ? (
//                     <Check size={15} className="text-emerald-400" />
//                   ) : (
//                     <Copy size={15} />
//                   )}

//                   {copied ? "Copied" : "Copy Address"}
//                 </button>
//               )}

//             </div>

//             <div className="mt-4 flex items-center gap-2 text-[10px] text-slate-500">
//               <ShieldCheck size={13} className="text-emerald-400" />
//               Your registered wallet information
//             </div>

//           </div>

//         </section>

//         {/* FOOTER */}
//         <footer className="mt-7 flex flex-wrap items-center justify-center gap-2 text-center text-[9px] font-bold uppercase tracking-[0.2em] text-slate-600">
//           <Sparkles size={12} className="text-violet-400" />
//           NEXA GLOBAL · MEMBER PROFILE
//           <ArrowUpRight size={11} className="text-cyan-400" />
//         </footer>

//       </div>
//     </main>
//   );
// }

// export default UserProfile;




















import React, { useEffect, useState } from "react";
import api from "../../api/axios";
import { useAuth } from "../../context/AuthContext";

import {
  UserRound,
  ShieldCheck,
  CalendarDays,
  Mail,
  Globe2,
  Wallet,
  Copy,
  Check,
  Sparkles,
  Fingerprint,
  BadgeCheck,
  Crown,
  ArrowUpRight,
  LockKeyhole,
  Loader2,
  AlertCircle
} from "lucide-react";

// =====================================================
// NEXA GLOBAL - USER PROFILE
// PREMIUM DARK VIOLET + CYAN THEME
// =====================================================
function UserProfile() {
  const { user, token } = useAuth();

  const [copied, setCopied] = useState(false);
  const [walletAddress, setWalletAddress] = useState(user?.walletAddress || "");
  const [walletAddressInput, setWalletAddressInput] = useState("");
  const [transactionPassword, setTransactionPassword] = useState("");
  const [savingWallet, setSavingWallet] = useState(false);
  const [walletMessage, setWalletMessage] = useState("");
  const [walletMessageType, setWalletMessageType] = useState("error");

  useEffect(() => {
    setWalletAddress(user?.walletAddress || "");
  }, [user?.walletAddress]);

  // ===================================================
  // LOGIN REQUIRED
  // ===================================================
  if (!user) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-[#0d0e19] px-4 font-sans text-white">

        <div className="relative w-full max-w-sm overflow-hidden rounded-[26px] border border-white/[0.09] bg-gradient-to-br from-[#1c1d32] to-[#111421] p-8 text-center shadow-2xl">

          <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-violet-500/10 blur-3xl" />

          <div className="relative mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-violet-400/20 bg-violet-400/10 text-violet-300">
            <ShieldCheck size={30} />
          </div>

          <h2 className="relative text-xl font-extrabold text-white">
            Login Required
          </h2>

          <p className="relative mt-2 text-sm leading-6 text-slate-400">
            Please log in to view your account profile.
          </p>

        </div>
      </main>
    );
  }

  // ===================================================
  // JOINING DATE
  // PRESERVE EXISTING DISPLAY RULE
  // ===================================================
  let joinDate = "N/A";

  if (user?.createdAt) {
    const userDate = new Date(user.createdAt);
    const thresholdDate = new Date("2026-08-01T00:00:00");

    if (!Number.isNaN(userDate.getTime())) {
      if (userDate < thresholdDate) {
        joinDate = "01-Aug-2026";
      } else {
        joinDate = userDate
          .toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric"
          })
          .replace(/ /g, "-");
      }
    }
  }

  // ===================================================
  // USER DATA
  // ===================================================
  const sponsorName =
    user.sponsorName ||
    user.sponsor?.name ||
    user.referrerName ||
    "N/A";

  // ===================================================
  // COPY WALLET ADDRESS
  // ===================================================
  const handleCopyWallet = async () => {
    if (!walletAddress) return;

    try {
      await navigator.clipboard.writeText(walletAddress);

      setCopied(true);

      window.setTimeout(() => {
        setCopied(false);
      }, 1800);
    } catch (error) {
      console.error("Unable to copy wallet address:", error);
    }
  };

  // ===================================================
  // SAVE WALLET ADDRESS (FIRST-TIME ONLY)
  // ===================================================
  const handleSaveWallet = async (event) => {
    event.preventDefault();

    const address = walletAddressInput.trim();

    if (walletAddress) {
      setWalletMessage("Your wallet address is already registered and locked.");
      setWalletMessageType("error");
      return;
    }

    if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
      setWalletMessage("Please enter a valid USDT BEP-20 wallet address.");
      setWalletMessageType("error");
      return;
    }

    if (!transactionPassword.trim()) {
      setWalletMessage("Please enter your transaction password.");
      setWalletMessageType("error");
      return;
    }

    if (!user?.userId || !token) {
      setWalletMessage("Your session has expired. Please log in again.");
      setWalletMessageType("error");
      return;
    }

    try {
      setSavingWallet(true);
      setWalletMessage("");

      const response = await api.put(
        `/user/update-wallet/${encodeURIComponent(user.userId)}`,
        {
          walletAddress: address,
          transactionPassword
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Wallet address could not be saved."
        );
      }

      setWalletAddress(response.data?.user?.walletAddress || address);
      setWalletAddressInput("");
      setTransactionPassword("");
      setWalletMessage("Wallet address saved successfully.");
      setWalletMessageType("success");
    } catch (error) {
      setWalletMessage(
        error.response?.data?.message ||
        error.message ||
        "Unable to save wallet address. Please try again."
      );
      setWalletMessageType("error");
    } finally {
      setSavingWallet(false);
    }
  };

  // ===================================================
  // PROFILE DETAILS
  // ===================================================
  const details = [
    {
      label: "Sponsor ID",
      value: user.sponsorId || "N/A",
      icon: Fingerprint,
      color: "violet"
    },
    {
      label: "Sponsor Name",
      value: sponsorName,
      icon: UserRound,
      color: "cyan"
    },
    {
      label: "Full Name",
      value: user.name || "N/A",
      icon: UserRound,
      color: "violet"
    },
    {
      label: "Member ID",
      value: user.userId || "N/A",
      icon: BadgeCheck,
      color: "cyan"
    },
    {
      label: "Joining Date",
      value: joinDate,
      icon: CalendarDays,
      color: "violet"
    },
    {
      label: "Email Address",
      value: user.email || "N/A",
      icon: Mail,
      color: "cyan"
    },
    {
      label: "Country",
      value: user.country || "India",
      icon: Globe2,
      color: "violet"
    }
  ];

  // ===================================================
  // MAIN UI
  // ===================================================
  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-[#0d0e19] px-3 pb-14 pt-5 font-sans text-white sm:px-5 sm:pt-7 lg:px-8">

      {/* BACKGROUND EFFECTS */}
      <div className="pointer-events-none absolute -right-40 -top-32 h-[420px] w-[420px] rounded-full bg-violet-600/[0.11] blur-[120px]" />

      <div className="pointer-events-none absolute -left-40 top-[480px] h-[400px] w-[400px] rounded-full bg-cyan-500/[0.055] blur-[120px]" />

      <div className="pointer-events-none absolute right-[20%] top-[900px] h-[300px] w-[300px] rounded-full bg-violet-500/[0.05] blur-[110px]" />

      <div className="relative mx-auto max-w-[1150px]">

        {/* =================================================
            PAGE HEADER
        ================================================= */}
        <header className="mb-7 sm:mb-8">

          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-400/[0.07] px-3 py-1.5">
            <Sparkles size={13} className="text-violet-300" />

            <span className="text-[9px] font-extrabold uppercase tracking-[0.25em] text-violet-200">
              NEXA GLOBAL / ACCOUNT
            </span>
          </div>

          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">

            <div>
              <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                My <span className="text-violet-300">Profile</span>
              </h1>

              <p className="mt-2 text-sm text-slate-400">
                Your personal and account information in one place.
              </p>
            </div>

            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-emerald-400/15 bg-emerald-400/[0.06] px-3 py-2 text-[9px] font-extrabold uppercase tracking-[0.15em] text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]" />
              Account Profile
            </div>

          </div>
        </header>

        {/* =================================================
            NEW MEMBER OVERVIEW SECTION
        ================================================= */}
        <section className="relative mb-6 overflow-hidden rounded-[26px] border border-white/10 bg-[#15182a] shadow-xl">
          <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-cyan-500/10 blur-[90px]" />
          <div className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-violet-600/10 blur-[90px]" />

          <div className="relative p-5 sm:p-7">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-4">
                <div className="flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-cyan-500 text-white shadow-lg shadow-violet-500/20">
                  <UserRound size={32} strokeWidth={1.7} />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-cyan-300">
                    Welcome to Nexa Global
                  </p>
                  <h2 className="mt-1 break-words text-2xl font-extrabold text-white sm:text-3xl">
                    {user.name || "Member"}
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Your member account overview
                  </p>
                </div>
              </div>

              <div className="flex w-fit items-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-400/[0.07] px-4 py-3">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
                  Account Active
                </span>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2 rounded-2xl border border-cyan-400/15 bg-[#0d1221] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-slate-500">
                  Your Unique Member ID
                </p>
                <p className="mt-1 break-all font-mono text-xl font-extrabold tracking-wider text-cyan-300">
                  {user.userId || "N/A"}
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
                <ShieldCheck size={17} className="text-cyan-400" />
                Verified Member
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
                <div className="mb-3 flex items-center gap-2 text-violet-300">
                  <Fingerprint size={17} />
                  <span className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400">Sponsor ID</span>
                </div>
                <p className="break-all text-sm font-bold text-white">{user.sponsorId || "N/A"}</p>
              </div>

              <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
                <div className="mb-3 flex items-center gap-2 text-cyan-300">
                  <UserRound size={17} />
                  <span className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400">Sponsor Name</span>
                </div>
                <p className="break-words text-sm font-bold text-white">{sponsorName}</p>
              </div>

              <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
                <div className="mb-3 flex items-center gap-2 text-violet-300">
                  <CalendarDays size={17} />
                  <span className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400">Joining Date</span>
                </div>
                <p className="text-sm font-bold text-white">{joinDate}</p>
              </div>
            </div>
          </div>
        </section>

        {/* =================================================
            PERSONAL INFORMATION
        ================================================= */}
        <section className="mb-5 overflow-hidden rounded-[24px] border border-white/[0.08] bg-gradient-to-b from-[#191b2c] to-[#111421] shadow-[0_18px_55px_rgba(0,0,0,0.22)]">

          {/* SECTION HEADER */}
          <div className="flex items-center gap-3 border-b border-white/[0.07] px-5 py-4 sm:px-6">

            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-400/20 bg-violet-400/[0.08] text-violet-300">
              <UserRound size={18} />
            </span>

            <div>
              <h3 className="text-sm font-extrabold text-white">
                Personal Information
              </h3>

              <p className="mt-0.5 text-[10px] text-slate-500">
                Basic details linked to your account
              </p>
            </div>

          </div>

          {/* DETAILS GRID */}
          <div className="grid grid-cols-1 gap-px bg-white/[0.045] sm:grid-cols-2">

            {details.map((item) => {
              const Icon = item.icon;

              const iconStyle =
                item.color === "cyan"
                  ? "border-cyan-400/15 bg-cyan-400/[0.07] text-cyan-300"
                  : "border-violet-400/15 bg-violet-400/[0.07] text-violet-300";

              return (
                <div
                  key={item.label}
                  className="flex min-w-0 items-start gap-3 bg-[#151827] px-5 py-4 transition hover:bg-[#1a1d30] sm:px-6"
                >

                  <span className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${iconStyle}`}>
                    <Icon size={17} strokeWidth={1.8} />
                  </span>

                  <div className="min-w-0 flex-1">

                    <p className="text-[9px] font-extrabold uppercase tracking-[0.17em] text-slate-500">
                      {item.label}
                    </p>

                    <p className="mt-1.5 break-words text-sm font-semibold leading-6 text-slate-200">
                      {item.value}
                    </p>

                  </div>

                </div>
              );
            })}

          </div>

        </section>

        {/* =================================================
            WALLET INFORMATION
        ================================================= */}
        <section className="overflow-hidden rounded-[24px] border border-cyan-400/[0.14] bg-gradient-to-br from-[#192032] via-[#151827] to-[#111421] shadow-[0_18px_55px_rgba(0,0,0,0.22)]">

          {/* WALLET HEADER */}
          <div className="flex items-center gap-3 border-b border-white/[0.07] px-5 py-4 sm:px-6">

            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/20 bg-cyan-400/[0.08] text-cyan-300">
              <Wallet size={18} />
            </span>

            <div>
              <h3 className="text-sm font-extrabold text-white">
                Wallet Information
              </h3>

              <p className="mt-0.5 text-[10px] text-slate-500">
                Registered BEP20 wallet address
              </p>
            </div>

            <span className="ml-auto rounded-full border border-cyan-400/15 bg-cyan-400/[0.05] px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider text-cyan-300">
              BEP20
            </span>

          </div>

          {/* WALLET BODY */}
          <div className="p-5 sm:p-6">

            <p className="mb-2 text-[9px] font-extrabold uppercase tracking-[0.18em] text-cyan-300/70">
              Registered Wallet Address
            </p>

            {walletAddress ? (
              <>
                <div className="flex flex-col gap-3 rounded-2xl border border-cyan-400/10 bg-[#0d1120]/80 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
                  <p className="min-w-0 break-all font-mono text-xs leading-6 text-cyan-200 sm:text-sm">
                    {walletAddress}
                  </p>

                  <button
                    type="button"
                    onClick={handleCopyWallet}
                    className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-xl border border-cyan-400/20 bg-cyan-400/[0.07] px-4 py-2.5 text-xs font-bold text-cyan-200 transition hover:border-cyan-300/50 hover:bg-cyan-400/[0.13] active:scale-95 sm:self-auto"
                  >
                    {copied ? (
                      <Check size={15} className="text-emerald-400" />
                    ) : (
                      <Copy size={15} />
                    )}
                    {copied ? "Copied" : "Copy Address"}
                  </button>
                </div>

                <div className="mt-4 flex items-center gap-2 text-[10px] text-slate-500">
                  <ShieldCheck size={13} className="text-emerald-400" />
                  Your registered wallet is locked and cannot be changed.
                </div>
              </>
            ) : (
              <form onSubmit={handleSaveWallet} className="space-y-4">
                <div className="rounded-xl border border-amber-400/20 bg-amber-400/[0.06] p-3 text-xs leading-5 text-amber-200">
                  Wallet address not found. Add your USDT BEP-20 address to continue.
                  <span className="mt-1 block text-[10px] text-amber-200/70">
                    Please check the address carefully. Once saved, it will be permanently locked.
                  </span>
                </div>

                <div>
                  <label className="mb-2 block text-[9px] font-extrabold uppercase tracking-[0.18em] text-cyan-300/80">
                    USDT BEP-20 Wallet Address
                  </label>
                  <input
                    type="text"
                    value={walletAddressInput}
                    onChange={(event) => setWalletAddressInput(event.target.value)}
                    placeholder="Enter your 0x wallet address"
                    autoComplete="off"
                    spellCheck={false}
                    disabled={savingWallet}
                    className="w-full rounded-xl border border-cyan-400/15 bg-[#0d1120] px-4 py-3 text-xs text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-300/50 disabled:opacity-50"
                  />
                </div>

                <div>
                  <label className="mb-2 flex items-center gap-2 text-[9px] font-extrabold uppercase tracking-[0.18em] text-cyan-300/80">
                    <LockKeyhole size={13} /> Transaction Password
                  </label>
                  <input
                    type="password"
                    value={transactionPassword}
                    onChange={(event) => setTransactionPassword(event.target.value)}
                    placeholder="Enter your transaction password"
                    autoComplete="current-password"
                    disabled={savingWallet}
                    className="w-full rounded-xl border border-cyan-400/15 bg-[#0d1120] px-4 py-3 text-xs text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-300/50 disabled:opacity-50"
                  />
                </div>

                {walletMessage && (
                  <div className={`flex items-start gap-2 rounded-xl border p-3 text-xs leading-5 ${
                    walletMessageType === "success"
                      ? "border-emerald-400/20 bg-emerald-400/[0.06] text-emerald-300"
                      : "border-red-400/20 bg-red-400/[0.06] text-red-300"
                  }`}>
                    {walletMessageType === "success" ? (
                      <Check size={15} className="mt-0.5 shrink-0" />
                    ) : (
                      <AlertCircle size={15} className="mt-0.5 shrink-0" />
                    )}
                    <span>{walletMessage}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={savingWallet || !walletAddressInput.trim() || !transactionPassword.trim()}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-300/20 bg-gradient-to-r from-cyan-600 to-violet-600 px-4 py-3.5 text-xs font-black tracking-[0.12em] text-white shadow-lg shadow-cyan-900/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {savingWallet ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      SAVING WALLET ADDRESS...
                    </>
                  ) : (
                    <>
                      <ShieldCheck size={16} />
                      SAVE WALLET ADDRESS
                    </>
                  )}
                </button>
              </form>
            )}

            {walletAddress && walletMessage && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-400/[0.06] p-3 text-xs text-emerald-300">
                <Check size={15} />
                {walletMessage}
              </div>
            )}

          </div>

        </section>

        {/* FOOTER */}
        <footer className="mt-7 flex flex-wrap items-center justify-center gap-2 text-center text-[9px] font-bold uppercase tracking-[0.2em] text-slate-600">
          <Sparkles size={12} className="text-violet-400" />
          NEXA GLOBAL · MEMBER PROFILE
          <ArrowUpRight size={11} className="text-cyan-400" />
        </footer>

      </div>
    </main>
  );
}

export default UserProfile;
