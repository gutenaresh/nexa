import React, { useCallback, useEffect, useMemo, useState } from "react";
import api from "../../api/axios";
import useAuth from "../../hooks/useAuth";
import {
  Users,
  UserRoundCheck,
  Search,
  CalendarDays,
  Globe2,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  RefreshCw,
  Layers3,
  CircleUserRound,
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

const StatCard = ({ icon: Icon, label, value, detail, tone = "violet" }) => {
  const toneClasses =
    tone === "cyan"
      ? {
          icon: "border-cyan-300/20 bg-cyan-300/10 text-cyan-200",
          glow: "bg-cyan-400/[0.07]",
          value: "text-cyan-100",
        }
      : {
          icon: "border-violet-300/20 bg-violet-300/10 text-violet-200",
          glow: "bg-violet-400/[0.08]",
          value: "text-violet-100",
        };

  return (
    <article className="group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#101827] p-4 shadow-[0_14px_38px_rgba(0,0,0,0.22)] transition duration-300 hover:-translate-y-0.5 hover:border-violet-300/20 sm:p-5">
      <div
        className={`pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full blur-3xl ${toneClasses.glow}`}
      />
      <div className="relative flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
            {label}
          </p>
          <p className={`mt-2 text-3xl font-semibold tabular-nums ${toneClasses.value}`}>
            {value}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">{detail}</p>
        </div>
        <span
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${toneClasses.icon}`}
        >
          <Icon size={20} strokeWidth={1.8} />
        </span>
      </div>
    </article>
  );
};

const AllTeamPage = () => {
  const { user } = useAuth();
  const [team, setTeam] = useState([]);
  const [search, setSearch] = useState("");
  const [entriesPerPage, setEntriesPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [sortConfig, setSortConfig] = useState({
    key: "createdAt",
    direction: "desc",
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAllTeam = useCallback(async () => {
    if (!user?.userId) {
      setTeam([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError("");
    try {
      const res = await api.get(
        `/user/all-team/${user.userId}?t=${new Date().getTime()}`
      );
      // Keep every member returned by the backend; do not hide records by level.
      const teamData = Array.isArray(res.data?.team) ? res.data.team : [];
      setTeam(teamData);
    } catch (err) {
      console.error("Error fetching all team:", err);
      setError("We couldn't load your team right now. Please try again.");
      setTeam([]);
    } finally {
      setIsLoading(false);
    }
  }, [user?.userId]);

  useEffect(() => {
    fetchAllTeam();
  }, [fetchAllTeam]);

  const stats = useMemo(
    () => ({
      totalTeam: team.length,
      activeTeam: team.filter((member) => Number(member.topUpAmount) > 0).length,
    }),
    [team]
  );

  const sortedAndFilteredTeam = useMemo(() => {
    const term = search.trim().toLowerCase();
    const filtered = team.filter(
      (member) =>
        String(member.userId || "").toLowerCase().includes(term) ||
        String(member.name || "").toLowerCase().includes(term) ||
        String(member.country || "").toLowerCase().includes(term) ||
        String(member.level ?? "").toLowerCase().includes(term)
    );

    return [...filtered].sort((a, b) => {
      const key = sortConfig.key;
      if (!key) return 0;

      let aValue = a[key] ?? "";
      let bValue = b[key] ?? "";

      if (key === "createdAt") {
        aValue = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        bValue = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      } else if (key === "level") {
        aValue = Number(aValue) || 0;
        bValue = Number(bValue) || 0;
      } else {
        aValue = String(aValue).toLowerCase();
        bValue = String(bValue).toLowerCase();
      }

      if (aValue < bValue) return sortConfig.direction === "asc" ? -1 : 1;
      if (aValue > bValue) return sortConfig.direction === "asc" ? 1 : -1;
      return 0;
    });
  }, [team, search, sortConfig]);

  const totalPages = Math.max(
    1,
    Math.ceil(sortedAndFilteredTeam.length / entriesPerPage)
  );
  const safePage = Math.min(currentPage, totalPages);
  const indexOfFirst = (safePage - 1) * entriesPerPage;
  const indexOfLast = indexOfFirst + entriesPerPage;
  const currentItems = sortedAndFilteredTeam.slice(indexOfFirst, indexOfLast);

  useEffect(() => {
    if (currentPage !== safePage) setCurrentPage(safePage);
  }, [currentPage, safePage]);

  const handleSort = (key) => {
    if (!key) return;
    setSortConfig((current) => ({
      key,
      direction:
        current.key === key && current.direction === "asc" ? "desc" : "asc",
    }));
  };

  const SortIcon = ({ column }) => {
    if (sortConfig.key !== column) {
      return <ArrowUpDown size={12} className="opacity-35" />;
    }
    return sortConfig.direction === "asc" ? (
      <ArrowUp size={12} className="text-cyan-200" />
    ) : (
      <ArrowDown size={12} className="text-cyan-200" />
    );
  };

  const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (page) =>
      page === 1 || page === totalPages || Math.abs(page - safePage) <= 1
  );

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#080d17] px-3 pb-10 pt-4 font-sans text-slate-100 sm:px-5 sm:pt-5 md:px-8">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 top-16 h-96 w-96 rounded-full bg-violet-600/[0.10] blur-[120px]" />
        <div className="absolute -right-40 top-[38%] h-[30rem] w-[30rem] rounded-full bg-cyan-500/[0.07] blur-[130px]" />
      </div>

      <div className="relative mx-auto max-w-[1450px]">
        {/* Compact summary: the old hero/intro section has been removed. */}
        <section className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <StatCard
            icon={Users}
            label="Total team members"
            value={stats.totalTeam.toLocaleString("en-IN")}
            detail="Members across all levels"
            tone="violet"
          />
          <StatCard
            icon={UserRoundCheck}
            label="Active members"
            value={stats.activeTeam.toLocaleString("en-IN")}
            detail="Members with a top-up amount"
            tone="cyan"
          />
        </section>

        <section className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0e1725]/95 shadow-[0_22px_65px_rgba(0,0,0,0.32)] backdrop-blur-xl">
          <div className="border-b border-white/[0.07] p-4 sm:p-5">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-300/20 bg-violet-300/10 text-violet-200">
                  <Layers3 size={18} />
                </div>
                <div>
                  <h1 className="text-base font-semibold tracking-tight text-white sm:text-lg">
                    Team directory
                  </h1>
                  <p className="mt-0.5 text-[10px] text-slate-500 sm:text-xs">
                    Browse, search and sort your members
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <label className="flex items-center gap-2 text-[10px] text-slate-500">
                  <span className="whitespace-nowrap">Rows per page</span>
                  <select
                    value={entriesPerPage}
                    onChange={(event) => {
                      setEntriesPerPage(Number(event.target.value));
                      setCurrentPage(1);
                    }}
                    className="h-10 rounded-xl border border-white/10 bg-[#111c2c] px-3 text-xs font-semibold text-cyan-100 outline-none transition focus:border-cyan-300/40"
                  >
                    {[10, 25, 50, 100, 250, 500].map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="relative min-w-0 sm:w-[270px]">
                  <Search
                    size={15}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                  />
                  <input
                    type="text"
                    value={search}
                    onChange={(event) => {
                      setSearch(event.target.value);
                      setCurrentPage(1);
                    }}
                    placeholder="Search ID, name, country, level..."
                    className="h-10 w-full rounded-xl border border-white/10 bg-[#0a1220] pl-10 pr-3 text-xs text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-300/40"
                  />
                </div>

                <button
                  type="button"
                  onClick={fetchAllTeam}
                  disabled={isLoading}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-violet-300/20 bg-violet-300/[0.08] px-4 text-[11px] font-semibold text-violet-100 transition hover:border-cyan-300/30 hover:bg-cyan-300/[0.08] hover:text-cyan-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <RefreshCw
                    size={14}
                    className={isLoading ? "animate-spin" : ""}
                  />
                  Refresh
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.055] bg-black/10 px-4 py-3 sm:px-5">
            <p className="text-[10px] text-slate-500">
              Showing{" "}
              <span className="font-semibold text-slate-200">
                {sortedAndFilteredTeam.length ? indexOfFirst + 1 : 0}–
                {Math.min(indexOfLast, sortedAndFilteredTeam.length)}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-slate-200">
                {sortedAndFilteredTeam.length}
              </span>{" "}
              members
            </p>
            <span className="inline-flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-cyan-200/70">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_9px_rgba(52,211,153,.55)]" />
              Account data
            </span>
          </div>

          {error && (
            <div className="m-4 rounded-xl border border-rose-300/15 bg-rose-400/[0.07] p-4 text-xs text-rose-200 sm:m-5">
              {error}
            </div>
          )}

          {/* Desktop table */}
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full min-w-[780px] border-collapse text-left">
              <thead>
                <tr className="border-b border-white/[0.07] bg-white/[0.025]">
                  {[
                    { label: "No.", key: null, width: "w-20" },
                    { label: "Joining date", key: "createdAt" },
                    { label: "Level", key: "level" },
                    { label: "Member ID", key: "userId" },
                    { label: "Member name", key: "name" },
                    { label: "Country", key: "country" },
                  ].map((column) => (
                    <th
                      key={column.label}
                      className={`px-5 py-4 text-[9px] font-bold uppercase tracking-[0.16em] text-cyan-100/60 ${column.width || ""}`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSort(column.key)}
                        disabled={!column.key}
                        className={`inline-flex items-center gap-2 ${column.key ? "transition hover:text-cyan-100" : "cursor-default"}`}
                      >
                        {column.label}
                        {column.key && <SortIcon column={column.key} />}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan="6" className="px-5 py-16 text-center text-xs text-cyan-100/70">
                      <span className="mx-auto mb-3 block h-7 w-7 animate-spin rounded-full border-2 border-cyan-200/20 border-t-cyan-200" />
                      Loading your team...
                    </td>
                  </tr>
                ) : currentItems.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="px-5 py-16 text-center">
                      <Users size={27} className="mx-auto mb-3 text-slate-600" />
                      <p className="text-sm font-medium text-slate-300">
                        No team members found
                      </p>
                      <p className="mt-1 text-[10px] text-slate-500">
                        Try another search term.
                      </p>
                    </td>
                  </tr>
                ) : (
                  currentItems.map((member, index) => (
                    <tr
                      key={member._id || member.userId || index}
                      className="border-b border-white/[0.045] transition hover:bg-violet-300/[0.035]"
                    >
                      <td className="px-5 py-4 text-xs tabular-nums text-slate-600">
                        {indexOfFirst + index + 1}
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-400">
                        <span className="inline-flex items-center gap-2">
                          <CalendarDays size={13} className="text-cyan-300/70" />
                          {formatDate(member.createdAt)}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <span className="inline-flex rounded-lg border border-violet-300/20 bg-violet-300/[0.08] px-2.5 py-1 text-[10px] font-bold tracking-wide text-violet-100">
                          LEVEL {member.level}
                        </span>
                      </td>
                      <td className="px-5 py-4 font-mono text-xs font-semibold text-slate-200">
                        {member.userId || "—"}
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-300">
                        {member.name || "—"}
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-400">
                        <span className="inline-flex items-center gap-2">
                          <Globe2 size={13} className="text-cyan-300/60" />
                          {member.country || "—"}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile and tablet member cards */}
          <div className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2 sm:p-4 lg:hidden">
            {isLoading ? (
              <div className="col-span-full py-14 text-center text-xs text-cyan-100/70">
                <span className="mx-auto mb-3 block h-7 w-7 animate-spin rounded-full border-2 border-cyan-200/20 border-t-cyan-200" />
                Loading your team...
              </div>
            ) : currentItems.length === 0 ? (
              <div className="col-span-full rounded-xl border border-white/[0.07] bg-black/10 px-4 py-12 text-center">
                <Users size={27} className="mx-auto mb-3 text-slate-600" />
                <p className="text-sm font-medium text-slate-300">
                  No team members found
                </p>
                <p className="mt-1 text-[10px] text-slate-500">
                  Try another search term.
                </p>
              </div>
            ) : (
              currentItems.map((member, index) => (
                <article
                  key={member._id || member.userId || index}
                  className="relative overflow-hidden rounded-xl border border-white/[0.08] bg-[#111c2b] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.035)]"
                >
                  <div className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full border border-cyan-300/[0.07]" />
                  <div className="relative flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-violet-300/20 bg-violet-300/[0.09] text-violet-100">
                        <CircleUserRound size={19} />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-white">
                          {member.name || "Unnamed member"}
                        </p>
                        <p className="mt-1 truncate font-mono text-[10px] text-cyan-100/65">
                          {member.userId || "—"}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-lg border border-violet-300/20 bg-violet-300/[0.08] px-2 py-1 text-[9px] font-bold text-violet-100">
                      L-{member.level}
                    </span>
                  </div>
                  <div className="relative mt-4 grid grid-cols-2 gap-3 border-t border-white/[0.07] pt-3">
                    <div>
                      <p className="text-[8px] font-bold uppercase tracking-[0.15em] text-slate-500">
                        Joining date
                      </p>
                      <p className="mt-1.5 flex items-center gap-1.5 text-[10px] text-slate-300">
                        <CalendarDays size={12} className="text-cyan-300/70" />
                        {formatDate(member.createdAt)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[8px] font-bold uppercase tracking-[0.15em] text-slate-500">
                        Country
                      </p>
                      <p className="mt-1.5 flex items-center gap-1.5 truncate text-[10px] text-slate-300">
                        <Globe2 size={12} className="text-cyan-300/70" />
                        {member.country || "—"}
                      </p>
                    </div>
                  </div>
                  <p className="absolute bottom-3 right-4 text-[8px] tabular-nums text-slate-600">
                    #{indexOfFirst + index + 1}
                  </p>
                </article>
              ))
            )}
          </div>

          {/* Pagination */}
          {!isLoading && sortedAndFilteredTeam.length > 0 && (
            <div className="flex flex-col gap-3 border-t border-white/[0.07] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <p className="text-[10px] text-slate-500">
                Page <span className="font-semibold text-slate-200">{safePage}</span> of{" "}
                <span className="font-semibold text-slate-200">{totalPages}</span>
              </p>
              <div className="flex items-center justify-between gap-2 sm:justify-end">
                <button
                  type="button"
                  onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                  disabled={safePage === 1}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.035] px-3 text-[10px] font-semibold text-slate-300 transition hover:border-cyan-300/25 hover:text-cyan-100 disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ChevronLeft size={14} /> Previous
                </button>

                <div className="flex items-center gap-1">
                  {pageNumbers.map((page, index) => (
                    <React.Fragment key={page}>
                      {index > 0 && page - pageNumbers[index - 1] > 1 && (
                        <span className="px-1 text-[10px] text-slate-600">…</span>
                      )}
                      <button
                        type="button"
                        onClick={() => setCurrentPage(page)}
                        aria-current={safePage === page ? "page" : undefined}
                        className={`h-9 min-w-9 rounded-lg border px-2 text-[10px] font-bold transition ${
                          safePage === page
                            ? "border-cyan-300/35 bg-cyan-300/10 text-cyan-100"
                            : "border-white/[0.07] bg-white/[0.025] text-slate-500 hover:border-violet-300/25 hover:text-violet-100"
                        }`}
                      >
                        {page}
                      </button>
                    </React.Fragment>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                  disabled={safePage === totalPages}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.035] px-3 text-[10px] font-semibold text-slate-300 transition hover:border-cyan-300/25 hover:text-cyan-100 disabled:cursor-not-allowed disabled:opacity-35"
                >
                  Next <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
};

export default AllTeamPage;
