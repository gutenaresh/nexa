
import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Zap,
  UserPlus
} from "lucide-react";
import { ReferralShareSheet } from "./ReferralLink";

const QuickActions = ({ onDepositClick, referralLink, link }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isShareOpen, setIsShareOpen] = useState(false);

  const inviteLink = referralLink || link || "";

  const handleDeposit = () => {
    if (typeof onDepositClick === "function") {
      onDepositClick();
    } else {
      console.error(
        "Deposit modal callback missing. Pass onDepositClick from parent component."
      );
    }
  };

  const handleInvite = async () => {
    if (!inviteLink) {
      setIsShareOpen(true);
      return;
    }

    if (navigator.share) {
      try {
        await navigator.share({
          title: "Join me on NEXA Global",
          text: "Join me on NEXA Global",
          url: inviteLink
        });
        return;
      } catch (error) {
        if (error?.name === "AbortError") return;
        console.warn("Native share unavailable:", error);
      }
    }

    setIsShareOpen(true);
  };

  const actions = [
    {
      id: "deposit",
      label: "Deposit",
      icon: ArrowDownToLine,
      primary: true,
      onClick: handleDeposit
    },
    {
      id: "withdraw",
      label: "Withdraw",
      icon: ArrowUpFromLine,
      onClick: () =>
        navigate("/withdrawal-center", {
          state: {
            from: `${location.pathname}${location.search}${location.hash}`
          }
        })
    },
    {
      id: "activate",
      label: "Activate",
      icon: Zap,
      onClick: () =>
        navigate("/activate-package", {
          state: {
            from: `${location.pathname}${location.search}`
          }
        })
    },
    {
      id: "invite",
      label: "Invite",
      icon: UserPlus,
      onClick: handleInvite
    }
  ];

  return (
    <>
      <nav
        aria-label="Dashboard quick actions"
        className="mt-5 border-t border-white/[0.10] pt-4"
      >
        <div className="grid grid-cols-4 gap-1 sm:gap-3">
          {actions.map(({ id, label, icon: Icon, primary, onClick }) => (
            <button
              key={id}
              type="button"
              onClick={onClick}
              aria-label={label}
              className="group flex min-w-0 flex-col items-center justify-center gap-2 rounded-2xl py-1 text-center transition active:scale-95"
            >
              <span
                className={`flex h-[54px] w-[54px] items-center justify-center rounded-full border transition duration-200 group-hover:-translate-y-0.5 sm:h-[66px] sm:w-[66px] ${
                  primary
                    ? "border-violet-300/40 bg-gradient-to-br from-[#8962ff] to-[#593be0] text-white shadow-[0_7px_22px_rgba(105,72,235,0.34)]"
                    : "border-white/[0.13] bg-gradient-to-br from-[#292b48] to-[#171a30] text-[#f0efff] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] group-hover:border-violet-300/35"
                }`}
              >
                <Icon
                  size={25}
                  strokeWidth={2.1}
                  className="sm:h-[28px] sm:w-[28px]"
                />
              </span>

              <span className="max-w-full truncate text-[11px] font-semibold leading-tight text-violet-100/80 sm:text-[13px]">
                {label}
              </span>
            </button>
          ))}
        </div>
      </nav>

      {isShareOpen && (
        <ReferralShareSheet
          link={inviteLink}
          onClose={() => setIsShareOpen(false)}
        />
      )}
    </>
  );
};

export default QuickActions;
