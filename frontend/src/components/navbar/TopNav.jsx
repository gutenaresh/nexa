import React from "react";
import { Menu, Bell } from "lucide-react";

const TopNav = ({ onHamburgerClick }) => {
  const handleLogoClick = () => {
    window.location.href = "/dashboard";
  };

  return (
    <header className="fixed inset-x-0 top-0 z-50 h-[72px] border-b border-white/[0.08] bg-[#080910] text-[#f5f3ff] shadow-[0_8px_30px_rgba(0,0,0,0.42)] sm:h-[78px]">
      <div className="mx-auto flex h-full w-full max-w-[1600px] items-center justify-between gap-2 px-3 sm:gap-4 sm:px-5 lg:px-7">
        {/* Menu */}
        <button
          type="button"
          onClick={onHamburgerClick}
          aria-label="Open navigation menu"
          title="Open menu"
          className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-[15px] border border-white/[0.10] bg-[#14151f] text-[#c8cbe0] shadow-[inset_0_1px_0_rgba(255,255,255,0.035)] transition hover:border-violet-400/40 hover:bg-[#1b1b2a] active:scale-95 sm:h-[54px] sm:w-[54px] sm:rounded-[19px]"
        >
          <Menu size={24} strokeWidth={2.1} className="sm:h-[27px] sm:w-[27px]" />
        </button>

        {/* Nexa Global brand */}
        <button
          type="button"
          onClick={handleLogoClick}
          aria-label="Nexa Global dashboard"
          className="group flex min-w-0 flex-1 items-center gap-2.5 text-left outline-none sm:flex-initial sm:gap-3"
        >
          <span className="relative flex h-[40px] w-[40px] shrink-0 items-center justify-center overflow-hidden rounded-[12px] border border-violet-300/45 bg-gradient-to-br from-[#25205a] via-[#17183d] to-[#101326] shadow-[0_0_18px_rgba(112,81,255,0.15)] sm:h-[48px] sm:w-[48px] sm:rounded-[14px]">
            <span className="bg-gradient-to-br from-[#a994ff] via-[#72b8ff] to-[#c18bff] bg-clip-text font-['Space_Grotesk',sans-serif] text-[27px] font-extrabold leading-none text-transparent sm:text-[32px]">
              N
            </span>
            <span className="absolute right-[5px] top-[5px] h-[5px] w-[5px] rounded-full bg-[#f16acb] shadow-[0_0_8px_rgba(241,106,203,0.8)] sm:right-[6px] sm:top-[6px]" />
          </span>
          <span className="min-w-0 whitespace-nowrap font-['DM_Sans',sans-serif] text-[18px] font-bold leading-none tracking-[-0.055em] text-[#f1efff] sm:text-[25px]">
            NEXA <span className="font-semibold text-[#a994ff]">GLOBAL</span>
          </span>
        </button>

        {/* Notifications and member profile */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            aria-label="Notifications"
            title="Notifications"
            className="flex h-[44px] w-[44px] items-center justify-center rounded-[15px] border border-white/[0.10] bg-[#14151f] text-[#c8cbe0] shadow-[inset_0_1px_0_rgba(255,255,255,0.035)] transition hover:border-violet-400/40 hover:bg-[#1b1b2a] sm:h-[54px] sm:w-[54px] sm:rounded-[19px]"
          >
            <Bell size={21} strokeWidth={1.9} className="sm:h-[25px] sm:w-[25px]" />
          </button>

          <div
            aria-label="Nexa Global member profile"
            title="Nexa Global member"
            className="flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-full border border-violet-300/30 bg-gradient-to-br from-[#7658f0] to-[#4936c8] font-['DM_Sans',sans-serif] text-[14px] font-bold tracking-[-0.04em] text-white shadow-[0_5px_18px_rgba(91,65,220,0.28)] sm:h-[60px] sm:w-[60px] sm:text-[18px]"
          >
            NG
          </div>
        </div>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-violet-400/20 to-transparent" />
    </header>
  );
};

export default TopNav;
