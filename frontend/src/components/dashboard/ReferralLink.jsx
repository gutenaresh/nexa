import React, { useState } from "react";
import {
  Copy,
  Check,
  Link2,
  Share2,
  MessageCircle,
  Send,
  Mail,
  X,
} from "lucide-react";

// Use a small text mark for Facebook instead of a lucide-react export.
// This avoids build/runtime errors in lucide-react versions without a Facebook icon.
const FacebookMark = () => (
  <span
    aria-hidden="true"
    className="select-none text-[30px] font-extrabold leading-none"
    style={{ fontFamily: "Arial, sans-serif" }}
  >
    f
  </span>
);

const copyText = async (value) => {
  if (navigator?.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return;
  }

  const textArea = document.createElement("textarea");
  textArea.value = value;
  textArea.style.position = "fixed";
  textArea.style.left = "-9999px";
  document.body.appendChild(textArea);
  textArea.select();
  const successful = document.execCommand("copy");
  document.body.removeChild(textArea);
  if (!successful) throw new Error("Clipboard copy failed");
};

const ReferralShareSheet = ({ link = "", onClose }) => {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);

  const handleCopy = async () => {
    if (!link) return;
    try {
      await copyText(link);
      setCopied(true);
      setCopyError(false);
      window.setTimeout(() => setCopied(false), 2200);
    } catch (error) {
      console.error("Referral link copy failed:", error);
      setCopyError(true);
      setCopied(false);
    }
  };

  const shareText = "Join me on NEXA Global";
  const encodedLink = encodeURIComponent(link);
  const encodedText = encodeURIComponent(`${shareText}\n${link}`);

  const shareTargets = [
    {
      label: "WhatsApp",
      icon: MessageCircle,
      className: "bg-[#20c96b] text-white",
      href: `https://wa.me/?text=${encodedText}`,
    },
    {
      label: "Telegram",
      icon: Send,
      className: "bg-[#269bd7] text-white",
      href: `https://t.me/share/url?url=${encodedLink}&text=${encodeURIComponent(shareText)}`,
    },
    {
      label: "Gmail",
      icon: Mail,
      className: "bg-[#e85b50] text-white",
      href: `mailto:?subject=${encodeURIComponent(shareText)}&body=${encodedText}`,
    },
    {
      label: "Facebook",
      icon: FacebookMark,
      className: "bg-[#2875d7] text-white",
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedLink}`,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-[10000] flex items-end justify-center bg-black/65 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose?.();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="nexa-share-title"
        className="relative w-full max-w-[620px] overflow-hidden rounded-t-[26px] border border-white/10 bg-[#202027] text-white shadow-[0_24px_90px_rgba(0,0,0,.65)] sm:rounded-[26px]"
      >
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Share2 size={23} />
            <h2 id="nexa-share-title" className="text-lg font-semibold sm:text-xl">
              Share link
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share window"
            className="rounded-full p-2 text-white/75 transition hover:bg-white/10 hover:text-white"
          >
            <X size={24} />
          </button>
        </div>

        <div className="p-5 sm:p-6">
          <div className="flex min-w-0 items-center gap-3 rounded-xl border border-white/[0.10] bg-white/[0.055] p-3">
            <div className="flex h-[58px] w-[58px] shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/[0.08] text-white">
              <Link2 size={29} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white">Join me on NEXA Global</p>
              <p className="mt-1 break-all text-sm text-white/80" title={link}>
                {link || "Referral link unavailable"}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              disabled={!link}
              aria-label="Copy referral link"
              title={copied ? "Copied" : "Copy link"}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.08] text-white transition hover:bg-white/[0.15] disabled:opacity-40"
            >
              {copied ? <Check size={21} className="text-emerald-300" /> : <Copy size={21} />}
            </button>
          </div>

          {copyError && (
            <p className="mt-2 text-xs text-rose-300">
              Copy was blocked. Select the link and copy it manually.
            </p>
          )}
          {copied && (
            <p className="mt-2 text-xs text-emerald-300">Referral link copied.</p>
          )}

          <h3 className="mb-4 mt-7 text-base font-semibold text-white/80">
            Share using
          </h3>
          <div className="grid grid-cols-4 gap-3">
            {shareTargets.map(({ label, icon: Icon, className, href }) => (
              <a
                key={label}
                href={link ? href : undefined}
                target={label === "Gmail" ? undefined : "_blank"}
                rel="noreferrer"
                aria-disabled={!link}
                onClick={(event) => {
                  if (!link) event.preventDefault();
                }}
                className={`flex min-w-0 flex-col items-center gap-2 rounded-xl p-2 text-center transition hover:bg-white/[0.07] ${!link ? "pointer-events-none opacity-40" : ""}`}
              >
                <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${className}`}>
                  <Icon size={25} />
                </span>
                <span className="text-xs font-medium text-white/90">{label}</span>
              </a>
            ))}
          </div>

          <button
            type="button"
            onClick={handleCopy}
            disabled={!link}
            className="mt-6 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#8962ff] to-[#5b3de3] px-4 text-sm font-bold text-white shadow-[0_8px_24px_rgba(91,61,227,.28)] transition hover:brightness-110 disabled:opacity-40"
          >
            {copied ? <Check size={18} /> : <Copy size={18} />}
            {copied ? "Copied" : "Copy link"}
          </button>
        </div>
      </section>
    </div>
  );
};

const ReferralLinkBox = ({ link }) => {
  const [copied, setCopied] = useState(false);
  const [showShare, setShowShare] = useState(false);

  const handleCopy = async () => {
    if (!link) return;
    try {
      await copyText(link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error("Referral link copy failed:", error);
    }
  };

  return (
    <>
      <section className="relative mb-6 w-full overflow-hidden rounded-[22px] border border-violet-400/25 bg-gradient-to-br from-[#171735] to-[#101a31] p-4 text-white shadow-[0_16px_42px_rgba(0,0,0,0.3)] sm:p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-violet-300/25 bg-violet-400/10 text-violet-200">
            <Link2 size={20} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-200">
              NEXA GLOBAL
            </p>
            <h3 className="mt-1 text-base font-semibold text-white">
              Your referral link
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setShowShare(true)}
            disabled={!link}
            className="flex shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-[#8962ff] to-[#5b3de3] px-3 py-2.5 text-xs font-bold text-white transition hover:brightness-110 disabled:opacity-40 sm:px-4"
          >
            <Share2 size={15} />
            Share
          </button>
        </div>

        <div className="mt-4 flex min-w-0 items-center gap-2 rounded-xl border border-white/10 bg-[#0c0d19]/80 p-2.5">
          <input
            type="text"
            readOnly
            value={link || ""}
            onFocus={(event) => event.target.select()}
            aria-label="Referral link"
            placeholder="Referral link unavailable"
            className="min-w-0 flex-1 bg-transparent px-1 text-xs text-violet-100 outline-none sm:text-sm"
          />
          <button
            type="button"
            onClick={handleCopy}
            disabled={!link}
            aria-label="Copy referral link"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.07] text-white transition hover:bg-white/[0.14] disabled:opacity-40"
          >
            {copied ? <Check size={17} className="text-emerald-300" /> : <Copy size={17} />}
          </button>
        </div>
        {copied && <p className="mt-2 text-xs text-emerald-300">Referral link copied.</p>}
      </section>

      {showShare && (
        <ReferralShareSheet link={link} onClose={() => setShowShare(false)} />
      )}
    </>
  );
};

export { ReferralShareSheet };
export default ReferralLinkBox;
