// import React, { useState, useEffect } from "react";
// import api from "../../api/axios";
// import TopNav from "../navbar/TopNav";
// import Sidebar from "../sidebar/Sidebar";
// import { useAuth } from "../../context/AuthContext";

// import DepositModal from "../modals/DepositModal";
// import TopUpModal from "../modals/TopUpModalWithInput";
// import WalletTransferModal from "../modals/WalletTransferModal";
// import WithdrawalModal from "../modals/WithdrawalModal";
// import CreditToWalletModal from "../modals/CreditToWalletModal";
// import TransferCctModal from "../modals/TransferCctModal";
// import UsdtBep20TransferModal from "../modals/UsdtBep20TransferModal";
// import { X, DollarSign, Coins, Wallet } from "lucide-react";

// const UserLayout = ({ children }) => {
//   const { user } = useAuth();
//   const [sidebarOpen, setSidebarOpen] = useState(window.innerWidth >= 1024);

//   const [modalState, setModalState] = useState({
//     showDeposit: false,
//     showTopUpForm: false,
//     showWalletTransfer: false,
//     showUsdtBep20Transfer: false,
//     showWithdrawalModal: false,
//     showCreditToWallet: false,
//     showTransferSelection: false,
//     showCctTransfer: false,
//   });

//   const [liveCctBalance, setLiveCctBalance] = useState(0);

//   // One shared callback for dashboard QuickActions and the global DepositModal.
//   const openDepositModal = () => {
//     setModalState((prev) => ({
//       ...prev,
//       showDeposit: true,
//     }));
//   };

//   const closeModal = (modalName) => {
//     setModalState((prev) => ({
//       ...prev,
//       [modalName]: false,
//     }));
//   };

//   useEffect(() => {
//     if (!modalState.showCctTransfer) return;

//     let isMounted = true;

//     api
//       .get("/staking/stats")
//       .then((res) => {
//         if (isMounted && res.data?.data) {
//           setLiveCctBalance(res.data.data.cctBalance || 0);
//         }
//       })
//       .catch((err) => {
//         console.error("Failed to fetch fresh CCT balance:", err);
//       });

//     return () => {
//       isMounted = false;
//     };
//   }, [modalState.showCctTransfer]);

//   // Pass the same modal state and deposit callback to the page component.
//   const pageContent = React.Children.map(children, (child) => {
//     if (!React.isValidElement(child)) return child;

//     return React.cloneElement(child, {
//       modalState,
//       setModalState,
//       onDepositClick: openDepositModal,
//     });
//   });

//   return (
//     <div className="flex min-h-screen w-full flex-col bg-slate-50 font-sans text-slate-900 selection:bg-green-500/30 selection:text-green-900">
//       {/* TOP NAVBAR */}
//       <div className="fixed left-0 top-0 z-[100] w-full">
//         <TopNav onHamburgerClick={() => setSidebarOpen((prev) => !prev)} />
//       </div>

//       <Sidebar
//         user={user}
//         isOpen={sidebarOpen}
//         setIsOpen={setSidebarOpen}
//       />

//       {/* MAIN BODY */}
//       <div className="flex min-h-screen w-full flex-1 pt-16 md:pt-20">
//         <main
//           className={`relative min-w-0 w-full flex-1 pb-28 transition-all duration-300 ${
//             sidebarOpen ? "lg:ml-64" : "ml-0"
//           }`}
//         >
//           <div className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(circle_at_50%_-10%,_rgba(34,197,94,0.15),_transparent_50%)]" />

//           <div className="relative z-10 mx-auto w-full p-2 sm:p-6 lg:p-10 [overflow-x:clip]">
//             {pageContent}
//           </div>
//         </main>
//       </div>

//       {/* TRANSFER SELECTION MODAL */}
//       {modalState.showTransferSelection && (
//         <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm animate-in fade-in duration-200">
//           <div className="relative w-full max-w-sm rounded-3xl bg-white p-5 shadow-2xl animate-in zoom-in-95 duration-300 md:p-6">
//             <button
//               type="button"
//               onClick={() => closeModal("showTransferSelection")}
//               aria-label="Close transfer selection"
//               className="absolute right-4 top-4 rounded-full bg-slate-100 p-1.5 text-slate-400 transition-all hover:bg-red-50 hover:text-red-500"
//             >
//               <X size={18} />
//             </button>

//             <h2 className="mb-1 text-center text-lg font-black uppercase tracking-widest text-slate-800 md:text-xl">
//               Select Asset
//             </h2>
//             <p className="mb-5 text-center text-[10px] font-bold uppercase tracking-wider text-slate-500 md:text-xs">
//               What do you want to transfer?
//             </p>

//             <div className="flex flex-col gap-3">
//               <button
//                 type="button"
//                 onClick={() =>
//                   setModalState((prev) => ({
//                     ...prev,
//                     showTransferSelection: false,
//                     showUsdtBep20Transfer: true,
//                   }))
//                 }
//                 className="group flex w-full items-center justify-between rounded-2xl border border-amber-200 bg-amber-50 p-4 shadow-sm transition-all hover:border-amber-500 hover:bg-amber-500 active:scale-95"
//               >
//                 <div className="flex items-center gap-3">
//                   <div className="rounded-xl bg-amber-100 p-2.5 text-amber-600 transition-colors group-hover:bg-white/20 group-hover:text-white">
//                     <DollarSign size={20} strokeWidth={2.5} />
//                   </div>
//                   <div className="text-left">
//                     <div className="text-sm font-black uppercase tracking-wide text-amber-800 transition-colors group-hover:text-white">
//                       USDT BEP20 Transfer
//                     </div>
//                     <div className="text-[10px] font-bold uppercase tracking-widest text-amber-600/80 transition-colors group-hover:text-amber-100">
//                       Transfer Deposit Balance
//                     </div>
//                   </div>
//                 </div>
//               </button>

//               <button
//                 type="button"
//                 onClick={() =>
//                   setModalState((prev) => ({
//                     ...prev,
//                     showTransferSelection: false,
//                     showWalletTransfer: true,
//                   }))
//                 }
//                 className="group flex w-full items-center justify-between rounded-2xl border border-green-200 bg-green-50 p-4 shadow-sm transition-all hover:border-green-600 hover:bg-green-600 active:scale-95"
//               >
//                 <div className="flex items-center gap-3">
//                   <div className="rounded-xl bg-green-100 p-2.5 text-green-600 transition-colors group-hover:bg-white/20 group-hover:text-white">
//                     <Wallet size={20} strokeWidth={2.5} />
//                   </div>
//                   <div className="text-left">
//                     <div className="text-sm font-black uppercase tracking-wide text-green-800 transition-colors group-hover:text-white">
//                       Wallet Transfer
//                     </div>
//                     <div className="text-[10px] font-bold uppercase tracking-widest text-green-600/80 transition-colors group-hover:text-green-100">
//                       Transfer Wallet Balance
//                     </div>
//                   </div>
//                 </div>
//               </button>

//               <button
//                 type="button"
//                 onClick={() =>
//                   setModalState((prev) => ({
//                     ...prev,
//                     showTransferSelection: false,
//                     showCctTransfer: true,
//                   }))
//                 }
//                 className="group flex w-full items-center justify-between rounded-2xl border border-blue-200 bg-blue-50 p-4 shadow-sm transition-all hover:border-blue-600 hover:bg-blue-600 active:scale-95"
//               >
//                 <div className="flex items-center gap-3">
//                   <div className="rounded-xl bg-blue-100 p-2.5 text-blue-600 transition-colors group-hover:bg-white/20 group-hover:text-white">
//                     <Coins size={20} strokeWidth={2.5} />
//                   </div>
//                   <div className="text-left">
//                     <div className="text-sm font-black uppercase tracking-wide text-blue-800 transition-colors group-hover:text-white">
//                       CCT Transfer
//                     </div>
//                     <div className="text-[10px] font-bold uppercase tracking-widest text-blue-600/80 transition-colors group-hover:text-blue-100">
//                       Send CCT to Downline
//                     </div>
//                   </div>
//                 </div>
//               </button>
//             </div>
//           </div>
//         </div>
//       )}

//       {/* GLOBAL MODALS */}
//       {modalState.showDeposit && (
//         <DepositModal
//           user={user}
//           userId={user?.userId}
//           onClose={() => closeModal("showDeposit")}
//         />
//       )}

//       {modalState.showTopUpForm && (
//         <TopUpModal
//           user={user}
//           userId={user?.userId}
//           onClose={() => closeModal("showTopUpForm")}
//         />
//       )}

//       {modalState.showWalletTransfer && (
//         <WalletTransferModal
//           user={user}
//           userId={user?.userId}
//           onClose={() => closeModal("showWalletTransfer")}
//         />
//       )}

//       {modalState.showUsdtBep20Transfer && (
//         <UsdtBep20TransferModal
//           onClose={() => closeModal("showUsdtBep20Transfer")}
//         />
//       )}

//       {modalState.showCctTransfer && (
//         <TransferCctModal
//           cctBalance={liveCctBalance}
//           onClose={() => closeModal("showCctTransfer")}
//           onSuccess={() => window.location.reload()}
//         />
//       )}

//       {modalState.showWithdrawalModal && (
//         <WithdrawalModal
//           user={user}
//           userId={user?.userId}
//           onClose={() => closeModal("showWithdrawalModal")}
//         />
//       )}

//       {modalState.showCreditToWallet && (
//         <CreditToWalletModal
//           user={user}
//           userId={user?.userId}
//           onClose={() => closeModal("showCreditToWallet")}
//         />
//       )}

//       <style>{`
//         ::-webkit-scrollbar { width: 0px; height: 0px; display: none; }
//         html, body { overflow-x: clip !important; width: 100%; margin: 0; padding: 0; scrollbar-width: none; -ms-overflow-style: none; background-color: #f8fafc; }
//         #root { width: 100%; overflow-x: clip; }
//       `}</style>
//     </div>
//   );
// };

// export default UserLayout;


import React, { useState, useEffect } from "react";
import api from "../../api/axios";
import TopNav from "../navbar/TopNav";
import Sidebar from "../sidebar/Sidebar";
import { useAuth } from "../../context/AuthContext";

import DepositModal from "../modals/DepositModal";
import TopUpModal from "../modals/TopUpModalWithInput";
import WalletTransferModal from "../modals/WalletTransferModal";
import WithdrawalModal from "../modals/WithdrawalModal";
import CreditToWalletModal from "../modals/CreditToWalletModal";
import TransferCctModal from "../modals/TransferCctModal";
import UsdtBep20TransferModal from "../modals/UsdtBep20TransferModal";
import { X, DollarSign, Coins, Wallet } from "lucide-react";

const UserLayout = ({ children }) => {
  const { user } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(window.innerWidth >= 1024);

  const [modalState, setModalState] = useState({
    showDeposit: false,
    showTopUpForm: false,
    showWalletTransfer: false,
    showUsdtBep20Transfer: false,
    showWithdrawalModal: false,
    showCreditToWallet: false,
    showTransferSelection: false,
    showCctTransfer: false,
  });

  const [liveCctBalance, setLiveCctBalance] = useState(0);

  // One shared callback for dashboard QuickActions and the global DepositModal.
  const openDepositModal = () => {
    setModalState((prev) => ({
      ...prev,
      showDeposit: true,
    }));
  };

  const closeModal = (modalName) => {
    setModalState((prev) => ({
      ...prev,
      [modalName]: false,
    }));
  };

  useEffect(() => {
    if (!modalState.showCctTransfer) return;

    let isMounted = true;

    api
      .get("/staking/stats")
      .then((res) => {
        if (isMounted && res.data?.data) {
          setLiveCctBalance(res.data.data.cctBalance || 0);
        }
      })
      .catch((err) => {
        console.error("Failed to fetch fresh CCT balance:", err);
      });

    return () => {
      isMounted = false;
    };
  }, [modalState.showCctTransfer]);

  // Pass the same modal state and deposit callback to the page component.
  const pageContent = React.Children.map(children, (child) => {
    if (!React.isValidElement(child)) return child;

    return React.cloneElement(child, {
      modalState,
      setModalState,
      onDepositClick: openDepositModal,
    });
  });

  return (
    <div className="flex min-h-screen w-full flex-col bg-slate-50 font-sans text-slate-900 selection:bg-green-500/30 selection:text-green-900">
      {/* TOP NAVBAR */}
      <div className="fixed left-0 top-0 z-[100] w-full">
        <TopNav onHamburgerClick={() => setSidebarOpen((prev) => !prev)} />
      </div>

      <Sidebar
        user={user}
        isOpen={sidebarOpen}
        setIsOpen={setSidebarOpen}
      />

      {/* MAIN BODY */}
      <div className="flex min-h-screen w-full flex-1 pt-16 md:pt-20">
        <main
          className={`relative min-w-0 w-full flex-1 pb-28 transition-all duration-300 ${
            sidebarOpen ? "lg:ml-64" : "ml-0"
          }`}
        >
          <div className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(circle_at_50%_-10%,_rgba(34,197,94,0.15),_transparent_50%)]" />

          <div className="relative z-10 mx-auto w-full p-2 sm:p-6 lg:p-10 [overflow-x:clip]">
            {pageContent}
          </div>
        </main>
      </div>

      {/* TRANSFER SELECTION MODAL */}
      {modalState.showTransferSelection && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-sm rounded-3xl bg-white p-5 shadow-2xl animate-in zoom-in-95 duration-300 md:p-6">
            <button
              type="button"
              onClick={() => closeModal("showTransferSelection")}
              aria-label="Close transfer selection"
              className="absolute right-4 top-4 rounded-full bg-slate-100 p-1.5 text-slate-400 transition-all hover:bg-red-50 hover:text-red-500"
            >
              <X size={18} />
            </button>

            <h2 className="mb-1 text-center text-lg font-black uppercase tracking-widest text-slate-800 md:text-xl">
              Select Asset
            </h2>
            <p className="mb-5 text-center text-[10px] font-bold uppercase tracking-wider text-slate-500 md:text-xs">
              What do you want to transfer?
            </p>

            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={() =>
                  setModalState((prev) => ({
                    ...prev,
                    showTransferSelection: false,
                    showUsdtBep20Transfer: true,
                  }))
                }
                className="group flex w-full items-center justify-between rounded-2xl border border-amber-200 bg-amber-50 p-4 shadow-sm transition-all hover:border-amber-500 hover:bg-amber-500 active:scale-95"
              >
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-amber-100 p-2.5 text-amber-600 transition-colors group-hover:bg-white/20 group-hover:text-white">
                    <DollarSign size={20} strokeWidth={2.5} />
                  </div>
                  <div className="text-left">
                    <div className="text-sm font-black uppercase tracking-wide text-amber-800 transition-colors group-hover:text-white">
                      USDT BEP20 Transfer
                    </div>
                    <div className="text-[10px] font-bold uppercase tracking-widest text-amber-600/80 transition-colors group-hover:text-amber-100">
                      Transfer Deposit Balance
                    </div>
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() =>
                  setModalState((prev) => ({
                    ...prev,
                    showTransferSelection: false,
                    showWalletTransfer: true,
                  }))
                }
                className="group flex w-full items-center justify-between rounded-2xl border border-green-200 bg-green-50 p-4 shadow-sm transition-all hover:border-green-600 hover:bg-green-600 active:scale-95"
              >
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-green-100 p-2.5 text-green-600 transition-colors group-hover:bg-white/20 group-hover:text-white">
                    <Wallet size={20} strokeWidth={2.5} />
                  </div>
                  <div className="text-left">
                    <div className="text-sm font-black uppercase tracking-wide text-green-800 transition-colors group-hover:text-white">
                      Wallet Transfer
                    </div>
                    <div className="text-[10px] font-bold uppercase tracking-widest text-green-600/80 transition-colors group-hover:text-green-100">
                      Transfer Wallet Balance
                    </div>
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() =>
                  setModalState((prev) => ({
                    ...prev,
                    showTransferSelection: false,
                    showCreditToWallet: true,
                  }))
                }
                className="group flex w-full items-center justify-between rounded-2xl border border-violet-200 bg-violet-50 p-4 shadow-sm transition-all hover:border-violet-600 hover:bg-violet-600 active:scale-95"
              >
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-violet-100 p-2.5 text-violet-600 transition-colors group-hover:bg-white/20 group-hover:text-white">
                    <Wallet size={20} strokeWidth={2.5} />
                  </div>
                  <div className="text-left">
                    <div className="text-sm font-black uppercase tracking-wide text-violet-800 transition-colors group-hover:text-white">
                      Credit to Wallet
                    </div>
                    <div className="text-[10px] font-bold uppercase tracking-widest text-violet-600/80 transition-colors group-hover:text-violet-100">
                      Move eligible balance to wallet
                    </div>
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() =>
                  setModalState((prev) => ({
                    ...prev,
                    showTransferSelection: false,
                    showCctTransfer: true,
                  }))
                }
                className="group flex w-full items-center justify-between rounded-2xl border border-blue-200 bg-blue-50 p-4 shadow-sm transition-all hover:border-blue-600 hover:bg-blue-600 active:scale-95"
              >
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-blue-100 p-2.5 text-blue-600 transition-colors group-hover:bg-white/20 group-hover:text-white">
                    <Coins size={20} strokeWidth={2.5} />
                  </div>
                  <div className="text-left">
                    <div className="text-sm font-black uppercase tracking-wide text-blue-800 transition-colors group-hover:text-white">
                      CCT Transfer
                    </div>
                    <div className="text-[10px] font-bold uppercase tracking-widest text-blue-600/80 transition-colors group-hover:text-blue-100">
                      Send CCT to Downline
                    </div>
                  </div>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GLOBAL MODALS */}
      {modalState.showDeposit && (
        <DepositModal
          user={user}
          userId={user?.userId}
          onClose={() => closeModal("showDeposit")}
        />
      )}

      {modalState.showTopUpForm && (
        <TopUpModal
          user={user}
          userId={user?.userId}
          onClose={() => closeModal("showTopUpForm")}
        />
      )}

      {modalState.showWalletTransfer && (
        <WalletTransferModal
          user={user}
          userId={user?.userId}
          onClose={() => closeModal("showWalletTransfer")}
        />
      )}

      {modalState.showUsdtBep20Transfer && (
        <UsdtBep20TransferModal
          onClose={() => closeModal("showUsdtBep20Transfer")}
        />
      )}

      {modalState.showCctTransfer && (
        <TransferCctModal
          cctBalance={liveCctBalance}
          onClose={() => closeModal("showCctTransfer")}
          onSuccess={() => window.location.reload()}
        />
      )}

      {modalState.showWithdrawalModal && (
        <WithdrawalModal
          user={user}
          userId={user?.userId}
          onClose={() => closeModal("showWithdrawalModal")}
        />
      )}

      {modalState.showCreditToWallet && (
        <CreditToWalletModal
          user={user}
          userId={user?.userId}
          onClose={() => closeModal("showCreditToWallet")}
        />
      )}

      <style>{`
        ::-webkit-scrollbar { width: 0px; height: 0px; display: none; }
        html, body { overflow-x: clip !important; width: 100%; margin: 0; padding: 0; scrollbar-width: none; -ms-overflow-style: none; background-color: #f8fafc; }
        #root { width: 100%; overflow-x: clip; }
      `}</style>
    </div>
  );
};

export default UserLayout;
