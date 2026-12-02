

// import React, { useEffect, useRef, useState } from "react";
// import { useNavigate } from "react-router-dom";
// import api from "../../api/axios";
// import MessageModal from "./MessageModal";
// import { useAuth } from "../../context/AuthContext";
// import {
//   X,
//   Eye,
//   EyeOff,
//   CheckCircle2,
//   AlertCircle,
//   Wallet,
//   User,
//   LockKeyhole,
//   RefreshCw,
//   Gem
// } from "lucide-react";

// const formatUSD = (amount) =>
//   `$${Number(amount || 0).toLocaleString("en-US", {
//     minimumFractionDigits: 2,
//     maximumFractionDigits: 2
//   })}`;

// const TopUpModalWithInput = ({ onClose, onSuccess, mode = "modal" }) => {
//   const { user: loggedInUser, token, login } = useAuth();
//   const navigate = useNavigate();
//   const isPage = mode === "page";
//   const handleClose = () => {
//     if (onClose) return onClose();
//     navigate("/dashboard", { replace: true });
//   };
//   const isPromoUser = String(loggedInUser?.role || "").toLowerCase() === "promo";

//  const [memberId, setMemberId] = useState("");

//   const [fundWallet, setFundWallet] = useState(0);
//   const [walletLoading, setWalletLoading] = useState(true);

//   const [receiverName, setReceiverName] = useState("");
//   const [isCheckingName, setIsCheckingName] = useState(false);

//   const [transactionPassword, setTransactionPassword] = useState("");
//   const [showPassword, setShowPassword] = useState(false);

//   const [loading, setLoading] = useState(false);

//   const [messageModal, setMessageModal] = useState({
//     open: false,
//     title: "",
//     message: "",
//     type: "info"
//   });

//   const [activationSucceeded, setActivationSucceeded] = useState(false);
//   const [successNote, setSuccessNote] = useState("");

//   const checkRequestId = useRef(0);

//   // Nexa Global currently offers only one package in this flow.
//   const amount = 31;
//   const isValidAmount = Number.isFinite(amount) && amount === 31;
//   const hasSufficientBalance = fundWallet >= amount;

//   const showMessage = (title, message, type = "info") => {
//     setMessageModal({
//       open: true,
//       title,
//       message,
//       type
//     });
//   };

//   // FETCH WALLET BALANCE
//   const fetchBalance = async () => {
//     if (isPromoUser) {
//       setWalletLoading(false);
//       return;
//     }

//     if (!loggedInUser?.userId || !token) {
//       setWalletLoading(false);
//       return;
//     }

//     try {
//       setWalletLoading(true);

//       const response = await api.get(
//         `/user/${loggedInUser.userId}`,
//         {
//           headers: {
//             Authorization: `Bearer ${token}`
//           }
//         }
//       );

//       const userData = response.data?.user;

//       if (userData) {
//         setFundWallet(Number(userData.walletBalance) || 0);
//       }
//     } catch (error) {
//       console.error("Wallet balance error:", error);

//       showMessage(
//         "Wallet Error",
//         "Unable to load your wallet balance. Please try again.",
//         "error"
//       );
//     } finally {
//       setWalletLoading(false);
//     }
//   };

//   useEffect(() => {
//     fetchBalance();
//   }, [loggedInUser?.userId, loggedInUser?.role, token]);

//   // DEBOUNCED MEMBER ID VERIFICATION
//   useEffect(() => {
//     const currentRequest = ++checkRequestId.current;
//     const cleanMemberId = memberId.trim().toUpperCase();

//     if (cleanMemberId.length < 5) {
//       setReceiverName("");
//       setIsCheckingName(false);
//       return;
//     }

//     setReceiverName("");
//     setIsCheckingName(true);

//     const timeoutId = setTimeout(async () => {
//       try {
//         const response = await api.get(
//           `/user/check-sponsor/${encodeURIComponent(cleanMemberId)}`
//         );

//         if (currentRequest !== checkRequestId.current) return;

//         if (response.data?.name) {
//           setReceiverName(response.data.name);
//         } else {
//           setReceiverName("Invalid User ID");
//         }
//       } catch (error) {
//         if (currentRequest !== checkRequestId.current) return;

//         setReceiverName("Invalid User ID");
//       } finally {
//         if (currentRequest === checkRequestId.current) {
//           setIsCheckingName(false);
//         }
//       }
//     }, 500);

//     return () => clearTimeout(timeoutId);
//   }, [memberId]);

//   // RESET FORM
//   const handleReset = () => {
//     setMemberId(loggedInUser?.userId || "");
//     setTransactionPassword("");
//     setShowPassword(false);
//   };

//   // CLOSE MESSAGE MODAL
//   const handleMessageClose = () => {
//     setMessageModal((previous) => ({
//       ...previous,
//       open: false
//     }));

//     if (activationSucceeded) {
//       setActivationSucceeded(false);

//       if (onSuccess) {
//         onSuccess();
//       } else {
//         onClose?.();
//       }
//     }
//   };

//   // NORMAL PACKAGE ACTIVATION
//   const handleBuyPackage = async (event) => {
//     event.preventDefault();

//     if (!loggedInUser?.userId || !token) {
//       showMessage(
//         "Authentication Required",
//         "Please log in again to continue.",
//         "error"
//       );
//       return;
//     }

//     if (!isValidAmount) {
//       showMessage(
//         "Invalid Package",
//         "Please select a valid package amount.",
//         "error"
//       );
//       return;
//     }

//     // PROMO PACKAGE: create dummy record only; do not use normal activation route.
//     if (isPromoUser) {
//       try {
//         setLoading(true);

//         const response = await api.post(
//           "/promo/activate",
//           {
//             packageType: "Normal",
//             packageAmount: amount
//           },
//           {
//             headers: {
//               Authorization: `Bearer ${token}`
//             }
//           }
//         );

//         if (!response.data?.success || !response.data?.data) {
//           throw new Error(
//             response.data?.message || "Promo package creation failed."
//           );
//         }

//         const promoData = response.data.data;
//         const generatedUserId = promoData.userId || "";
//         const generatedName = promoData.name || "";
//         const generatedAmount = Number(
//           promoData.packageAmount ?? promoData.amount ?? amount
//         );
//         // MessageModal recognizes this format and renders its normal
//         // Activation Summary design with generated ID and generated name.
//         setReceiverName(generatedName);
//              setSuccessNote("");

//         setActivationSucceeded(true);

//         showMessage(
//           "Activation Successful",
//           `Promo package of $${generatedAmount} activation created successfully for ${generatedUserId}.`,
//           "success"
//         );
//       } catch (error) {
//         console.error("Promo activation error:", error);

//         showMessage(
//           "Promo Creation Failed",
//           error.response?.data?.message ||
//             error.message ||
//             "Unable to create promo package. Please try again.",
//           "error"
//         );
//       } finally {
//         setLoading(false);
//       }

//       return;
//     }

//     if (!memberId.trim()) {
//       showMessage(
//         "Member ID Required",
//         "Please enter the receiver Member ID.",
//         "error"
//       );
//       return;
//     }

//     if (isCheckingName) {
//       showMessage(
//         "Please Wait",
//         "Member ID verification is still in progress.",
//         "info"
//       );
//       return;
//     }

//     if (receiverName === "Invalid User ID" || !receiverName) {
//       showMessage(
//         "Invalid Member",
//         "Please enter a valid Member ID.",
//         "error"
//       );
//       return;
//     }

//     if (!transactionPassword.trim()) {
//       showMessage(
//         "Password Required",
//         "Please enter your transaction password.",
//         "error"
//       );
//       return;
//     }

//     if (!hasSufficientBalance) {
//       showMessage(
//         "Insufficient Balance",
//         "Your fund wallet balance is insufficient for this package.",
//         "error"
//       );
//       return;
//     }

//     try {
//       setLoading(true);

//       const response = await api.post(
//         "/package/activate",
//         {
//           userId: loggedInUser.userId,
//           memberId: memberId.trim().toUpperCase(),
//           packageAmount: amount,
//           txnPassword: transactionPassword
//         },
//         {
//           headers: {
//             Authorization: `Bearer ${token}`
//           }
//         }
//       );

//       if (!response.data?.success) {
//         throw new Error(
//           response.data?.message || "Package activation failed."
//         );
//       }

//       // REFRESH WALLET AFTER SUCCESS
//       try {
//         const refreshedResponse = await api.get(
//           `/user/${loggedInUser.userId}`,
//           {
//             headers: {
//               Authorization: `Bearer ${token}`
//             }
//           }
//         );

//         if (refreshedResponse.data?.user) {
//           const refreshedUser = refreshedResponse.data.user;

//           setFundWallet(
//             Number(refreshedUser.walletBalance) || 0
//           );

//           if (login) {
//             login(refreshedUser, token);
//           }
//         }
//       } catch (refreshError) {
//         console.error("Wallet refresh error:", refreshError);
//       }

//       setTransactionPassword("");
//       setSuccessNote("");
//       setActivationSucceeded(true);

//       showMessage(
//         "Activation Successful",
//         response.data.message ||
//           `Your $31 Starter Package has been activated successfully.`,
//         "success"
//       );

//     } catch (error) {
//       console.error("Package activation error:", error);

//       showMessage(
//         "Activation Failed",
//         error.response?.data?.message ||
//           error.message ||
//           "Unable to activate package. Please try again.",
//         "error"
//       );

//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <>
//       <div
//         className={isPage
//           ? "mx-auto w-full max-w-4xl min-h-[calc(100vh-5rem)] rounded-[26px] border border-violet-400/20 bg-[#111321] shadow-[0_24px_80px_rgba(0,0,0,.38)]"
//           : "fixed inset-0 z-[9990] flex items-center justify-center bg-[#050611]/85 p-2.5 backdrop-blur-md sm:p-5"}
//         onMouseDown={!isPage ? (event) => {
//           if (event.target === event.currentTarget && !loading) handleClose();
//         } : undefined}
//       >
//         {/* MAIN CONTENT / MODAL */}
//         <div className={isPage
//           ? "relative flex w-full flex-col"
//           : "relative flex max-h-[94dvh] w-full max-w-[480px] flex-col overflow-hidden rounded-[26px] border border-violet-400/20 bg-[#111321] shadow-[0_24px_80px_rgba(0,0,0,.58)]"}>

//           {/* HEADER */}
//           <div className="relative shrink-0 overflow-hidden border-b border-white/[0.07] bg-gradient-to-r from-[#211b42] via-[#171a30] to-[#111321] px-5 py-4">

//             <div className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full border border-[#c4b5fd]/10" />

//             <div className="relative flex items-center justify-between gap-3">

//               <div className="flex items-center gap-3">

//                 <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-violet-300/25 bg-violet-400/10">
//                   <Gem size={21} className="text-violet-300" />
//                 </div>

//                 <div>
//                   <p className="text-[9px] font-extrabold uppercase tracking-[0.25em] text-[#8b5cf6]">
//                     Nexa Global
//                   </p>

//                   <h2 className="mt-1 text-base font-black tracking-wide text-white">
//                     Package Activation
//                   </h2>
//                 </div>

//               </div>

//               <button
//                 type="button"
//                 onClick={handleClose}
//                 disabled={loading}
//                 aria-label="Close modal"
//                 className="rounded-lg border border-white/10 p-2 text-gray-400 transition hover:border-violet-300/40 hover:bg-white/5 hover:text-white disabled:opacity-50"
//               >
//                 <X size={19} />
//               </button>

//             </div>
//           </div>

//           {/* MODAL CONTENT */}
//           <div className={isPage ? "w-full p-4 sm:p-6 lg:p-8" : "min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5"}>

//             <form
//               onSubmit={handleBuyPackage}
//               className="space-y-4"
//             >

//               {/* MEMBER ID */}
//               {!isPromoUser && (
//               <div>

//                 <label className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-[0.16em] text-violet-300">
//                   User ID
//                 </label>

//                 <div className="relative">

//                   <User
//                     size={16}
//                     className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
//                   />

//                   <input
//                     type="text"
//                     value={memberId}
//                     onChange={(event) => {
//                       setMemberId(event.target.value.toUpperCase());
//                     }}
//                     placeholder="Enter Member ID"
//                     autoComplete="off"
//                     required
//                     disabled={loading}
//                     className="w-full rounded-lg border border-violet-400/20 bg-[#111720] py-3 pl-10 pr-3 text-sm font-semibold uppercase text-white outline-none transition placeholder:normal-case placeholder:text-gray-600 focus:border-violet-300 focus:ring-1 focus:ring-violet-300/30 disabled:opacity-60"
//                   />

//                 </div>

//                 {/* MEMBER VALIDATION */}
//                 <div className="mt-2 min-h-5 px-1">

//                   {isCheckingName && (
//                     <span className="flex items-center gap-2 text-[11px] text-gray-400">
//                       <span className="h-3 w-3 animate-spin rounded-full border-2 border-[#8b5cf6] border-t-transparent" />
//                       Verifying Member ID...
//                     </span>
//                   )}

//                   {!isCheckingName && receiverName && receiverName !== "Invalid User ID" && (
//                     <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-400">
//                       <CheckCircle2 size={14} />
//                       {receiverName}
//                     </span>
//                   )}

//                   {!isCheckingName && receiverName === "Invalid User ID" && (
//                     <span className="flex items-center gap-1.5 text-xs font-bold text-red-400">
//                       <AlertCircle size={14} />
//                       Invalid Member ID
//                     </span>
//                   )}

//                 </div>

//               </div>

//               )}


//               {/* PACKAGE DETAILS — SINGLE $31 STARTER PACKAGE */}
//               <div className="relative overflow-hidden rounded-[20px] border border-violet-400/20 bg-gradient-to-br from-[#211d3c] via-[#171a2b] to-[#111321] p-4 sm:p-5 shadow-[0_12px_35px_rgba(0,0,0,.18)]">
//                 <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full border border-violet-300/10" />
//                 <div className="relative flex items-center justify-between gap-4">
//                   <div className="flex min-w-0 items-center gap-3">
//                     <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-violet-300/20 bg-violet-400/10 text-violet-300">
//                       <Gem size={21} />
//                     </div>
//                     <div className="min-w-0">
//                       <p className="text-[9px] font-extrabold uppercase tracking-[0.2em] text-violet-300">
//                         Your package
//                       </p>
//                       <h3 className="mt-1 text-base font-black text-white">
//                         Starter Package
//                       </h3>
//                       <p className="mt-0.5 text-[11px] text-slate-400">
//                         Single package activation
//                       </p>
//                     </div>
//                   </div>

//                   <div className="shrink-0 text-right">
//                     <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
//                       Package price
//                     </p>
//                     <p className="mt-1 text-2xl font-black tracking-tight text-violet-300">
//                       {formatUSD(amount)}
//                     </p>
//                   </div>
//                 </div>
//                 <div className="relative mt-4 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
//                   <div className="h-full w-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-400" />
//                 </div>
              
//               </div>

            

//               {/* WALLET BALANCE */}
//               {!isPromoUser && (
//               <div className="rounded-xl border border-white/[0.08] bg-[#111720] p-3.5">

//                 <div className="flex items-center justify-between">

//                   <div className="flex items-center gap-2.5">

//                     <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-400/10 text-emerald-400">
//                       <Wallet size={18} />
//                     </div>

//                     <div>
//                       <p className="text-[9px] font-bold uppercase tracking-wider text-gray-500">
//                         Fund Wallet
//                       </p>

//                       <p className="mt-0.5 text-sm font-bold text-white">
//                         Available Balance
//                       </p>
//                     </div>

//                   </div>

//                   <div className="text-right">

//                     {walletLoading ? (
//                       <RefreshCw
//                         size={17}
//                         className="animate-spin text-violet-300"
//                       />
//                     ) : (
//                       <p className="text-lg font-black text-emerald-400">
//                         {formatUSD(fundWallet)}
//                       </p>
//                     )}

//                   </div>

//                 </div>

//                 {!walletLoading && (
//                   <div className="mt-3 flex items-center justify-between border-t border-white/[0.07] pt-2.5">

                 

              

//                   </div>
//                 )}

//               </div>

//               )}

//               {/* USER ID */}
//               {/* <div>

//                 <label className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-[0.16em] text-gray-400">
//                   Your User ID
//                 </label>

//                 <div className="relative">

//                   <User
//                     size={16}
//                     className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
//                   />

//                   <input
//                     type="text"
//                     value={loggedInUser?.userId || ""}
//                     readOnly
//                     className="w-full rounded-lg border border-white/10 bg-[#111720] py-3 pl-10 pr-3 text-sm font-semibold text-gray-400 outline-none"
//                   />

//                 </div>

//               </div> */}

//               {/* TRANSACTION PASSWORD */}
//               {!isPromoUser && (
//               <div>

//                 <label className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-[0.16em] text-violet-300">
//                   Transaction Password
//                 </label>

//                 <div className="relative">

//                   <LockKeyhole
//                     size={16}
//                     className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
//                   />

//                   <input
//                     type={showPassword ? "text" : "password"}
//                     value={transactionPassword}
//                     onChange={(event) => {
//                       setTransactionPassword(event.target.value);
//                     }}
//                     placeholder="Enter transaction password"
//                     autoComplete="current-password"
//                     required
//                     disabled={loading}
//                     className="w-full rounded-lg border border-white/10 bg-[#111720] py-3 pl-10 pr-12 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-violet-300 focus:ring-1 focus:ring-violet-300/25 disabled:opacity-60"
//                   />

//                   <button
//                     type="button"
//                     onClick={() => setShowPassword((previous) => !previous)}
//                     aria-label={showPassword ? "Hide password" : "Show password"}
//                     className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 transition hover:text-violet-300"
//                   >
//                     {showPassword ? (
//                       <EyeOff size={18} />
//                     ) : (
//                       <Eye size={18} />
//                     )}
//                   </button>

//                 </div>

//               </div>

               

//               )}

//               {/* BUTTONS */}
//               <div className="flex gap-2 pt-1">

               

//                 <button
//                   type="submit"
//                   disabled={
//                     loading ||
//                     !isValidAmount ||
//                     (!isPromoUser && (
//                       walletLoading ||
//                       !hasSufficientBalance ||
//                       isCheckingName ||
//                       receiverName === "Invalid User ID" ||
//                       !receiverName
//                     ))
//                   }
//                   className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#6d4aff] via-[#a78bfa] to-[#6d4aff] px-3 py-3 text-xs font-black uppercase tracking-wider text-black shadow-[0_8px_24px_rgba(109,74,255,0.28)] transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
//                 >

//                   {loading ? (
//                     <>
//                       <RefreshCw size={15} className="animate-spin" />
//                       Processing...
//                     </>
//                   ) : (
//                     <>
//                       {isPromoUser ? "Buy Promo Package" : "Buy Package"}
//                       <CheckCircle2 size={16} />
//                     </>
//                   )}

//                 </button>

//               </div>


//                 {/* PACKAGE BENEFITS */}
//               <section className="rounded-[20px] border border-white/[0.08] bg-[#171a29] p-4">
//                 <h3 className="mb-3 text-sm font-extrabold text-[#f0efff]">
//                   Every package includes
//                 </h3>

//                 <div className="space-y-3">
//                   <div className="flex items-start gap-3">
//                     <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300">
//                       <CheckCircle2 size={18} />
//                     </span>
//                     <div className="min-w-0">
//                       <p className="text-sm font-bold text-slate-100">10% Direct income</p>
//                       <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
//                         Instantly, on every package your directs buy or upgrade.
//                       </p>
//                     </div>
//                   </div>

//                   <div className="flex items-start gap-3">
//                     <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-400/10 text-blue-300">
//                       <Gem size={18} />
//                     </span>
//                     <div className="min-w-0">
//                       <p className="text-sm font-bold text-slate-100">Global Team Level rewards</p>
//                       <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
//                         Cash rewards that unlock as your global team grows, paid out daily.
//                       </p>
//                     </div>
//                   </div>

//                   <div className="flex items-start gap-3">
//                     <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-300">
//                       <User size={18} />
//                     </span>
//                     <div className="min-w-0">
//                       <p className="text-sm font-bold text-slate-100">Daily Team override</p>
//                       <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
//                         A share of your team's daily rewards, up to 20 levels deep.
//                       </p>
//                     </div>
//                   </div>
//                 </div>

             
//               </section>

            

//             </form>

//           </div>

//           {/* FOOTER */}
//           <div className="shrink-0 border-t border-white/[0.07] px-4 py-3 text-center">
//             <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-gray-600">
//               NEXA GLOBAL
//             </p>
//           </div>

//         </div>
//       </div>

//       {/* MESSAGE MODAL */}
//       <div className="relative z-[999999]">
//        <MessageModal
//   isOpen={messageModal.open}
//   onClose={handleMessageClose}
//   title={messageModal.title}
//   message={messageModal.message}
//   type={messageModal.type}
//   receiverName={receiverName}
//   successNote={successNote}
// />
//       </div>

//     </>
//   );
// };

// export default TopUpModalWithInput;





import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios";
import MessageModal from "./MessageModal";
import SuccessModal from "./SuccessModal";
import { useAuth } from "../../context/AuthContext";
import {
  X,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Wallet,
  User,
  LockKeyhole,
  RefreshCw,
  Gem
} from "lucide-react";

const formatUSD = (amount) =>
  `$${Number(amount || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;

const TopUpModalWithInput = ({ onClose, onSuccess, mode = "modal" }) => {
  const { user: loggedInUser, token, login } = useAuth();
  const navigate = useNavigate();
  const isPage = mode === "page";
  const handleClose = () => {
    if (onClose) return onClose();
    navigate("/dashboard", { replace: true });
  };
  const isPromoUser = String(loggedInUser?.role || "").toLowerCase() === "promo";

 const [memberId, setMemberId] = useState("");

  const [fundWallet, setFundWallet] = useState(0);
  const [walletLoading, setWalletLoading] = useState(true);

  const [receiverName, setReceiverName] = useState("");
  const [isCheckingName, setIsCheckingName] = useState(false);

  const [transactionPassword, setTransactionPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);

  const [messageModal, setMessageModal] = useState({
    open: false,
    title: "",
    message: "",
    type: "info"
  });

  const [activationSucceeded, setActivationSucceeded] = useState(false);
  const [successNote, setSuccessNote] = useState("");
  const [successModalOpen, setSuccessModalOpen] = useState(false);
  const [successModalData, setSuccessModalData] = useState({
    userId: "",
    userName: "",
    amount: 31,
  });

  const checkRequestId = useRef(0);

  // Nexa Global currently offers only one package in this flow.
  const amount = 31;
  const isValidAmount = Number.isFinite(amount) && amount === 31;
  const hasSufficientBalance = fundWallet >= amount;

  const showMessage = (title, message, type = "info") => {
    setMessageModal({
      open: true,
      title,
      message,
      type
    });
  };

  // FETCH WALLET BALANCE
  const fetchBalance = async () => {
    if (isPromoUser) {
      setWalletLoading(false);
      return;
    }

    if (!loggedInUser?.userId || !token) {
      setWalletLoading(false);
      return;
    }

    try {
      setWalletLoading(true);

      const response = await api.get(
        `/user/${loggedInUser.userId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const userData = response.data?.user;

      if (userData) {
        setFundWallet(Number(userData.walletBalance) || 0);
      }
    } catch (error) {
      console.error("Wallet balance error:", error);

      showMessage(
        "Wallet Error",
        "Unable to load your wallet balance. Please try again.",
        "error"
      );
    } finally {
      setWalletLoading(false);
    }
  };

  useEffect(() => {
    fetchBalance();
  }, [loggedInUser?.userId, loggedInUser?.role, token]);

  // DEBOUNCED MEMBER ID VERIFICATION
  useEffect(() => {
    const currentRequest = ++checkRequestId.current;
    const cleanMemberId = memberId.trim().toUpperCase();

    if (cleanMemberId.length < 5) {
      setReceiverName("");
      setIsCheckingName(false);
      return;
    }

    setReceiverName("");
    setIsCheckingName(true);

    const timeoutId = setTimeout(async () => {
      try {
        const response = await api.get(
          `/user/check-sponsor/${encodeURIComponent(cleanMemberId)}`
        );

        if (currentRequest !== checkRequestId.current) return;

        if (response.data?.name) {
          setReceiverName(response.data.name);
        } else {
          setReceiverName("Invalid User ID");
        }
      } catch (error) {
        if (currentRequest !== checkRequestId.current) return;

        setReceiverName("Invalid User ID");
      } finally {
        if (currentRequest === checkRequestId.current) {
          setIsCheckingName(false);
        }
      }
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [memberId]);

  // RESET FORM
  const handleReset = () => {
    setMemberId(loggedInUser?.userId || "");
    setTransactionPassword("");
    setShowPassword(false);
  };

  // CLOSE MESSAGE MODAL
  const handleMessageClose = () => {
    setMessageModal((previous) => ({
      ...previous,
      open: false
    }));

    if (activationSucceeded) {
      setActivationSucceeded(false);

      if (onSuccess) {
        onSuccess();
      } else {
        onClose?.();
      }
    }
  };

  const handleSuccessModalClose = () => {
    setSuccessModalOpen(false);
    setActivationSucceeded(false);

    if (onSuccess) {
      onSuccess();
    } else {
      onClose?.();
    }
  };

  // NORMAL PACKAGE ACTIVATION
  const handleBuyPackage = async (event) => {
    event.preventDefault();

    if (!loggedInUser?.userId || !token) {
      showMessage(
        "Authentication Required",
        "Please log in again to continue.",
        "error"
      );
      return;
    }

    if (!isValidAmount) {
      showMessage(
        "Invalid Package",
        "Please select a valid package amount.",
        "error"
      );
      return;
    }

    // PROMO PACKAGE: create dummy record only; do not use normal activation route.
    if (isPromoUser) {
      try {
        setLoading(true);

        const response = await api.post(
          "/promo/activate",
          {
            packageType: "Normal",
            packageAmount: amount
          },
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        if (!response.data?.success || !response.data?.data) {
          throw new Error(
            response.data?.message || "Promo package creation failed."
          );
        }

        const promoData = response.data.data;
        const generatedUserId = promoData.userId || "";
        const generatedName = promoData.name || "";
        const generatedAmount = Number(
          promoData.packageAmount ?? promoData.amount ?? amount
        );
        setReceiverName(generatedName);
        setSuccessNote("");
        setSuccessModalData({
          userId: generatedUserId,
          userName: generatedName,
          amount: Number.isFinite(generatedAmount) ? generatedAmount : amount,
        });
        setActivationSucceeded(true);
        setSuccessModalOpen(true);
      } catch (error) {
        console.error("Promo activation error:", error);

        showMessage(
          "Promo Creation Failed",
          error.response?.data?.message ||
            error.message ||
            "Unable to create promo package. Please try again.",
          "error"
        );
      } finally {
        setLoading(false);
      }

      return;
    }

    if (!memberId.trim()) {
      showMessage(
        "Member ID Required",
        "Please enter the receiver Member ID.",
        "error"
      );
      return;
    }

    if (isCheckingName) {
      showMessage(
        "Please Wait",
        "Member ID verification is still in progress.",
        "info"
      );
      return;
    }

    if (receiverName === "Invalid User ID" || !receiverName) {
      showMessage(
        "Invalid Member",
        "Please enter a valid Member ID.",
        "error"
      );
      return;
    }

    if (!transactionPassword.trim()) {
      showMessage(
        "Password Required",
        "Please enter your transaction password.",
        "error"
      );
      return;
    }

    if (!hasSufficientBalance) {
      showMessage(
        "Insufficient Balance",
        "Your fund wallet balance is insufficient for this package.",
        "error"
      );
      return;
    }

    try {
      setLoading(true);

      const response = await api.post(
        "/package/activate",
        {
          userId: loggedInUser.userId,
          memberId: memberId.trim().toUpperCase(),
          packageAmount: amount,
          txnPassword: transactionPassword
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Package activation failed."
        );
      }

      // REFRESH WALLET AFTER SUCCESS
      try {
        const refreshedResponse = await api.get(
          `/user/${loggedInUser.userId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        if (refreshedResponse.data?.user) {
          const refreshedUser = refreshedResponse.data.user;

          setFundWallet(
            Number(refreshedUser.walletBalance) || 0
          );

          if (login) {
            login(refreshedUser, token);
          }
        }
      } catch (refreshError) {
        console.error("Wallet refresh error:", refreshError);
      }

      setTransactionPassword("");
      setSuccessNote("");
      setSuccessModalData({
        userId: memberId.trim().toUpperCase(),
        userName: receiverName,
        amount: Number(
          response.data?.packageAmount ??
          response.data?.amount ??
          response.data?.data?.packageAmount ??
          amount
        ) || amount,
      });
      setActivationSucceeded(true);
      setSuccessModalOpen(true);

    } catch (error) {
      console.error("Package activation error:", error);

      showMessage(
        "Activation Failed",
        error.response?.data?.message ||
          error.message ||
          "Unable to activate package. Please try again.",
        "error"
      );

    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div
        className={isPage
          ? "mx-auto w-full max-w-4xl min-h-[calc(100vh-5rem)] rounded-[26px] border border-violet-400/20 bg-[#111321] shadow-[0_24px_80px_rgba(0,0,0,.38)]"
          : "fixed inset-0 z-[9990] flex items-center justify-center bg-[#050611]/85 p-2.5 backdrop-blur-md sm:p-5"}
        onMouseDown={!isPage ? (event) => {
          if (event.target === event.currentTarget && !loading) handleClose();
        } : undefined}
      >
        {/* MAIN CONTENT / MODAL */}
        <div className={isPage
          ? "relative flex w-full flex-col"
          : "relative flex max-h-[94dvh] w-full max-w-[480px] flex-col overflow-hidden rounded-[26px] border border-violet-400/20 bg-[#111321] shadow-[0_24px_80px_rgba(0,0,0,.58)]"}>

          {/* HEADER */}
          <div className="relative shrink-0 overflow-hidden border-b border-white/[0.07] bg-gradient-to-r from-[#211b42] via-[#171a30] to-[#111321] px-5 py-4">

            <div className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full border border-[#c4b5fd]/10" />

            <div className="relative flex items-center justify-between gap-3">

              <div className="flex items-center gap-3">

                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-violet-300/25 bg-violet-400/10">
                  <Gem size={21} className="text-violet-300" />
                </div>

                <div>
                  <p className="text-[9px] font-extrabold uppercase tracking-[0.25em] text-[#8b5cf6]">
                    Nexa Global
                  </p>

                  <h2 className="mt-1 text-base font-black tracking-wide text-white">
                    Package Activation
                  </h2>
                </div>

              </div>

              <button
                type="button"
                onClick={handleClose}
                disabled={loading}
                aria-label="Close modal"
                className="rounded-lg border border-white/10 p-2 text-gray-400 transition hover:border-violet-300/40 hover:bg-white/5 hover:text-white disabled:opacity-50"
              >
                <X size={19} />
              </button>

            </div>
          </div>

          {/* MODAL CONTENT */}
          <div className={isPage ? "w-full p-4 sm:p-6 lg:p-8" : "min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5"}>

            <form
              onSubmit={handleBuyPackage}
              className="space-y-4"
            >

              {/* MEMBER ID */}
              {!isPromoUser && (
              <div>

                <label className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-[0.16em] text-violet-300">
                  User ID
                </label>

                <div className="relative">

                  <User
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                  />

                  <input
                    type="text"
                    value={memberId}
                    onChange={(event) => {
                      setMemberId(event.target.value.toUpperCase());
                    }}
                    placeholder="Enter Member ID"
                    autoComplete="off"
                    required
                    disabled={loading}
                    className="w-full rounded-lg border border-violet-400/20 bg-[#111720] py-3 pl-10 pr-3 text-sm font-semibold uppercase text-white outline-none transition placeholder:normal-case placeholder:text-gray-600 focus:border-violet-300 focus:ring-1 focus:ring-violet-300/30 disabled:opacity-60"
                  />

                </div>

                {/* MEMBER VALIDATION */}
                <div className="mt-2 min-h-5 px-1">

                  {isCheckingName && (
                    <span className="flex items-center gap-2 text-[11px] text-gray-400">
                      <span className="h-3 w-3 animate-spin rounded-full border-2 border-[#8b5cf6] border-t-transparent" />
                      Verifying Member ID...
                    </span>
                  )}

                  {!isCheckingName && receiverName && receiverName !== "Invalid User ID" && (
                    <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                      <CheckCircle2 size={14} />
                      {receiverName}
                    </span>
                  )}

                  {!isCheckingName && receiverName === "Invalid User ID" && (
                    <span className="flex items-center gap-1.5 text-xs font-bold text-red-400">
                      <AlertCircle size={14} />
                      Invalid Member ID
                    </span>
                  )}

                </div>

              </div>

              )}


              {/* PACKAGE DETAILS — SINGLE $31 STARTER PACKAGE */}
              <div className="relative overflow-hidden rounded-[20px] border border-violet-400/20 bg-gradient-to-br from-[#211d3c] via-[#171a2b] to-[#111321] p-4 sm:p-5 shadow-[0_12px_35px_rgba(0,0,0,.18)]">
                <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full border border-violet-300/10" />
                <div className="relative flex items-center justify-between gap-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-violet-300/20 bg-violet-400/10 text-violet-300">
                      <Gem size={21} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[9px] font-extrabold uppercase tracking-[0.2em] text-violet-300">
                        Your package
                      </p>
                      <h3 className="mt-1 text-base font-black text-white">
                        Starter Package
                      </h3>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        Single package activation
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                      Package price
                    </p>
                    <p className="mt-1 text-2xl font-black tracking-tight text-violet-300">
                      {formatUSD(amount)}
                    </p>
                  </div>
                </div>
                <div className="relative mt-4 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
                  <div className="h-full w-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-400" />
                </div>
              
              </div>

            

              {/* WALLET BALANCE */}
              {!isPromoUser && (
              <div className="rounded-xl border border-white/[0.08] bg-[#111720] p-3.5">

                <div className="flex items-center justify-between">

                  <div className="flex items-center gap-2.5">

                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-400/10 text-emerald-400">
                      <Wallet size={18} />
                    </div>

                    <div>
                      <p className="text-[9px] font-bold uppercase tracking-wider text-gray-500">
                        Fund Wallet
                      </p>

                      <p className="mt-0.5 text-sm font-bold text-white">
                        Available Balance
                      </p>
                    </div>

                  </div>

                  <div className="text-right">

                    {walletLoading ? (
                      <RefreshCw
                        size={17}
                        className="animate-spin text-violet-300"
                      />
                    ) : (
                      <p className="text-lg font-black text-emerald-400">
                        {formatUSD(fundWallet)}
                      </p>
                    )}

                  </div>

                </div>

                {!walletLoading && (
                  <div className="mt-3 flex items-center justify-between border-t border-white/[0.07] pt-2.5">

                 

              

                  </div>
                )}

              </div>

              )}

              {/* USER ID */}
              {/* <div>

                <label className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-[0.16em] text-gray-400">
                  Your User ID
                </label>

                <div className="relative">

                  <User
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                  />

                  <input
                    type="text"
                    value={loggedInUser?.userId || ""}
                    readOnly
                    className="w-full rounded-lg border border-white/10 bg-[#111720] py-3 pl-10 pr-3 text-sm font-semibold text-gray-400 outline-none"
                  />

                </div>

              </div> */}

              {/* TRANSACTION PASSWORD */}
              {!isPromoUser && (
              <div>

                <label className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-[0.16em] text-violet-300">
                  Transaction Password
                </label>

                <div className="relative">

                  <LockKeyhole
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                  />

                  <input
                    type={showPassword ? "text" : "password"}
                    value={transactionPassword}
                    onChange={(event) => {
                      setTransactionPassword(event.target.value);
                    }}
                    placeholder="Enter transaction password"
                    autoComplete="current-password"
                    required
                    disabled={loading}
                    className="w-full rounded-lg border border-white/10 bg-[#111720] py-3 pl-10 pr-12 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-violet-300 focus:ring-1 focus:ring-violet-300/25 disabled:opacity-60"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((previous) => !previous)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 transition hover:text-violet-300"
                  >
                    {showPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>

                </div>

              </div>

               

              )}

              {/* BUTTONS */}
              <div className="flex gap-2 pt-1">

               

                <button
                  type="submit"
                  disabled={
                    loading ||
                    !isValidAmount ||
                    (!isPromoUser && (
                      walletLoading ||
                      !hasSufficientBalance ||
                      isCheckingName ||
                      receiverName === "Invalid User ID" ||
                      !receiverName
                    ))
                  }
                  className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#6d4aff] via-[#a78bfa] to-[#6d4aff] px-3 py-3 text-xs font-black uppercase tracking-wider text-black shadow-[0_8px_24px_rgba(109,74,255,0.28)] transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
                >

                  {loading ? (
                    <>
                      <RefreshCw size={15} className="animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      {isPromoUser ? "Buy Promo Package" : "Buy Package"}
                      <CheckCircle2 size={16} />
                    </>
                  )}

                </button>

              </div>


                {/* PACKAGE BENEFITS */}
              <section className="rounded-[20px] border border-white/[0.08] bg-[#171a29] p-4">
                <h3 className="mb-3 text-sm font-extrabold text-[#f0efff]">
                  Every package includes
                </h3>

                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300">
                      <CheckCircle2 size={18} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-100">10% Direct income</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                        Instantly, on every package your directs buy or upgrade.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-400/10 text-blue-300">
                      <Gem size={18} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-100">Global Team Level rewards</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                        Cash rewards that unlock as your global team grows, paid out daily.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-300">
                      <User size={18} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-100">Daily Team override</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                        A share of your team's daily rewards, up to 20 levels deep.
                      </p>
                    </div>
                  </div>
                </div>

             
              </section>

            

            </form>

          </div>

          {/* FOOTER */}
          <div className="shrink-0 border-t border-white/[0.07] px-4 py-3 text-center">
            <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-gray-600">
              NEXA GLOBAL
            </p>
          </div>

        </div>
      </div>

      {/* MESSAGE MODAL */}
      <div className="relative z-[999999]">
       <MessageModal
          isOpen={messageModal.open}
          onClose={handleMessageClose}
          title={messageModal.title}
          message={messageModal.message}
          type={messageModal.type}
          receiverName={receiverName}
          successNote={successNote}
        />
      </div>

      <SuccessModal
        isOpen={successModalOpen}
        onClose={handleSuccessModalClose}
        type="topup"
        userId={successModalData.userId}
        userName={successModalData.userName}
        amount={successModalData.amount}
      />

    </>
  );
};

export default TopUpModalWithInput;

