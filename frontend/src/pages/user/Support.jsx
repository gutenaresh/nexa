
import React, { useState, useEffect, useCallback } from "react";
import api from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import SuccessModal from "../../components/modals/SuccessModal";

import {
  LifeBuoy,
  Clock3,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Send,
  RotateCcw,
  MessageSquareText,
  ArrowUpRight,
  ShieldCheck,
  Ticket,
  RefreshCw,
  Wallet,
  UserRound,
  Mail,
  Headphones,
  Sparkles
} from "lucide-react";

// =====================================================
// SUPPORT PAGE - NEXA GLOBAL THEME
// =====================================================
const Support = () => {
  const { user, token } = useAuth();

  const [message, setMessage] = useState("");
  const [walletAddress, setWalletAddress] = useState("");
  const [optional, setOptional] = useState("");

  const [statusMsg, setStatusMsg] = useState({
    type: "",
    text: ""
  });

  const [loading, setLoading] = useState(false);
  const [userMessages, setUserMessages] = useState([]);
  const [fetching, setFetching] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [submittedMessage, setSubmittedMessage] = useState(null);
  const [historyFilter, setHistoryFilter] = useState("all");

  // ===================================================
  // FETCH SUPPORT MESSAGES
  // ===================================================
  const fetchMessages = useCallback(async () => {
    if (!token) {
      setFetching(false);
      return;
    }

    try {
      setFetching(true);

      const res = await api.get(
        `/support/me?t=${Date.now()}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setUserMessages(
        Array.isArray(res.data.supports)
          ? res.data.supports
          : []
      );
    } catch (err) {
      console.error(
        "Fetch messages error:",
        err.response?.data || err.message
      );
    } finally {
      setFetching(false);
    }
  }, [token]);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  // ===================================================
  // SUBMIT SUPPORT TICKET
  // ===================================================
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!message.trim()) {
      setStatusMsg({
        type: "error",
        text: "Please enter your message."
      });
      return;
    }

    if (!token) {
      setStatusMsg({
        type: "error",
        text: "Please login again to submit your ticket."
      });
      return;
    }

    setLoading(true);
    setStatusMsg({
      type: "",
      text: ""
    });

    try {
      const res = await api.post(
        "/support/create",
        {
          message: message.trim(),
          email: user?.email || "unknown",
          walletAddress: walletAddress.trim(),
          optional: optional.trim()
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (res.data.success) {
        setSubmittedMessage({
          message,
          walletAddress,
          optional
        });

        setShowModal(true);

        setMessage("");
        setWalletAddress("");
        setOptional("");

        await fetchMessages();
      }
    } catch (err) {
      const errorText =
        err.response?.data?.error ||
        "Failed to send message. Please try again.";

      setStatusMsg({
        type: "error",
        text: errorText
      });
    } finally {
      setLoading(false);
    }
  };

  // ===================================================
  // RESET FORM
  // ===================================================
  const handleReset = () => {
    setMessage("");
    setWalletAddress("");
    setOptional("");

    setStatusMsg({
      type: "",
      text: ""
    });
  };

  // ===================================================
  // FILTER SUPPORT HISTORY
  // ===================================================
  const filteredMessages = userMessages.filter((ticket) => {
    const status = String(
      ticket.status || "pending"
    ).toLowerCase();

    if (historyFilter === "all") return true;

    if (historyFilter === "resolved") {
      return ["resolved", "closed"].includes(status);
    }

    return status === historyFilter;
  });

  // ===================================================
  // STATUS CONFIGURATION
  // ===================================================
  const statusMeta = (status) => {
    const value = String(
      status || "Pending"
    ).toLowerCase();

    if (["resolved", "closed"].includes(value)) {
      return {
        label: status || "Resolved",
        Icon: CheckCircle2,
        style:
          "border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
      };
    }

    if (value === "rejected") {
      return {
        label: status,
        Icon: XCircle,
        style:
          "border-rose-400/20 bg-rose-400/10 text-rose-300"
      };
    }

    return {
      label: status || "Pending",
      Icon: Clock3,
      style:
        "border-amber-300/20 bg-amber-300/10 text-amber-200"
    };
  };

  // ===================================================
  // COUNTS
  // ===================================================
  const resolvedCount = userMessages.filter((m) =>
    ["resolved", "closed"].includes(
      String(m.status || "").toLowerCase()
    )
  ).length;

  const pendingCount = userMessages.filter(
    (m) =>
      String(m.status || "pending").toLowerCase() === "pending"
  ).length;

  const rejectedCount = userMessages.filter(
    (m) =>
      String(m.status || "").toLowerCase() === "rejected"
  ).length;

  // ===================================================
  // DATE FORMAT
  // ===================================================
  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) {
      return "Date unavailable";
    }

    return parsed.toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  // ===================================================
  // SHARED INPUT STYLE
  // ===================================================
  const inputClass =
    "w-full rounded-xl border border-white/[0.09] bg-[#101322]/90 px-4 py-3.5 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-violet-400/50 focus:ring-2 focus:ring-violet-400/10 disabled:cursor-not-allowed disabled:opacity-50";

  const labelClass =
    "mb-2 block text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400";

  // ===================================================
  // MAIN UI
  // ===================================================
  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-[#0d0e19] px-3 pb-12 pt-5 font-sans text-white sm:px-5 sm:pt-7 lg:px-8">

      {/* BACKGROUND GLOW */}
      <div className="pointer-events-none absolute -right-40 -top-32 h-[420px] w-[420px] rounded-full bg-violet-600/[0.11] blur-[120px]" />

      <div className="pointer-events-none absolute -left-40 top-[430px] h-[420px] w-[420px] rounded-full bg-cyan-500/[0.055] blur-[120px]" />

      <div className="pointer-events-none absolute right-[25%] top-[850px] h-[300px] w-[300px] rounded-full bg-violet-500/[0.045] blur-[110px]" />

      <div className="relative mx-auto max-w-[1440px]">

        {/* =================================================
            HEADER
        ================================================= */}
        <header className="mb-7 overflow-hidden rounded-[26px] border border-white/[0.08] bg-gradient-to-br from-[#1c1c32] via-[#171929] to-[#111522] p-5 shadow-[0_20px_65px_rgba(0,0,0,0.24)] sm:mb-8 sm:p-7">

          <div className="flex flex-col justify-between gap-6 xl:flex-row xl:items-center">

            <div className="min-w-0">

              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-400/[0.08] px-3 py-1.5">
                <Sparkles size={13} className="text-violet-300" />

                <span className="text-[9px] font-extrabold uppercase tracking-[0.23em] text-violet-200">
                  NEXA GLOBAL · CLIENT CARE
                </span>
              </div>

              <div className="flex items-center gap-4">

                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-cyan-400/20 bg-cyan-400/[0.08] text-cyan-300 shadow-[0_0_30px_rgba(34,211,238,0.07)]">
                  <LifeBuoy size={28} />
                </div>

                <div className="min-w-0">
                  <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                    Support <span className="text-violet-300">Center</span>
                  </h1>

                  <p className="mt-1 max-w-xl text-xs leading-5 text-slate-400 sm:text-sm">
                    We're here to help. Submit your request and track every update from our support team.
                  </p>
                </div>

              </div>
            </div>

            {/* SUPPORT SUMMARY */}
            <div className="grid grid-cols-3 gap-2 sm:min-w-[350px] sm:gap-3">

              <div className="rounded-2xl border border-white/[0.07] bg-white/[0.035] p-3 sm:p-4">
                <div className="mb-2 flex items-center gap-1.5 text-slate-400">
                  <Ticket size={13} />
                  <span className="text-[9px] font-bold uppercase tracking-wider">
                    Total
                  </span>
                </div>

                <p className="text-2xl font-extrabold text-white tabular-nums">
                  {userMessages.length}
                </p>
              </div>

              <div className="rounded-2xl border border-amber-300/10 bg-amber-300/[0.045] p-3 sm:p-4">
                <div className="mb-2 flex items-center gap-1.5 text-amber-200/80">
                  <Clock3 size={13} />
                  <span className="text-[9px] font-bold uppercase tracking-wider">
                    Pending
                  </span>
                </div>

                <p className="text-2xl font-extrabold text-amber-200 tabular-nums">
                  {pendingCount}
                </p>
              </div>

              <div className="rounded-2xl border border-emerald-300/10 bg-emerald-300/[0.045] p-3 sm:p-4">
                <div className="mb-2 flex items-center gap-1.5 text-emerald-300/80">
                  <CheckCircle2 size={13} />
                  <span className="text-[9px] font-bold uppercase tracking-wider">
                    Resolved
                  </span>
                </div>

                <p className="text-2xl font-extrabold text-emerald-300 tabular-nums">
                  {resolvedCount}
                </p>
              </div>

            </div>
          </div>

          <div className="mt-6 h-px bg-gradient-to-r from-violet-400/40 via-cyan-400/20 to-transparent" />

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[10px] font-semibold text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck size={13} className="text-emerald-400" />
              Secure Support Requests
            </span>

            <span className="inline-flex items-center gap-1.5">
              <Headphones size={13} className="text-cyan-300" />
              Dedicated Client Assistance
            </span>
          </div>

        </header>

        {/* =================================================
            MAIN GRID
        ================================================= */}
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">

          {/* =================================================
              CREATE SUPPORT TICKET
          ================================================= */}
          <section className="min-w-0">

            <div className="mb-4 flex items-center justify-between gap-3">

              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-cyan-300">
                  New Conversation
                </p>

                <h2 className="mt-1 text-xl font-extrabold text-white sm:text-2xl">
                  Create Support Ticket
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Describe your issue and our team will assist you.
                </p>
              </div>

              <span className="hidden items-center gap-1.5 rounded-full border border-emerald-400/15 bg-emerald-400/[0.06] px-3 py-2 text-[9px] font-bold uppercase tracking-wider text-emerald-300 sm:inline-flex">
                <ShieldCheck size={13} />
                Secure
              </span>

            </div>

            <form
              onSubmit={handleSubmit}
              className="relative overflow-hidden rounded-[24px] border border-white/[0.09] bg-gradient-to-b from-[#191b2c] to-[#111421] shadow-[0_20px_60px_rgba(0,0,0,0.22)]"
            >

              {/* FORM HEADER */}
              <div className="flex items-center gap-3 border-b border-white/[0.07] px-4 py-4 sm:px-6">

                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-400/20 bg-violet-400/10 text-violet-300">
                  <Ticket size={19} />
                </div>

                <div>
                  <h3 className="text-sm font-bold text-white">
                    Ticket Information
                  </h3>

                  <p className="mt-0.5 text-[10px] text-slate-500">
                    Required fields are marked with *
                  </p>
                </div>

                <span className="ml-auto font-mono text-[9px] font-bold tracking-wider text-slate-600">
                  NEXA / HELP
                </span>

              </div>

              <div className="space-y-5 p-4 sm:p-6">

                {/* USER INFORMATION */}
                <div className="grid gap-4 sm:grid-cols-2">

                  <label className="block min-w-0">
                    <span className={labelClass}>
                      <UserRound size={12} className="mr-1 inline" />
                      User ID
                    </span>

                    <input
                      type="text"
                      value={user?.userId || ""}
                      readOnly
                      className={`${inputClass} cursor-not-allowed font-mono text-cyan-300`}
                    />
                  </label>

                  <label className="block min-w-0">
                    <span className={labelClass}>
                      <Mail size={12} className="mr-1 inline" />
                      Email Address
                    </span>

                    <input
                      type="text"
                      value={user?.email || "Not available"}
                      readOnly
                      className={`${inputClass} cursor-not-allowed text-slate-400`}
                    />
                  </label>

                </div>

                {/* WALLET ADDRESS */}
                <label className="block">
                  <span className={labelClass}>
                    <Wallet size={12} className="mr-1 inline" />
                    Wallet Address
                    <span className="ml-1 font-normal normal-case tracking-normal text-slate-500">
                      (Optional)
                    </span>
                  </span>

                  <input
                    type="text"
                    value={walletAddress}
                    onChange={(e) => setWalletAddress(e.target.value)}
                    placeholder="Enter the related wallet address"
                    disabled={loading}
                    className={inputClass}
                  />
                </label>

                {/* MESSAGE */}
                <label className="block">
                  <span className="mb-2 flex items-center justify-between gap-2">
                    <span className={labelClass.replace("mb-2 block", "")}>
                      Describe Your Issue <span className="text-rose-400">*</span>
                    </span>

                    <span className="text-[10px] tabular-nums text-slate-500">
                      {message.length} characters
                    </span>
                  </span>

                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us what happened, when it happened, and what help you need..."
                    rows={7}
                    required
                    disabled={loading}
                    className={`${inputClass} min-h-[160px] resize-y leading-6`}
                  />
                </label>

                {/* ADDITIONAL INFORMATION */}
                <label className="block">
                  <span className={labelClass}>
                    Additional Information
                    <span className="ml-1 font-normal normal-case tracking-normal text-slate-500">
                      (Optional)
                    </span>
                  </span>

                  <input
                    type="text"
                    value={optional}
                    onChange={(e) => setOptional(e.target.value)}
                    placeholder="Reference number or any other useful detail"
                    disabled={loading}
                    className={inputClass}
                  />
                </label>

                {/* ERROR MESSAGE */}
                {statusMsg.text && statusMsg.type === "error" && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-rose-400/20 bg-rose-400/[0.07] px-4 py-3 text-sm text-rose-300"
                  >
                    <AlertCircle
                      size={17}
                      className="mt-0.5 shrink-0"
                    />

                    <span>{statusMsg.text}</span>
                  </div>
                )}

                {/* BUTTONS */}
                <div className="flex flex-col-reverse gap-3 border-t border-white/[0.07] pt-5 sm:flex-row">

                  <button
                    type="button"
                    onClick={handleReset}
                    disabled={loading}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.025] px-5 py-3.5 text-xs font-bold text-slate-300 transition hover:border-violet-300/30 hover:bg-white/[0.05] hover:text-white disabled:opacity-40"
                  >
                    <RotateCcw size={15} />
                    Reset Fields
                  </button>

                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 to-violet-400 px-5 py-3.5 text-xs font-extrabold uppercase tracking-[0.12em] text-white shadow-[0_8px_25px_rgba(139,92,246,0.20)] transition hover:from-violet-400 hover:to-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {loading ? (
                      <>
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                        Sending Ticket...
                      </>
                    ) : (
                      <>
                        <Send size={15} />
                        Submit Support Ticket
                      </>
                    )}
                  </button>

                </div>

              </div>

              <div className="h-1 w-full bg-gradient-to-r from-violet-500 via-cyan-400/70 to-transparent" />

            </form>
          </section>

          {/* =================================================
              SUPPORT HISTORY
          ================================================= */}
          <section className="min-w-0">

            <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">

              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-violet-300">
                  Ticket Records
                </p>

                <h2 className="mt-1 text-xl font-extrabold text-white sm:text-2xl">
                  Support History
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Track your submitted requests and admin replies.
                </p>
              </div>

              <button
                type="button"
                onClick={fetchMessages}
                disabled={fetching}
                className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-white/10 bg-[#191b2c] px-4 py-2.5 text-xs font-bold text-slate-300 transition hover:border-cyan-400/30 hover:text-cyan-300 disabled:opacity-50 sm:self-auto"
              >
                <RefreshCw
                  size={14}
                  className={fetching ? "animate-spin" : ""}
                />
                Refresh
              </button>

            </div>

            {/* FILTER TABS */}
            <div className="mb-4 flex flex-wrap gap-1.5 rounded-2xl border border-white/[0.08] bg-[#151827] p-1.5">

              {[
                ["all", "All Tickets"],
                ["pending", "Pending"],
                ["resolved", "Resolved"],
                ["rejected", "Rejected"]
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setHistoryFilter(value)}
                  className={`flex-1 rounded-xl px-3 py-2.5 text-[9px] font-extrabold uppercase tracking-wider transition sm:text-[10px] ${
                    historyFilter === value
                      ? "bg-gradient-to-r from-violet-500/20 to-cyan-500/10 text-violet-200 shadow-sm"
                      : "text-slate-500 hover:bg-white/[0.04] hover:text-white"
                  }`}
                >
                  {label}
                </button>
              ))}

            </div>

            {/* HISTORY CONTAINER */}
            <div className="max-h-[900px] space-y-3 overflow-y-auto pr-1">

              {fetching ? (

                <div className="flex min-h-[260px] flex-col items-center justify-center rounded-[22px] border border-white/[0.08] bg-[#151827] text-center">

                  <div className="h-9 w-9 animate-spin rounded-full border-2 border-violet-300/20 border-t-violet-300" />

                  <p className="mt-4 text-sm font-semibold text-violet-200">
                    Loading Support History
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    Please wait...
                  </p>

                </div>

              ) : filteredMessages.length === 0 ? (

                <div className="flex min-h-[260px] flex-col items-center justify-center rounded-[22px] border border-dashed border-white/[0.12] bg-[#151827]/70 px-5 text-center">

                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-violet-400/15 bg-violet-400/[0.07] text-violet-300">
                    <MessageSquareText size={26} />
                  </div>

                  <h3 className="mt-4 text-sm font-bold text-white">
                    No Support Tickets Found
                  </h3>

                  <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">
                    Your submitted support requests will appear here. Create a new ticket if you need assistance.
                  </p>

                </div>

              ) : (

                filteredMessages.map((ticket) => {
                  const meta = statusMeta(ticket.status);
                  const StatusIcon = meta.Icon;

                  return (
                    <article
                      key={ticket._id}
                      className="overflow-hidden rounded-[20px] border border-white/[0.08] bg-gradient-to-br from-[#191b2c] to-[#121522] transition hover:border-violet-400/25"
                    >

                      {/* TICKET HEADER */}
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3.5">

                        <div className="flex items-center gap-2.5">

                          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-violet-400/15 bg-violet-400/[0.08] text-violet-300">
                            <Ticket size={16} />
                          </div>

                          <div>
                            <p className="text-[9px] font-bold uppercase tracking-wider text-slate-500">
                              Ticket ID
                            </p>

                            <p className="mt-0.5 font-mono text-xs font-bold text-slate-200">
                              {ticket._id
                                ? String(ticket._id).slice(-8).toUpperCase()
                                : "SUPPORT"}
                            </p>
                          </div>

                        </div>

                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[9px] font-extrabold uppercase tracking-wider ${meta.style}`}
                        >
                          <StatusIcon size={12} />
                          {meta.label}
                        </span>

                      </div>

                      {/* TICKET BODY */}
                      <div className="p-4 sm:p-5">

                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">

                          <p className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-cyan-300">
                            Your Message
                          </p>

                          <p className="text-[10px] text-slate-500">
                            {formatDate(ticket.createdAt)}
                          </p>

                        </div>

                        <div className="rounded-xl border border-white/[0.06] bg-[#0e1120]/70 p-3.5">
                          <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-300">
                            {ticket.message}
                          </p>
                        </div>

                        {/* ADMIN REPLY */}
                        {ticket.adminReply && (
                          <div className="mt-4 overflow-hidden rounded-xl border border-cyan-400/15 bg-cyan-400/[0.045]">

                            <div className="flex items-center gap-2 border-b border-cyan-400/10 px-3.5 py-3">

                              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-400/10 text-cyan-300">
                                <ShieldCheck size={15} />
                              </div>

                              <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-cyan-200">
                                Support Team Reply
                              </span>

                              <ArrowUpRight
                                size={14}
                                className="ml-auto text-cyan-300/60"
                              />

                            </div>

                            <div className="p-3.5">
                              <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-300">
                                {ticket.adminReply}
                              </p>
                            </div>

                          </div>
                        )}

                        {!ticket.adminReply && (
                          <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-300/10 bg-amber-300/[0.04] px-3.5 py-3">
                            <Clock3
                              size={14}
                              className="shrink-0 text-amber-300"
                            />

                            <p className="text-[10px] font-medium text-amber-200/80">
                              Waiting for support team response.
                            </p>
                          </div>
                        )}

                      </div>

                    </article>
                  );
                })

              )}

            </div>

            {/* HISTORY FOOTER */}
            {!fetching && userMessages.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-[#151827] px-4 py-3">

                <p className="text-[10px] font-semibold text-slate-400">
                  Showing {filteredMessages.length} of {userMessages.length} tickets
                </p>

                <p className="inline-flex items-center gap-1.5 text-[10px] font-bold text-emerald-300">
                  <CheckCircle2 size={12} />
                  Support Records
                </p>

              </div>
            )}

          </section>

        </div>

      </div>

      {/* =================================================
          SUCCESS MODAL
      ================================================= */}
      {submittedMessage && (
        <SuccessModal
          isOpen={showModal}
          onClose={() => setShowModal(false)}
          customTitle="Ticket Generated"
          customMessage="We've received your message. Our support team will review it and get back to you shortly."
        />
      )}

    </main>
  );
};

export default Support;
