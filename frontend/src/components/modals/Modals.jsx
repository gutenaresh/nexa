
// // import React, { useState, useEffect } from "react";
// // import api from "../../api/axios";
// // import DepositModal from "./DepositModal";
// // import WalletTransferModal from "./WalletTransferModal";
// // import WithdrawalModal from "./WithdrawalModal";
// // import TopUpModalWithInput from "./TopUpModalWithInput";
// // import CreditToWalletModal from "./CreditToWalletModal";
// // import InstantWithdrawModal from "./InstantWithdrawModal";
// // import SuccessModal from "./SuccessModal";
// // import SpinButton from "./SpinButton";
// // import TransferCctModal from "./TransferCctModal";
// // import UsdtBep20TransferModal from "./UsdtBep20TransferModal";
// // import ReinvestCompoundModal from "./ReinvestCompoundModal";
// // import { X, DollarSign, Coins, Wallet } from "lucide-react";

// // const Modals = ({ user, modalState, setModalState, setUser }) => {
// //   const [successData, setSuccessData] = useState(null);
// //   const [adminWalletAddress, setAdminWalletAddress] = useState("");

// //   useEffect(() => {
// //     const fetchWalletAddress = async () => {
// //       try {
// //         const res = await api.get("/wallet/admin-address");

// //         if (res.data.address) {
// //           setAdminWalletAddress(res.data.address);
// //           console.log("✅ Admin Wallet Loaded:", res.data.address);
// //         }
// //       } catch (err) {
// //         console.error("❌ Failed to load admin wallet:", err);
// //       }
// //     };

// //     fetchWalletAddress();
// //   }, []);

// //   const closeModal = (modalName) =>
// //     setModalState((prev) => ({
// //       ...prev,
// //       [modalName]: false
// //     }));

// //   const updateUserAndSuccess = (updatedUser, amount, type) => {
// //     localStorage.setItem("user", JSON.stringify(updatedUser));
// //     setUser(updatedUser);

// //     setSuccessData({
// //       userId: updatedUser.userId,
// //       amount,
// //       type
// //     });
// //   };

// //   return (
// //     <>
// //       <div className="flex gap-2 items-center mb-4">
// //         <SpinButton className="text-sm" />
// //       </div>

// //       {/* ========================================================
// //           TRANSFER SELECTION - FULL PAGE
// //       ======================================================== */}

// //       {modalState.showTransferSelection && (
// //         <div className="relative flex min-h-[calc(100vh-5rem)] w-full items-center justify-center bg-slate-900 p-4 animate-in fade-in duration-200">

// //           <div className="relative w-full max-w-sm rounded-3xl bg-white p-5 shadow-2xl md:p-6 animate-in zoom-in-95 duration-300">

// //             <button
// //               type="button"
// //               onClick={() => closeModal("showTransferSelection")}
// //               className="absolute right-4 top-4 rounded-full bg-slate-100 p-1.5 text-slate-400 transition-all hover:bg-red-50 hover:text-red-500"
// //             >
// //               <X size={18} />
// //             </button>

// //             <h2 className="mb-1 text-center text-lg font-black uppercase tracking-widest text-slate-800 md:text-xl">
// //               Select Asset
// //             </h2>

// //             <p className="mb-5 text-center text-[10px] font-bold uppercase tracking-wider text-slate-500 md:text-xs">
// //               What do you want to transfer?
// //             </p>

// //             <div className="flex flex-col gap-3">

// //               {/* 1. USDT BEP20 TRANSFER */}

// //               <button
// //                 type="button"
// //                 onClick={() => {
// //                   closeModal("showTransferSelection");

// //                   setModalState((prev) => ({
// //                     ...prev,
// //                     showUsdtBep20Transfer: true
// //                   }));
// //                 }}
// //                 className="group flex w-full items-center justify-between rounded-2xl border border-amber-200 bg-amber-50 p-4 shadow-sm transition-all hover:border-amber-500 hover:bg-amber-500 active:scale-95"
// //               >
// //                 <div className="flex items-center gap-3">

// //                   <div className="rounded-xl bg-amber-100 p-2.5 text-amber-600 transition-colors group-hover:bg-white/20 group-hover:text-white">
// //                     <DollarSign size={20} strokeWidth={2.5} />
// //                   </div>

// //                   <div className="text-left">

// //                     <div className="text-sm font-black uppercase tracking-wide text-amber-800 transition-colors group-hover:text-white">
// //                       USDT BEP20 Transfer
// //                     </div>

// //                     <div className="text-[10px] font-bold uppercase tracking-widest text-amber-600/80 transition-colors group-hover:text-amber-100">
// //                       Transfer Deposit Balance
// //                     </div>

// //                   </div>
// //                 </div>
// //               </button>

// //               {/* 2. WALLET TRANSFER */}

// //               <button
// //                 type="button"
// //                 onClick={() => {
// //                   closeModal("showTransferSelection");

// //                   setModalState((prev) => ({
// //                     ...prev,
// //                     showWalletTransfer: true
// //                   }));
// //                 }}
// //                 className="group flex w-full items-center justify-between rounded-2xl border border-green-200 bg-green-50 p-4 shadow-sm transition-all hover:border-green-600 hover:bg-green-600 active:scale-95"
// //               >
// //                 <div className="flex items-center gap-3">

// //                   <div className="rounded-xl bg-green-100 p-2.5 text-green-600 transition-colors group-hover:bg-white/20 group-hover:text-white">
// //                     <Wallet size={20} strokeWidth={2.5} />
// //                   </div>

// //                   <div className="text-left">

// //                     <div className="text-sm font-black uppercase tracking-wide text-green-800 transition-colors group-hover:text-white">
// //                       Wallet Transfer
// //                     </div>

// //                     <div className="text-[10px] font-bold uppercase tracking-widest text-green-600/80 transition-colors group-hover:text-green-100">
// //                       Transfer Top-up Balance
// //                     </div>

// //                   </div>
// //                 </div>
// //               </button>

// //               {/* 3. CCT TRANSFER */}

// //               <button
// //                 type="button"
// //                 onClick={() => {
// //                   closeModal("showTransferSelection");

// //                   setModalState((prev) => ({
// //                     ...prev,
// //                     showCctTransfer: true
// //                   }));
// //                 }}
// //                 className="group flex w-full items-center justify-between rounded-2xl border border-blue-200 bg-blue-50 p-4 shadow-sm transition-all hover:border-blue-600 hover:bg-blue-600 active:scale-95"
// //               >
// //                 <div className="flex items-center gap-3">

// //                   <div className="rounded-xl bg-blue-100 p-2.5 text-blue-600 transition-colors group-hover:bg-white/20 group-hover:text-white">
// //                     <Coins size={20} strokeWidth={2.5} />
// //                   </div>

// //                   <div className="text-left">

// //                     <div className="text-sm font-black uppercase tracking-wide text-blue-800 transition-colors group-hover:text-white">
// //                       CCT Transfer
// //                     </div>

// //                     <div className="text-[10px] font-bold uppercase tracking-widest text-blue-600/80 transition-colors group-hover:text-blue-100">
// //                       Send CCT to Downline
// //                     </div>

// //                   </div>
// //                 </div>
// //               </button>

// //             </div>
// //           </div>
// //         </div>
// //       )}

// //       {/* ========================================================
// //           DEPOSIT
// //       ======================================================== */}

// //       {modalState.showDeposit && (
// //         <DepositModal
// //           mode="page"
// //           isOpen={modalState.showDeposit}
// //           onClose={() => closeModal("showDeposit")}
// //           userId={user.userId}
// //           walletAddress={adminWalletAddress || ""}
// //           onDepositSuccess={(amount) => {
// //             closeModal("showDeposit");

// //             setSuccessData({
// //               userId: user.userId,
// //               amount,
// //               type: "deposit"
// //             });
// //           }}
// //         />
// //       )}

// //       {/* ========================================================
// //           WALLET TRANSFER
// //       ======================================================== */}

// //       {modalState.showWalletTransfer && (
// //         <WalletTransferModal
// //           mode="page"
// //           onClose={() => closeModal("showWalletTransfer")}
// //           onSuccess={(userId, amount) =>
// //             setSuccessData({
// //               userId,
// //               amount,
// //               type: "transfer"
// //             })
// //           }
// //         />
// //       )}

// //       {/* ========================================================
// //           USDT BEP20 TRANSFER
// //       ======================================================== */}

// //       {modalState.showUsdtBep20Transfer && (
// //         <UsdtBep20TransferModal
// //           mode="page"
// //           onClose={() => closeModal("showUsdtBep20Transfer")}
// //           onSuccess={(userId, amount) =>
// //             setSuccessData({
// //               userId,
// //               amount,
// //               type: "transfer"
// //             })
// //           }
// //         />
// //       )}

// //       {/* ========================================================
// //           CCT TRANSFER
// //       ======================================================== */}

// //       {modalState.showCctTransfer && (
// //         <TransferCctModal
// //           mode="page"
// //           onClose={() => closeModal("showCctTransfer")}
// //           cctBalance={user?.cctBalance || 0}
// //           onSuccess={(userId, amount) =>
// //             setSuccessData({
// //               userId,
// //               amount,
// //               type: "transfer"
// //             })
// //           }
// //         />
// //       )}

// //       {/* ========================================================
// //           WITHDRAWAL
// //       ======================================================== */}

// //       {modalState.showWithdrawalModal && (
// //   <WithdrawalModal
// //     mode="page"
// //     userId={user.userId}
// //     onClose={() => closeModal("showWithdrawalModal")}
// //     onSuccess={(updatedUser, amount) =>
// //       updateUserAndSuccess(updatedUser, amount, "withdrawal")
// //     }
// //   />
// // )}
// //       {/* ========================================================
// //           INSTANT WITHDRAWAL
// //       ======================================================== */}

// //       {modalState.showInstantWithdraw && (
// //         <InstantWithdrawModal
// //           mode="page"
// //           userId={user.userId}
// //           onClose={() => closeModal("showInstantWithdraw")}
// //           onSuccess={(updatedUser, amount) =>
// //             updateUserAndSuccess(
// //               updatedUser,
// //               amount,
// //               "instant-withdraw"
// //             )
// //           }
// //         />
// //       )}

// //       {/* ========================================================
// //           TOP-UP
// //       ======================================================== */}

// //       {modalState.showTopUpForm && (
// //         <TopUpModalWithInput
// //           mode="page"
// //           onClose={() => closeModal("showTopUpForm")}
// //           onSuccess={(updatedUser, amount) =>
// //             updateUserAndSuccess(
// //               updatedUser,
// //               amount,
// //               "topup"
// //             )
// //           }
// //         />
// //       )}

// //       {/* ========================================================
// //           CREDIT TO WALLET
// //       ======================================================== */}

// //       {modalState.showCreditToWallet && (
// //         <CreditToWalletModal
// //           mode="page"
// //           userId={user.userId}
// //           onClose={() => closeModal("showCreditToWallet")}
// //           onSuccess={(updatedUser, amount) =>
// //             updateUserAndSuccess(
// //               updatedUser,
// //               amount,
// //               "credit"
// //             )
// //           }
// //         />
// //       )}

// //       {/* ========================================================
// //           REINVEST COMPOUND
// //       ======================================================== */}

// //       {modalState.showReinvestCompound && (
// //         <ReinvestCompoundModal
// //           mode="page"
// //           onClose={() => closeModal("showReinvestCompound")}
// //           user={user}
// //           onSuccess={(updatedUser, amount) =>
// //             updateUserAndSuccess(
// //               updatedUser,
// //               amount,
// //               "reinvest"
// //             )
// //           }
// //         />
// //       )}

// //       {/* ========================================================
// //           SUCCESS MODAL
// //       ======================================================== */}

// //       {successData && (
// //         <SuccessModal
// //           isOpen={!!successData}
// //           onClose={() => setSuccessData(null)}
// //           type={successData.type}
// //           userId={successData.userId}
// //           amount={successData.amount}
// //         />
// //       )}

// //     </>
// //   );
// // };

// // export default Modals;


// import React, { useState, useEffect } from "react";
// import api from "../../api/axios";
// import DepositModal from "./DepositModal";
// import WalletTransferModal from "./WalletTransferModal";
// import WithdrawalModal from "./WithdrawalModal";
// import TopUpModalWithInput from "./TopUpModalWithInput";
// import CreditToWalletModal from "./CreditToWalletModal";
// import InstantWithdrawModal from "./InstantWithdrawModal";
// import SuccessModal from "./SuccessModal";
// import SpinButton from "./SpinButton";
// import TransferCctModal from "./TransferCctModal";
// import UsdtBep20TransferModal from "./UsdtBep20TransferModal";
// import ReinvestCompoundModal from "./ReinvestCompoundModal";
// import { X, DollarSign, Coins, Wallet, ShieldCheck } from "lucide-react";

// const Modals = ({ user, modalState, setModalState, setUser }) => {
//   const [successData, setSuccessData] = useState(null);
//   const [adminWalletAddress, setAdminWalletAddress] = useState("");

//   useEffect(() => {
//     const fetchWalletAddress = async () => {
//       try {
//         const res = await api.get("/wallet/admin-address");

//         if (res.data.address) {
//           setAdminWalletAddress(res.data.address);
//           console.log("✅ Admin Wallet Loaded:", res.data.address);
//         }
//       } catch (err) {
//         console.error("❌ Failed to load admin wallet:", err);
//       }
//     };

//     fetchWalletAddress();
//   }, []);

//   const closeModal = (modalName) =>
//     setModalState((prev) => ({
//       ...prev,
//       [modalName]: false
//     }));

//   const updateUserAndSuccess = (updatedUser, amount, type) => {
//     localStorage.setItem("user", JSON.stringify(updatedUser));
//     setUser(updatedUser);

//     setSuccessData({
//       userId: updatedUser.userId,
//       amount,
//       type
//     });
//   };

//   return (
//     <>
//       <div className="flex gap-2 items-center mb-4">
//         <SpinButton className="text-sm" />
//       </div>

//       {/* ========================================================
//           TRANSFER SELECTION - FULL PAGE
//       ======================================================== */}
//       {modalState.showTransferSelection && (
//         <div className="relative flex min-h-[calc(100vh-5rem)] w-full items-center justify-center overflow-hidden bg-[#0d0e19] p-3 text-white sm:p-5 animate-in fade-in duration-200">
//           {/* Nexa Global ambient accents */}
//           <div className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-violet-600/[0.13] blur-3xl" />
//           <div className="pointer-events-none absolute -bottom-28 -left-24 h-72 w-72 rounded-full bg-cyan-500/[0.08] blur-3xl" />

//           <div className="relative w-full max-w-lg overflow-hidden rounded-[28px] border border-violet-400/20 bg-gradient-to-b from-[#1b1d35] via-[#15172a] to-[#101222] p-5 shadow-[0_25px_90px_rgba(0,0,0,0.55)] sm:rounded-[32px] sm:p-7 animate-in zoom-in-95 duration-300">
//             <div className="mb-6 flex items-start justify-between gap-4">
//               <div>
//                 <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-violet-300/20 bg-violet-400/[0.08] px-3 py-1.5">
//                   <span className="h-1.5 w-1.5 rounded-full bg-violet-300 shadow-[0_0_10px_rgba(167,139,250,0.8)]" />
//                   <span className="text-[9px] font-extrabold uppercase tracking-[0.2em] text-violet-200">
//                     Nexa Global Wallet
//                   </span>
//                 </div>
//                 <h2 className="text-xl font-black uppercase tracking-wide text-white sm:text-2xl">
//                   Select Asset
//                 </h2>
//                 <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-slate-400 sm:text-sm">
//                   Choose the balance you want to transfer.
//                 </p>
//               </div>

//               <button
//                 type="button"
//                 onClick={() => closeModal("showTransferSelection")}
//                 aria-label="Close asset selection"
//                 className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-400 transition hover:border-rose-400/30 hover:bg-rose-400/10 hover:text-rose-200"
//               >
//                 <X size={18} />
//               </button>
//             </div>

//             <div className="flex flex-col gap-3">
//               {/* USDT BEP20 TRANSFER */}
//               <button
//                 type="button"
//                 onClick={() => {
//                   closeModal("showTransferSelection");
//                   setModalState((prev) => ({
//                     ...prev,
//                     showUsdtBep20Transfer: true
//                   }));
//                 }}
//                 className="group flex w-full items-center justify-between gap-3 rounded-2xl border border-violet-400/20 bg-violet-500/[0.07] p-4 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.035)] transition duration-200 hover:-translate-y-0.5 hover:border-violet-300/45 hover:bg-violet-500/[0.13] hover:shadow-[0_12px_30px_rgba(124,58,237,0.12)] active:scale-[0.99]"
//               >
//                 <div className="flex min-w-0 items-center gap-3">
//                   <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-violet-300/20 bg-violet-400/10 text-violet-200 transition group-hover:bg-violet-400/20">
//                     <DollarSign size={21} strokeWidth={2.4} />
//                   </div>
//                   <div className="min-w-0">
//                     <div className="text-sm font-extrabold uppercase tracking-wide text-white">
//                       USDT BEP20 Transfer
//                     </div>
//                     <div className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-violet-200/70">
//                       Transfer Deposit Balance
//                     </div>
//                   </div>
//                 </div>
//                 <span className="shrink-0 rounded-full border border-violet-300/20 bg-violet-300/[0.08] px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-violet-200">
//                   USDT
//                 </span>
//               </button>

//               {/* WALLET TRANSFER */}
//               <button
//                 type="button"
//                 onClick={() => {
//                   closeModal("showTransferSelection");
//                   setModalState((prev) => ({
//                     ...prev,
//                     showWalletTransfer: true
//                   }));
//                 }}
//                 className="group flex w-full items-center justify-between gap-3 rounded-2xl border border-cyan-400/20 bg-cyan-500/[0.055] p-4 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.035)] transition duration-200 hover:-translate-y-0.5 hover:border-cyan-300/40 hover:bg-cyan-500/[0.11] hover:shadow-[0_12px_30px_rgba(6,182,212,0.10)] active:scale-[0.99]"
//               >
//                 <div className="flex min-w-0 items-center gap-3">
//                   <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-cyan-300/20 bg-cyan-400/10 text-cyan-200 transition group-hover:bg-cyan-400/20">
//                     <Wallet size={21} strokeWidth={2.4} />
//                   </div>
//                   <div className="min-w-0">
//                     <div className="text-sm font-extrabold uppercase tracking-wide text-white">
//                       Wallet Transfer
//                     </div>
//                     <div className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-cyan-200/70">
//                       Transfer Top-up Balance
//                     </div>
//                   </div>
//                 </div>
//                 <span className="shrink-0 rounded-full border border-cyan-300/20 bg-cyan-300/[0.08] px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-cyan-200">
//                   WALLET
//                 </span>
//               </button>

//               {/* CCT TRANSFER */}
//               <button
//                 type="button"
//                 onClick={() => {
//                   closeModal("showTransferSelection");
//                   setModalState((prev) => ({
//                     ...prev,
//                     showCctTransfer: true
//                   }));
//                 }}
//                 className="group flex w-full items-center justify-between gap-3 rounded-2xl border border-indigo-400/20 bg-indigo-500/[0.06] p-4 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.035)] transition duration-200 hover:-translate-y-0.5 hover:border-indigo-300/40 hover:bg-indigo-500/[0.12] hover:shadow-[0_12px_30px_rgba(99,102,241,0.10)] active:scale-[0.99]"
//               >
//                 <div className="flex min-w-0 items-center gap-3">
//                   <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-indigo-300/20 bg-indigo-400/10 text-indigo-200 transition group-hover:bg-indigo-400/20">
//                     <Coins size={21} strokeWidth={2.4} />
//                   </div>
//                   <div className="min-w-0">
//                     <div className="text-sm font-extrabold uppercase tracking-wide text-white">
//                       CCT Transfer
//                     </div>
//                     <div className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-indigo-200/70">
//                       Send CCT to Downline
//                     </div>
//                   </div>
//                 </div>
//                 <span className="shrink-0 rounded-full border border-indigo-300/20 bg-indigo-300/[0.08] px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-indigo-200">
//                   CCT
//                 </span>
//               </button>
//             </div>

//             <div className="mt-5 flex items-start gap-2 rounded-xl border border-white/[0.07] bg-black/15 px-3 py-3">
//               <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-violet-400/10 text-violet-200">
//                 <ShieldCheck size={12} />
//               </span>
//               <p className="text-[10px] leading-relaxed text-slate-400">
//                 Select the correct asset type before continuing. Transfer availability and limits depend on your wallet balance.
//               </p>
//             </div>
//           </div>
//         </div>
//       )}

//       {/* ========================================================
//           DEPOSIT
//       ======================================================== */}

//       {modalState.showDeposit && (
//         <DepositModal
//           mode="page"
//           isOpen={modalState.showDeposit}
//           onClose={() => closeModal("showDeposit")}
//           userId={user.userId}
//           walletAddress={adminWalletAddress || ""}
//           onDepositSuccess={(amount) => {
//             closeModal("showDeposit");

//             setSuccessData({
//               userId: user.userId,
//               amount,
//               type: "deposit"
//             });
//           }}
//         />
//       )}

//       {/* ========================================================
//           WALLET TRANSFER
//       ======================================================== */}

//       {modalState.showWalletTransfer && (
//         <WalletTransferModal
//           mode="page"
//           onClose={() => closeModal("showWalletTransfer")}
//           onSuccess={(userId, amount) =>
//             setSuccessData({
//               userId,
//               amount,
//               type: "transfer"
//             })
//           }
//         />
//       )}

//       {/* ========================================================
//           USDT BEP20 TRANSFER
//       ======================================================== */}

//       {modalState.showUsdtBep20Transfer && (
//         <UsdtBep20TransferModal
//           mode="page"
//           onClose={() => closeModal("showUsdtBep20Transfer")}
//           onSuccess={(userId, amount) =>
//             setSuccessData({
//               userId,
//               amount,
//               type: "transfer"
//             })
//           }
//         />
//       )}

//       {/* ========================================================
//           CCT TRANSFER
//       ======================================================== */}

//       {modalState.showCctTransfer && (
//         <TransferCctModal
//           mode="page"
//           onClose={() => closeModal("showCctTransfer")}
//           cctBalance={user?.cctBalance || 0}
//           onSuccess={(userId, amount) =>
//             setSuccessData({
//               userId,
//               amount,
//               type: "transfer"
//             })
//           }
//         />
//       )}

//       {/* ========================================================
//           WITHDRAWAL
//       ======================================================== */}

//       {modalState.showWithdrawalModal && (
//         <WithdrawalModal
//           mode="page"
//           userId={user.userId}
//           onClose={() => closeModal("showWithdrawalModal")}
//           onSuccess={(updatedUser, amount) =>
//             updateUserAndSuccess(updatedUser, amount, "withdrawal")
//           }
//         />
//       )}
//       {/* ========================================================
//           INSTANT WITHDRAWAL
//       ======================================================== */}

//       {modalState.showInstantWithdraw && (
//         <InstantWithdrawModal
//           mode="page"
//           userId={user.userId}
//           onClose={() => closeModal("showInstantWithdraw")}
//           onSuccess={(updatedUser, amount) =>
//             updateUserAndSuccess(
//               updatedUser,
//               amount,
//               "instant-withdraw"
//             )
//           }
//         />
//       )}

//       {/* ========================================================
//           TOP-UP
//       ======================================================== */}

//       {modalState.showTopUpForm && (
//         <TopUpModalWithInput
//           mode="page"
//           onClose={() => closeModal("showTopUpForm")}
//           onSuccess={(updatedUser, amount) =>
//             updateUserAndSuccess(
//               updatedUser,
//               amount,
//               "topup"
//             )
//           }
//         />
//       )}

//       {/* ========================================================
//           CREDIT TO WALLET
//       ======================================================== */}

//       {modalState.showCreditToWallet && (
//         <CreditToWalletModal
//           mode="page"
//           userId={user.userId}
//           onClose={() => closeModal("showCreditToWallet")}
//           onSuccess={(updatedUser, amount) =>
//             updateUserAndSuccess(
//               updatedUser,
//               amount,
//               "credit"
//             )
//           }
//         />
//       )}

//       {/* ========================================================
//           REINVEST COMPOUND
//       ======================================================== */}

//       {modalState.showReinvestCompound && (
//         <ReinvestCompoundModal
//           mode="page"
//           onClose={() => closeModal("showReinvestCompound")}
//           user={user}
//           onSuccess={(updatedUser, amount) =>
//             updateUserAndSuccess(
//               updatedUser,
//               amount,
//               "reinvest"
//             )
//           }
//         />
//       )}

//       {/* ========================================================
//           SUCCESS MODAL
//       ======================================================== */}

//       {successData && (
//         <SuccessModal
//           isOpen={!!successData}
//           onClose={() => setSuccessData(null)}
//           type={successData.type}
//           userId={successData.userId}
//           amount={successData.amount}
//         />
//       )}

//     </>
//   );
// };

// export default Modals;



import React, { useState, useEffect } from "react";
import api from "../../api/axios";
import DepositModal from "./DepositModal";
import WalletTransferModal from "./WalletTransferModal";
import WithdrawalModal from "./WithdrawalModal";
import TopUpModalWithInput from "./TopUpModalWithInput";
import CreditToWalletModal from "./CreditToWalletModal";
import InstantWithdrawModal from "./InstantWithdrawModal";
import SuccessModal from "./SuccessModal";
import SpinButton from "./SpinButton";
import TransferCctModal from "./TransferCctModal";
import UsdtBep20TransferModal from "./UsdtBep20TransferModal";
import ReinvestCompoundModal from "./ReinvestCompoundModal";
import { X, DollarSign, Coins, Wallet, ShieldCheck } from "lucide-react";

const Modals = ({ user, modalState, setModalState, setUser }) => {
  const [successData, setSuccessData] = useState(null);
  const [adminWalletAddress, setAdminWalletAddress] = useState("");

  useEffect(() => {
    const fetchWalletAddress = async () => {
      try {
        const res = await api.get("/wallet/admin-address");

        if (res.data.address) {
          setAdminWalletAddress(res.data.address);
          console.log("✅ Admin Wallet Loaded:", res.data.address);
        }
      } catch (err) {
        console.error("❌ Failed to load admin wallet:", err);
      }
    };

    fetchWalletAddress();
  }, []);

  const closeModal = (modalName) =>
    setModalState((prev) => ({
      ...prev,
      [modalName]: false
    }));

  const updateUserAndSuccess = (updatedUser, amount, type) => {
    localStorage.setItem("user", JSON.stringify(updatedUser));
    setUser(updatedUser);

    setSuccessData({
      userId: updatedUser.userId,
      amount,
      type
    });
  };

  return (
    <>
      <div className="flex gap-2 items-center mb-4">
        <SpinButton className="text-sm" />
      </div>

      {/* ========================================================
          TRANSFER SELECTION - FULL PAGE
      ======================================================== */}
      {modalState.showTransferSelection && (
        <div className="relative flex min-h-[calc(100vh-5rem)] w-full items-center justify-center overflow-hidden bg-[#0d0e19] p-3 text-white sm:p-5 animate-in fade-in duration-200">
          {/* Nexa Global ambient accents */}
          <div className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-violet-600/[0.13] blur-3xl" />
          <div className="pointer-events-none absolute -bottom-28 -left-24 h-72 w-72 rounded-full bg-cyan-500/[0.08] blur-3xl" />

          <div className="relative w-full max-w-lg overflow-hidden rounded-[28px] border border-violet-400/20 bg-gradient-to-b from-[#1b1d35] via-[#15172a] to-[#101222] p-5 shadow-[0_25px_90px_rgba(0,0,0,0.55)] sm:rounded-[32px] sm:p-7 animate-in zoom-in-95 duration-300">
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-violet-300/20 bg-violet-400/[0.08] px-3 py-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-violet-300 shadow-[0_0_10px_rgba(167,139,250,0.8)]" />
                  <span className="text-[9px] font-extrabold uppercase tracking-[0.2em] text-violet-200">
                    Nexa Global Wallet
                  </span>
                </div>
                <h2 className="text-xl font-black uppercase tracking-wide text-white sm:text-2xl">
                  Select Asset
                </h2>
                <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-slate-400 sm:text-sm">
                  Choose the balance you want to transfer.
                </p>
              </div>

              <button
                type="button"
                onClick={() => closeModal("showTransferSelection")}
                aria-label="Close asset selection"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-400 transition hover:border-rose-400/30 hover:bg-rose-400/10 hover:text-rose-200"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex flex-col gap-3">
              {/* USDT BEP20 TRANSFER */}
              <button
                type="button"
                onClick={() => {
                  closeModal("showTransferSelection");
                  setModalState((prev) => ({
                    ...prev,
                    showUsdtBep20Transfer: true
                  }));
                }}
                className="group flex w-full items-center justify-between gap-3 rounded-2xl border border-violet-400/20 bg-violet-500/[0.07] p-4 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.035)] transition duration-200 hover:-translate-y-0.5 hover:border-violet-300/45 hover:bg-violet-500/[0.13] hover:shadow-[0_12px_30px_rgba(124,58,237,0.12)] active:scale-[0.99]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-violet-300/20 bg-violet-400/10 text-violet-200 transition group-hover:bg-violet-400/20">
                    <DollarSign size={21} strokeWidth={2.4} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold uppercase tracking-wide text-white">
                      USDT BEP20 Transfer
                    </div>
                    <div className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-violet-200/70">
                      Transfer Deposit Balance
                    </div>
                  </div>
                </div>
                <span className="shrink-0 rounded-full border border-violet-300/20 bg-violet-300/[0.08] px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-violet-200">
                  USDT
                </span>
              </button>

              {/* WALLET TRANSFER */}
              <button
                type="button"
                onClick={() => {
                  closeModal("showTransferSelection");
                  setModalState((prev) => ({
                    ...prev,
                    showWalletTransfer: true
                  }));
                }}
                className="group flex w-full items-center justify-between gap-3 rounded-2xl border border-cyan-400/20 bg-cyan-500/[0.055] p-4 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.035)] transition duration-200 hover:-translate-y-0.5 hover:border-cyan-300/40 hover:bg-cyan-500/[0.11] hover:shadow-[0_12px_30px_rgba(6,182,212,0.10)] active:scale-[0.99]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-cyan-300/20 bg-cyan-400/10 text-cyan-200 transition group-hover:bg-cyan-400/20">
                    <Wallet size={21} strokeWidth={2.4} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold uppercase tracking-wide text-white">
                      Wallet Transfer
                    </div>
                    <div className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-cyan-200/70">
                      Transfer Top-up Balance
                    </div>
                  </div>
                </div>
                <span className="shrink-0 rounded-full border border-cyan-300/20 bg-cyan-300/[0.08] px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-cyan-200">
                  WALLET
                </span>
              </button>

              {/* CREDIT TO WALLET */}
              <button
                type="button"
                onClick={() => {
                  closeModal("showTransferSelection");
                  setModalState((prev) => ({
                    ...prev,
                    showCreditToWallet: true
                  }));
                }}
                className="group flex w-full items-center justify-between gap-3 rounded-2xl border border-emerald-400/20 bg-emerald-500/[0.055] p-4 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.035)] transition duration-200 hover:-translate-y-0.5 hover:border-emerald-300/40 hover:bg-emerald-500/[0.11] hover:shadow-[0_12px_30px_rgba(16,185,129,0.10)] active:scale-[0.99]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-emerald-300/20 bg-emerald-400/10 text-emerald-200 transition group-hover:bg-emerald-400/20">
                    <Wallet size={21} strokeWidth={2.4} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold uppercase tracking-wide text-white">
                      Credit to Wallet
                    </div>
                    <div className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-200/70">
                      Move eligible balance to wallet
                    </div>
                  </div>
                </div>
                <span className="shrink-0 rounded-full border border-emerald-300/20 bg-emerald-300/[0.08] px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-emerald-200">
                  CREDIT
                </span>
              </button>

              {/* CCT TRANSFER */}
              <button
                type="button"
                onClick={() => {
                  closeModal("showTransferSelection");
                  setModalState((prev) => ({
                    ...prev,
                    showCctTransfer: true
                  }));
                }}
                className="group flex w-full items-center justify-between gap-3 rounded-2xl border border-indigo-400/20 bg-indigo-500/[0.06] p-4 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.035)] transition duration-200 hover:-translate-y-0.5 hover:border-indigo-300/40 hover:bg-indigo-500/[0.12] hover:shadow-[0_12px_30px_rgba(99,102,241,0.10)] active:scale-[0.99]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-indigo-300/20 bg-indigo-400/10 text-indigo-200 transition group-hover:bg-indigo-400/20">
                    <Coins size={21} strokeWidth={2.4} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold uppercase tracking-wide text-white">
                      CCT Transfer
                    </div>
                    <div className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-indigo-200/70">
                      Send CCT to Downline
                    </div>
                  </div>
                </div>
                <span className="shrink-0 rounded-full border border-indigo-300/20 bg-indigo-300/[0.08] px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-indigo-200">
                  CCT
                </span>
              </button>
            </div>

            <div className="mt-5 flex items-start gap-2 rounded-xl border border-white/[0.07] bg-black/15 px-3 py-3">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-violet-400/10 text-violet-200">
                <ShieldCheck size={12} />
              </span>
              <p className="text-[10px] leading-relaxed text-slate-400">
                Select the correct asset type before continuing. Transfer availability and limits depend on your wallet balance.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          DEPOSIT
      ======================================================== */}

      {modalState.showDeposit && (
        <DepositModal
          mode="page"
          isOpen={modalState.showDeposit}
          onClose={() => closeModal("showDeposit")}
          userId={user.userId}
          walletAddress={adminWalletAddress || ""}
          onDepositSuccess={(amount) => {
            closeModal("showDeposit");

            setSuccessData({
              userId: user.userId,
              amount,
              type: "deposit"
            });
          }}
        />
      )}

      {/* ========================================================
          WALLET TRANSFER
      ======================================================== */}

      {modalState.showWalletTransfer && (
        <WalletTransferModal
          mode="page"
          onClose={() => closeModal("showWalletTransfer")}
          onSuccess={(userId, amount) =>
            setSuccessData({
              userId,
              amount,
              type: "transfer"
            })
          }
        />
      )}

      {/* ========================================================
          USDT BEP20 TRANSFER
      ======================================================== */}

      {modalState.showUsdtBep20Transfer && (
        <UsdtBep20TransferModal
          mode="page"
          onClose={() => closeModal("showUsdtBep20Transfer")}
          onSuccess={(userId, amount) =>
            setSuccessData({
              userId,
              amount,
              type: "transfer"
            })
          }
        />
      )}

      {/* ========================================================
          CCT TRANSFER
      ======================================================== */}

      {modalState.showCctTransfer && (
        <TransferCctModal
          mode="page"
          onClose={() => closeModal("showCctTransfer")}
          cctBalance={user?.cctBalance || 0}
          onSuccess={(userId, amount) =>
            setSuccessData({
              userId,
              amount,
              type: "transfer"
            })
          }
        />
      )}

      {/* ========================================================
          WITHDRAWAL
      ======================================================== */}

      {modalState.showWithdrawalModal && (
        <WithdrawalModal
          mode="page"
          userId={user.userId}
          onClose={() => closeModal("showWithdrawalModal")}
          onSuccess={(updatedUser, amount) =>
            updateUserAndSuccess(updatedUser, amount, "withdrawal")
          }
        />
      )}
      {/* ========================================================
          INSTANT WITHDRAWAL
      ======================================================== */}

      {modalState.showInstantWithdraw && (
        <InstantWithdrawModal
          mode="page"
          userId={user.userId}
          onClose={() => closeModal("showInstantWithdraw")}
          onSuccess={(updatedUser, amount) =>
            updateUserAndSuccess(
              updatedUser,
              amount,
              "instant-withdraw"
            )
          }
        />
      )}

      {/* ========================================================
          TOP-UP
      ======================================================== */}

      {modalState.showTopUpForm && (
        <TopUpModalWithInput
          mode="page"
          onClose={() => closeModal("showTopUpForm")}
          onSuccess={(updatedUser, amount) =>
            updateUserAndSuccess(
              updatedUser,
              amount,
              "topup"
            )
          }
        />
      )}

      {/* ========================================================
          CREDIT TO WALLET
      ======================================================== */}

      {modalState.showCreditToWallet && (
        <CreditToWalletModal
          mode="page"
          userId={user.userId}
          onClose={() => closeModal("showCreditToWallet")}
          onSuccess={(updatedUser, amount) =>
            updateUserAndSuccess(
              updatedUser,
              amount,
              "credit"
            )
          }
        />
      )}

      {/* ========================================================
          REINVEST COMPOUND
      ======================================================== */}

      {modalState.showReinvestCompound && (
        <ReinvestCompoundModal
          mode="page"
          onClose={() => closeModal("showReinvestCompound")}
          user={user}
          onSuccess={(updatedUser, amount) =>
            updateUserAndSuccess(
              updatedUser,
              amount,
              "reinvest"
            )
          }
        />
      )}

      {/* ========================================================
          SUCCESS MODAL
      ======================================================== */}

      {successData && (
        <SuccessModal
          isOpen={!!successData}
          onClose={() => setSuccessData(null)}
          type={successData.type}
          userId={successData.userId}
          amount={successData.amount}
        />
      )}

    </>
  );
};

export default Modals;