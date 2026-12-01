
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
import { X, DollarSign, Coins, Wallet } from "lucide-react";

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
        <div className="relative flex min-h-[calc(100vh-5rem)] w-full items-center justify-center bg-slate-900 p-4 animate-in fade-in duration-200">

          <div className="relative w-full max-w-sm rounded-3xl bg-white p-5 shadow-2xl md:p-6 animate-in zoom-in-95 duration-300">

            <button
              type="button"
              onClick={() => closeModal("showTransferSelection")}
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

              {/* 1. USDT BEP20 TRANSFER */}

              <button
                type="button"
                onClick={() => {
                  closeModal("showTransferSelection");

                  setModalState((prev) => ({
                    ...prev,
                    showUsdtBep20Transfer: true
                  }));
                }}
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

              {/* 2. WALLET TRANSFER */}

              <button
                type="button"
                onClick={() => {
                  closeModal("showTransferSelection");

                  setModalState((prev) => ({
                    ...prev,
                    showWalletTransfer: true
                  }));
                }}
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
                      Transfer Top-up Balance
                    </div>

                  </div>
                </div>
              </button>

              {/* 3. CCT TRANSFER */}

              <button
                type="button"
                onClick={() => {
                  closeModal("showTransferSelection");

                  setModalState((prev) => ({
                    ...prev,
                    showCctTransfer: true
                  }));
                }}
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
