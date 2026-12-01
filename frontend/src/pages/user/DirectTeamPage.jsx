import React, { useEffect, useMemo, useState } from "react";
import api from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import {
  Users,
  UserRoundCheck,
  UserRoundX,
  Search,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  RefreshCw,
  Phone,
  UserRound,
  UserPlus,
} from "lucide-react";

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatAmount = (amount) => {
  const value = Number(amount);
  return `$${(Number.isFinite(value) ? value : 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

const SummaryCard = ({ icon: Icon, label, value, detail, tone = "violet" }) => {
  const tones = {
    violet: {
      shell: "border-violet-300/15 bg-violet-300/[0.055]",
      icon: "border-violet-300/20 bg-violet-300/10 text-violet-200",
      value: "text-violet-100",
    },
    cyan: {
      shell: "border-cyan-300/15 bg-cyan-300/[0.045]",
      icon: "border-cyan-300/20 bg-cyan-300/10 text-cyan-200",
      value: "text-cyan-100",
    },
    slate: {
      shell: "border-white/[0.09] bg-white/[0.035]",
      icon: "border-white/10 bg-white/[0.06] text-slate-300",
      value: "text-white",
    },
  };
  const style = tones[tone] || tones.violet;

  return (
    <div className={`relative overflow-hidden rounded-2xl border p-4 sm:p-5 ${style.shell}`}>
      <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/[0.035] blur-2xl" />
      <div className="relative flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-slate-400">{label}</p>
          <p className={`mt-2 text-3xl font-bold tabular-nums ${style.value}`}>{value}</p>
          <p className="mt-1 text-[11px] text-slate-500">{detail}</p>
        </div>
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${style.icon}`}>
          <Icon size={20} strokeWidth={1.9} />
        </span>
      </div>
    </div>
  );
};

const StatusBadge = ({ active }) => (
  <span
    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.13em] ${
      active
        ? "border-emerald-300/20 bg-emerald-300/[0.08] text-emerald-300"
        : "border-amber-300/20 bg-amber-300/[0.07] text-amber-200"
    }`}
  >
    <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-emerald-300" : "bg-amber-200"}`} />
    {active ? "Active" : "Inactive"}
  </span>
);

const DirectTeamPage = () => {
  const { user } = useAuth();
  const [team, setTeam] = useState([]);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [entriesPerPage, setEntriesPerPage] = useState(10);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDirectTeam = async () => {
    if (!user?.userId) {
      setTeam([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");
      const res = await api.get(
        `/user/direct-team/${encodeURIComponent(user.userId)}?t=${Date.now()}`
      );
      const teamData = Array.isArray(res.data?.team) ? res.data.team : [];
      setTeam(teamData);
    } catch (err) {
      console.error("Error fetching direct team:", err);
      setTeam([]);
      setError("Unable to load your direct team. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;

    const loadTeam = async () => {
      if (!user?.userId) {
        if (isMounted) {
          setTeam([]);
          setLoading(false);
        }
        return;
      }

      try {
        if (isMounted) {
          setLoading(true);
          setError("");
        }
        const res = await api.get(
          `/user/direct-team/${encodeURIComponent(user.userId)}?t=${Date.now()}`
        );
        const teamData = Array.isArray(res.data?.team) ? res.data.team : [];
        if (isMounted) setTeam(teamData);
      } catch (err) {
        console.error("Error fetching direct team:", err);
        if (isMounted) {
          setTeam([]);
          setError("Unable to load your direct team. Please try again.");
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadTeam();
    return () => {
      isMounted = false;
    };
  }, [user?.userId]);

  const isMemberActive = (member) =>
    member.activationStatus
      ? member.activationStatus === "Active"
      : Number(member.topUpAmount || 0) > 0 ||
        Number(member.autoCompoundAmount || 0) > 0;

  const getMemberAmount = (member) =>
    Number(member.topUpAmount || 0) + Number(member.autoCompoundAmount || 0);

  const activeCount = useMemo(
    () => team.filter((member) => isMemberActive(member)).length,
    [team]
  );
  const inactiveCount = team.length - activeCount;

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return team;
    return team.filter((member) =>
      [member.userId, member.name, member.mobile].some((value) =>
        String(value ?? "").toLowerCase().includes(term)
      )
    );
  }, [team, search]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, entriesPerPage]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / entriesPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const indexOfFirst = (safePage - 1) * entriesPerPage;
  const indexOfLast = Math.min(indexOfFirst + entriesPerPage, filtered.length);
  const currentItems = filtered.slice(indexOfFirst, indexOfLast);

  useEffect(() => {
    if (currentPage !== safePage) setCurrentPage(safePage);
  }, [currentPage, safePage]);

  const pageNumbers = [];
  const startPage = Math.max(1, safePage - 2);
  const endPage = Math.min(totalPages, startPage + 4);
  for (let page = Math.max(1, endPage - 4); page <= endPage; page += 1) {
    pageNumbers.push(page);
  }

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-[#080914] px-3 pb-10 pt-5 font-sans text-white sm:px-5 sm:pt-7 lg:px-8">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 top-24 h-96 w-96 rounded-full bg-violet-600/[0.09] blur-[125px]" />
        <div className="absolute -right-40 top-[38%] h-[30rem] w-[30rem] rounded-full bg-cyan-500/[0.065] blur-[135px]" />
      </div>

      <div className="relative mx-auto w-full max-w-7xl">
        {/* Compact heading instead of a large hero panel */}
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-violet-300/20 bg-violet-300/[0.09] text-violet-200">
              <Users size={21} />
            </span>
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-cyan-300/75">Your network</p>
              <h1 className="mt-0.5 text-xl font-bold tracking-tight text-white sm:text-2xl">Direct Team</h1>
              <p className="mt-1 text-[11px] text-slate-400">Your personally referred members</p>
            </div>
          </div>
          <button
            type="button"
            onClick={fetchDirectTeam}
            disabled={loading}
            className="inline-flex min-h-10 items-center justify-center gap-2 self-start rounded-xl border border-white/10 bg-white/[0.04] px-4 text-xs font-semibold text-slate-200 transition hover:border-cyan-300/25 hover:bg-cyan-300/[0.07] hover:text-cyan-100 disabled:cursor-not-allowed disabled:opacity-50 sm:self-center"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>

        <section className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <SummaryCard
            icon={Users}
            label="Total direct team"
            value={team.length.toLocaleString("en-IN")}
            detail="All personally referred members"
            tone="violet"
          />
          <SummaryCard
            icon={UserRoundCheck}
            label="Active members"
            value={activeCount.toLocaleString("en-IN")}
            detail="Members with an active package/top-up"
            tone="cyan"
          />
          <SummaryCard
            icon={UserRoundX}
            label="Inactive members"
            value={inactiveCount.toLocaleString("en-IN")}
            detail="Members not yet activated"
            tone="slate"
          />
        </section>

        <section className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0e1120]/95 shadow-[0_22px_60px_rgba(0,0,0,.24)]">
          <div className="flex flex-col gap-3 border-b border-white/[0.07] p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-300/15 bg-violet-300/[0.08] text-violet-200">
                <UserPlus size={18} />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-white">Member Directory</h2>
                <p className="mt-0.5 text-[10px] text-slate-500">Search and review your direct referrals</p>
              </div>
            </div>

            <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center lg:w-auto">
              <label className="flex items-center gap-2 text-[10px] text-slate-500">
                <span className="whitespace-nowrap">Rows</span>
                <select
                  value={entriesPerPage}
                  onChange={(event) => setEntriesPerPage(Number(event.target.value))}
                  className="h-10 rounded-xl border border-white/10 bg-[#090b16] px-3 text-xs font-semibold text-slate-200 outline-none focus:border-violet-300/35"
                >
                  {[10, 25, 50, 100].map((value) => (
                    <option key={value} value={value}>{value} rows</option>
                  ))}
                </select>
              </label>
              <label className="relative block min-w-0 sm:w-72">
                <span className="sr-only">Search direct team</span>
                <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search ID, name or mobile..."
                  className="h-10 w-full rounded-xl border border-white/10 bg-[#090b16] pl-10 pr-3 text-xs text-white outline-none transition placeholder:text-slate-600 focus:border-violet-300/40 focus:ring-2 focus:ring-violet-400/10"
                />
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.055] bg-black/10 px-4 py-3 sm:px-5">
            <p className="text-[10px] text-slate-500">
              Showing <span className="font-semibold text-slate-200">{filtered.length ? indexOfFirst + 1 : 0}–{indexOfLast}</span> of{" "}
              <span className="font-semibold text-slate-200">{filtered.length}</span> members
            </p>
            <span className="text-[9px] font-semibold uppercase tracking-[0.14em] text-cyan-300/70">
              {activeCount.toLocaleString("en-IN")} active · {inactiveCount.toLocaleString("en-IN")} inactive
            </span>
          </div>

          {error && (
            <div className="m-4 rounded-xl border border-rose-300/15 bg-rose-400/[0.07] px-4 py-3 text-xs text-rose-200 sm:m-5">
              {error}
            </div>
          )}

          {/* Desktop table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[850px] border-collapse text-left">
              <thead>
                <tr className="border-b border-white/[0.07] bg-white/[0.025] text-[9px] font-bold uppercase tracking-[0.16em] text-slate-500">
                  <th className="px-5 py-4">#</th>
                  <th className="px-5 py-4">Member ID</th>
                  <th className="px-5 py-4">Name</th>
                  <th className="px-5 py-4">Mobile</th>
                  <th className="px-5 py-4">Amount</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Activation date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.055]">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-16 text-center">
                      <span className="mx-auto mb-3 block h-7 w-7 animate-spin rounded-full border-2 border-violet-300/20 border-t-cyan-300" />
                      <span className="text-xs text-slate-400">Loading direct team...</span>
                    </td>
                  </tr>
                ) : currentItems.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-16 text-center">
                      <Users size={24} className="mx-auto mb-3 text-slate-600" />
                      <p className="text-sm font-semibold text-slate-300">No matching members found</p>
                      <p className="mt-1 text-xs text-slate-500">Try another search term.</p>
                    </td>
                  </tr>
                ) : currentItems.map((member, index) => {
                  const active = isMemberActive(member);
                  return (
                    <tr key={member._id || member.userId || index} className="transition-colors hover:bg-violet-300/[0.025]">
                      <td className="px-5 py-4 text-xs tabular-nums text-slate-600">{indexOfFirst + index + 1}</td>
                      <td className="px-5 py-4 font-mono text-xs font-semibold text-violet-100">{member.userId || "—"}</td>
                      <td className="px-5 py-4 text-xs font-medium text-slate-200">{member.name || "—"}</td>
                      <td className="px-5 py-4">
                        {member.mobile ? (
                          <div className="flex items-center gap-2.5">
                            <span className="text-xs text-slate-300">{member.mobile}</span>
                            <a
                              href={`tel:${member.mobile}`}
                              title={`Call ${member.mobile}`}
                              aria-label={`Call ${member.mobile}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-300/20 bg-emerald-300/[0.07] text-emerald-300 transition hover:bg-emerald-300/[0.14]"
                            >
                              <Phone size={14} />
                            </a>
                          </div>
                        ) : <span className="text-xs text-slate-600">—</span>}
                      </td>
                      <td className="px-5 py-4 text-xs font-semibold tabular-nums text-cyan-200">
                        {formatAmount(active ? getMemberAmount(member) : 0)}
                      </td>
                      <td className="px-5 py-4"><StatusBadge active={active} /></td>
                      <td className="px-5 py-4 text-xs text-slate-400">{active ? formatDate(member.createdAt) : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile member cards */}
          <div className="grid grid-cols-1 gap-3 p-3 md:hidden sm:grid-cols-2 sm:p-4">
            {loading ? (
              <div className="col-span-full py-14 text-center">
                <span className="mx-auto mb-3 block h-7 w-7 animate-spin rounded-full border-2 border-violet-300/20 border-t-cyan-300" />
                <span className="text-xs text-slate-400">Loading direct team...</span>
              </div>
            ) : currentItems.length === 0 ? (
              <div className="col-span-full rounded-xl border border-white/[0.06] bg-black/10 px-4 py-12 text-center">
                <Users size={24} className="mx-auto mb-3 text-slate-600" />
                <p className="text-sm font-semibold text-slate-300">No matching members found</p>
                <p className="mt-1 text-xs text-slate-500">Try another search term.</p>
              </div>
            ) : currentItems.map((member, index) => {
              const active = isMemberActive(member);
              return (
                <article key={member._id || member.userId || index} className="rounded-xl border border-white/[0.08] bg-gradient-to-br from-white/[0.045] to-white/[0.015] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,.035)]">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-violet-300/15 bg-violet-300/[0.08] text-violet-200">
                        <UserRound size={18} />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-white">{member.name || "Unnamed member"}</p>
                        <p className="mt-1 truncate font-mono text-[10px] text-violet-200/80">{member.userId || "—"}</p>
                      </div>
                    </div>
                    <StatusBadge active={active} />
                  </div>
                  <div className="my-4 h-px bg-white/[0.06]" />
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-500">Package amount</p>
                      <p className="mt-1 text-sm font-semibold tabular-nums text-cyan-200">{formatAmount(active ? getMemberAmount(member) : 0)}</p>
                    </div>
                    <div>
                      <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-500">Activation date</p>
                      <p className="mt-1 text-xs text-slate-300">{active ? formatDate(member.createdAt) || "—" : "—"}</p>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/[0.06] pt-3">
                    <div className="min-w-0">
                      <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-500">Mobile</p>
                      <p className="mt-1 truncate text-xs text-slate-300">{member.mobile || "—"}</p>
                    </div>
                    {member.mobile && (
                      <a
                        href={`tel:${member.mobile}`}
                        aria-label={`Call ${member.mobile}`}
                        className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-emerald-300/20 bg-emerald-300/[0.07] px-3 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-300/[0.14]"
                      >
                        <Phone size={14} /> Call
                      </a>
                    )}
                  </div>
                  <p className="mt-3 text-right text-[9px] tabular-nums text-slate-600">#{indexOfFirst + index + 1}</p>
                </article>
              );
            })}
          </div>

          {/* Pagination */}
          {!loading && filtered.length > 0 && (
            <footer className="flex flex-col gap-3 border-t border-white/[0.07] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <p className="text-[10px] text-slate-500">
                Showing <span className="font-semibold text-slate-200">{indexOfFirst + 1}–{indexOfLast}</span> of{" "}
                <span className="font-semibold text-slate-200">{filtered.length}</span> members
              </p>
              <div className="flex flex-wrap items-center justify-between gap-1.5 sm:justify-end">
                <button
                  type="button"
                  onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                  disabled={safePage === 1}
                  className="inline-flex h-9 items-center gap-1 rounded-lg border border-white/10 px-3 text-[10px] font-semibold text-slate-300 transition hover:border-violet-300/30 hover:bg-violet-300/[0.06] disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <ChevronLeft size={14} /> Previous
                </button>
                {pageNumbers.map((page, index) => (
                  <React.Fragment key={page}>
                    {index > 0 && page - pageNumbers[index - 1] > 1 && (
                      <span className="px-1 text-xs text-slate-600">…</span>
                    )}
                    <button
                      type="button"
                      onClick={() => setCurrentPage(page)}
                      aria-current={safePage === page ? "page" : undefined}
                      className={`h-9 min-w-9 rounded-lg border px-2 text-[10px] font-bold transition ${
                        safePage === page
                          ? "border-violet-300/30 bg-violet-300/10 text-violet-100"
                          : "border-white/[0.07] text-slate-400 hover:border-cyan-300/25 hover:text-cyan-100"
                      }`}
                    >
                      {page}
                    </button>
                  </React.Fragment>
                ))}
                <button
                  type="button"
                  onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                  disabled={safePage === totalPages}
                  className="inline-flex h-9 items-center gap-1 rounded-lg border border-white/10 px-3 text-[10px] font-semibold text-slate-300 transition hover:border-cyan-300/30 hover:bg-cyan-300/[0.06] disabled:cursor-not-allowed disabled:opacity-30"
                >
                  Next <ChevronRight size={14} />
                </button>
              </div>
            </footer>
          )}
        </section>
      </div>
    </main>
  );
};

export default DirectTeamPage;
