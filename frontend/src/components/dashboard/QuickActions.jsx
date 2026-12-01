import React from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Zap,
  ArrowLeftRight,
  Wallet,
} from "lucide-react";

const QuickActions = ({
  onDepositClick,
  setModalState,
}) => {
  const navigate = useNavigate();
  const location = useLocation();

  const currentPath = `${location.pathname}${location.search}${location.hash}`;

  const handleDeposit = () => {
    if (typeof onDepositClick === "function") {
      onDepositClick();
    } else {
      console.error("Deposit modal callback missing.");
    }
  };

  const openModal = (modalName) => {
    if (typeof setModalState !== "function") {
      console.error(`Modal state callback missing for ${modalName}.`);
      return;
    }
    setModalState((prev) => ({
      ...prev,
      showTransferSelection: false,
      showWalletTransfer: false,
      showUsdtBep20Transfer: false,
      showCreditToWallet: false,
      [modalName]: true,
    }));
  };

  const handleTransfer = () => {
    navigate("/transfer-center", { state: { from: currentPath } });
  };

  const handleCreditToWallet = () => {
    openModal("showCreditToWallet");
  };

  const actions = [
    {
      id: "deposit",
      label: "Deposit",
      icon: ArrowDownToLine,
      primary: true,
      onClick: handleDeposit,
    },
    {
      id: "withdraw",
      label: "Withdraw",
      icon: ArrowUpFromLine,
      onClick: () =>
        navigate("/withdrawal-center", {
          state: { from: currentPath },
        }),
    },
    {
      id: "activate",
      label: "Activate",
      icon: Zap,
      onClick: () =>
        navigate("/activate-package", {
          state: {
            from: `${location.pathname}${location.search}`,
          },
        }),
    },
    {
      id: "transfer",
      label: "Transfer",
      icon: ArrowLeftRight,
      onClick: handleTransfer,
    },
    {
      id: "credit-to-wallet",
      label: "Wallet",
      icon: Wallet,
      onClick: handleCreditToWallet,
    },
  ];

  return (
    <nav
      aria-label="Dashboard quick actions"
      className="mt-5 border-t border-white/[0.10] pt-4"
    >
      <div className="grid grid-cols-5 gap-1 sm:gap-3">
        {actions.map(({ id, label, icon: Icon, primary, onClick }) => (
          <button
            key={id}
            type="button"
            onClick={onClick}
            aria-label={label}
            className="group flex min-w-0 flex-col items-center justify-center gap-2 rounded-2xl py-1 text-center transition active:scale-95"
          >
            <span
              className={`flex h-[50px] w-[50px] items-center justify-center rounded-full border transition duration-200 group-hover:-translate-y-0.5 sm:h-[66px] sm:w-[66px] ${
                primary
                  ? "border-violet-300/40 bg-gradient-to-br from-[#8962ff] to-[#593be0] text-white shadow-[0_7px_22px_rgba(105,72,235,0.34)]"
                  : "border-white/[0.13] bg-gradient-to-br from-[#292b48] to-[#171a30] text-[#f0efff] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] group-hover:border-violet-300/35"
              }`}
            >
              <Icon
                size={23}
                strokeWidth={2.1}
                className="sm:h-[28px] sm:w-[28px]"
              />
            </span>

            <span className="max-w-full truncate text-[10px] font-semibold leading-tight text-violet-100/80 sm:text-[13px]">
              {label}
            </span>
          </button>
        ))}
      </div>
    </nav>
  );
};

export default QuickActions;
