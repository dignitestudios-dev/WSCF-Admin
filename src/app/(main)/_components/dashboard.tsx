'use client';

import {
  ArrowUpRight,
  Plus,
  Calendar,
  MapPin,
  ChevronRight,
  FileSpreadsheet
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PageTransition } from '@/components/animations/page-transition';
import { Loader2 } from "lucide-react";
import { PieChart, Pie, Cell, Label } from "recharts";
import { ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { useDashboardKPIs } from '@/features/dashboard/hooks/use-dashboard-kpis';
// import { useTournaments } from '@/features/tournaments/hooks/use-tournaments';
// import { Skeleton } from "@/components/ui/skeleton";
import { useTournaments } from '@/features/tournaments/hooks/use-tournaments';
import { Skeleton } from "@/components/ui/skeleton";
import { MasterPlayerFileDownloadButton } from '@/features/players/components/master-player-file-download-button';

const chartConfig = {
  completed: {
    label: "Completed",
    color: "#FFFFFF",
  },
  inProgress: {
    label: "In-Progress",
    color: "#FBBF24",
  },
  upcoming: {
    label: "Upcoming",
    color: "#60A5FA",
  },
} satisfies ChartConfig;

/**
 * A count we do not have is shown as a dash, never as a number.
 *
 * These cards used to fall back to 6420 / 5320 when the request failed, which
 * meant a broken dashboard displayed confident, entirely invented figures with
 * nothing to mark them as fake.
 */
function formatCount(value?: number) {
  return typeof value === 'number' ? value.toLocaleString() : '—';
}

export default function Dashboard() {
  const router = useRouter();
  const { data: kpiData, isLoading: isLoadingKPIs } = useDashboardKPIs();
  const kpis = kpiData?.data;

  const { data: tournamentsData, isLoading: isLoadingTournaments } = useTournaments(1, 10, '', 'upcoming');
  const tournaments = tournamentsData?.data?.tournaments || [];
  const totalUpcoming = tournamentsData?.pagination?.totalItems || 0;

  const totalTournaments = kpis
    ? kpis.tournaments.upcoming + kpis.tournaments.ongoing + kpis.tournaments.completed
    : 0;

  const realSegments = [
    { name: "completed", value: kpis?.tournaments.completed ?? 0, fill: "var(--color-completed)" },
    { name: "inProgress", value: kpis?.tournaments.ongoing ?? 0, fill: "var(--color-inProgress)" },
    { name: "upcoming", value: kpis?.tournaments.upcoming ?? 0, fill: "var(--color-upcoming)" }
  ].filter(d => d.value > 0);

  // With nothing to plot, recharts draws nothing at all and the card comes out
  // as an empty blue rectangle that reads as broken. A single flat grey arc
  // says "no tournaments yet" instead, and the 0 in the middle says the rest.
  const isChartEmpty = realSegments.length === 0;
  const pieData = isChartEmpty
    ? [{ name: "none", value: 1, fill: "rgba(255,255,255,0.18)" }]
    : realSegments;

  return (
    <PageTransition>
      <div className="flex flex-col gap-6 w-full h-full font-sans">

        {/* Top Header Section */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 w-full">
          <h1 className="font-poppins font-semibold sm:text-[44px] text-[28px] sm:leading-[54px] leading-[36px] tracking-[-0.019em] text-[#083F92] m-0">
            Dashboard
          </h1>

          <MasterPlayerFileDownloadButton />

          {/* Actions Button Group */}
          {/* <div className="flex items-center gap-[12px] bg-[#083F92]/10 p-2.5 rounded-[100px] shadow-sm shrink-0 max-w-full overflow-x-auto no-scrollbar">
      
            <button className="flex items-center gap-2 px-4 py-2 bg-transparent text-[#000000] hover:bg-black/5 rounded-[100px] transition-colors focus:outline-none shrink-0">
              <div className="w-[32px] h-[32px] bg-[#083F92] rounded-full flex items-center justify-center text-white">
                <FileSpreadsheet className="w-4 h-4" />
              </div>
              <span className="font-poppins font-medium text-[12px] leading-[20px] tracking-[-0.019em]">
                Already uploaded.File
              </span>
            </button>

      
            <div className="w-[2px] h-6 bg-[#083F92] shrink-0" />

       
            <button className="flex items-center gap-2 px-4 py-2 bg-transparent text-[#000000] hover:bg-black/5 rounded-[100px] transition-colors focus:outline-none shrink-0">
              <div className="w-[32px] h-[32px] bg-[#083F92] rounded-full flex items-center justify-center text-white">
                <Plus className="w-5 h-5" />
              </div>
              <span className="font-poppins font-medium text-[14px] leading-[20px] tracking-[-0.019em]">
                Import Master File
              </span>
            </button>
          </div> */}
        </div>

        {/* Description Subheader */}
        <p className="font-poppins font-light text-[14px] md:text-[16px] leading-[150%] tracking-[-0.019em] text-[#565656] m-0 max-w-[750px]">
          Overview of platform performance, including user activity, revenue insights, memberships, and tournament statistics to help you monitor and manage everything efficiently.
        </p>

        {/* Main Stats and List Layout Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start w-full">

          {/* Left Side: Stats and Gauge Chart */}
          <div className="xl:col-span-6 flex flex-col gap-6 w-full">

            {/* Stats Cards Row */}
            <div className="flex flex-row gap-6 w-full flex-wrap justify-center sm:justify-start lg:flex-nowrap">

              {/* Card 1: Total Users */}
              <div className="w-full sm:w-[236.5px] h-[240px] bg-[#083F92]/10 rounded-[24px] relative shadow-sm group hover:shadow-md transition-all duration-200 shrink-0">
                <span className="absolute left-[16px] top-[16px] font-poppins font-light text-[16px] leading-[24px] tracking-[-0.019em] text-[#000000]/70">
                  Total Users
                </span>
                <button
                  type="button"
                  onClick={() => router.push('/users')}
                  aria-label="View all users"
                  className="absolute right-[8px] top-[8px] w-[42px] h-[42px] bg-[#083F92] text-white rounded-full flex items-center justify-center shadow-md group-hover:scale-105 transition-transform duration-200 hover:bg-[#062f6f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#083F92] cursor-pointer">
                  <ArrowUpRight className="w-5 h-5" />
                </button>

                {isLoadingKPIs ? (
                  <Skeleton className="absolute left-[16px] top-[93px] h-[54px] w-[120px] rounded-lg" />
                ) : (
                  <h2 className="absolute left-[16px] top-[93px] h-[54px] font-poppins font-semibold text-[44px] leading-[54px] tracking-[-0.019em] text-[#083F92] flex items-center">
                    {formatCount(kpis?.totalUsers)}
                  </h2>
                )}

                <span className="absolute left-[16px] top-[204px] font-poppins font-normal text-[12px] leading-[18px] tracking-[-0.02em] text-[#000000]/60">
                  Parent accounts
                </span>

              </div>

              {/* Card 2: Total Members */}
              <div className="w-full sm:w-[236.5px] h-[240px] bg-[#083F92]/10 rounded-[24px] relative shadow-sm group hover:shadow-md transition-all duration-200 shrink-0">
                <span className="absolute left-[16px] top-[16px] font-poppins font-light text-[16px] leading-[24px] tracking-[-0.019em] text-[#000000]/70">
                  Total Members
                </span>
                <button
                  type="button"
                  onClick={() => router.push('/membership')}
                  aria-label="View all members"
                  className="absolute right-[8.5px] top-[8px] w-[42px] h-[42px] bg-[#083F92] text-white rounded-full flex items-center justify-center shadow-md group-hover:scale-105 transition-transform duration-200 hover:bg-[#062f6f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#083F92] cursor-pointer">
                  <ArrowUpRight className="w-5 h-5" />
                </button>

                {isLoadingKPIs ? (
                  <Skeleton className="absolute left-[16px] top-[93px] h-[54px] w-[120px] rounded-lg" />
                ) : (
                  <h2 className="absolute left-[16px] top-[93px] h-[54px] font-poppins font-semibold text-[44px] leading-[54px] tracking-[-0.019em] text-[#083F92] flex items-center">
                    {formatCount(kpis?.totalMembers)}
                  </h2>
                )}

                <span className="absolute left-[16px] top-[204px] font-poppins font-normal text-[12px] leading-[18px] tracking-[-0.02em] text-[#000000]/60">
                  {kpis ? `${formatCount(kpis.activeMembers)} with an active membership` : 'Players with a membership'}
                </span>

              </div>

            </div>

            {/* Tournament Progress Card */}
            <div className="h-[476px] bg-[#083F92] rounded-[24px] p-8 flex flex-col justify-between relative overflow-hidden shadow-lg text-white">
              <span className="font-poppins font-semibold text-[16px] leading-[150%] tracking-[-0.019em] text-[#F6F6F6]/90 self-start z-10">
                Tournament Progress
              </span>

              {/* Shadcn Stacked Radial Chart */}
              <div className="flex flex-col items-center justify-center relative w-full h-[150px] z-10 mt-8 mb-4">
                {isLoadingKPIs ? (
                  <div className="flex h-[150px] w-full max-w-[300px] flex-col items-center justify-center gap-3">
                    <Loader2 className="h-7 w-7 animate-spin text-white/70" />
                    <span className="font-poppins text-[12px] text-white/60">
                      Loading tournaments...
                    </span>
                  </div>
                ) : (
                <ChartContainer
                  config={chartConfig}
                  className="mx-auto w-full max-w-[300px] h-[150px]"
                >
                  <PieChart>
                    {isChartEmpty ? null : (
                      <ChartTooltip
                        cursor={false}
                        content={<ChartTooltipContent hideLabel />}
                      />
                    )}
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="100%"
                      innerRadius={85}
                      outerRadius={140}
                      startAngle={180}
                      endAngle={0}
                      stroke="none"
                      cornerRadius={5}
                      paddingAngle={2}
                    >
                      <Label
                        content={({ viewBox }) => {
                          if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                            return (
                              <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle">
                                <tspan
                                  x={viewBox.cx}
                                  y={(viewBox.cy || 0) + 40}
                                  className="fill-white text-[44px] font-poppins font-semibold tracking-[-0.05em]"
                                >
                                  {totalTournaments}
                                </tspan>
                                <tspan
                                  x={viewBox.cx}
                                  y={(viewBox.cy || 0) + 70}
                                  className="fill-white/80 font-poppins font-light text-[12px] tracking-[-0.02em]"
                                >
                                  Total Tournaments
                                </tspan>
                              </text>
                            )
                          }
                        }}
                      />
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Pie>
                  </PieChart>
                </ChartContainer>
                )}
              </div>

              {/* Bottom Chart Legends */}
              <div className="flex justify-between items-center w-full max-w-[318px] mx-auto z-10 border-t border-white/10 pt-4 flex-wrap gap-2 text-nowrap justify-center">
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-[#FFFFFF] shrink-0" />
                  <span className="font-poppins font-medium text-[13px] leading-[18px] text-white">
                    {kpis?.tournaments.completed ?? 0} Completed
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-[#FBBF24] shrink-0" />
                  <span className="font-poppins font-medium text-[13px] leading-[18px] text-white">
                    {kpis?.tournaments.ongoing ?? 0} In-Progress
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-[#60A5FA] shrink-0" />
                  <span className="font-poppins font-medium text-[13px] leading-[18px] text-white">
                    {kpis?.tournaments.upcoming ?? 0} Upcoming
                  </span>
                </div>
              </div>
            </div>

          </div>

          {/* Right Side: Scrollable Upcoming Tournaments List */}
          <div className="xl:col-span-6 w-full h-[740px] bg-white rounded-[24px] p-6 shadow-md flex flex-col">

            {/* Header Row */}
            <div className="flex justify-between items-center w-full border-b pb-4 mb-4 shrink-0">
              <span className="font-poppins font-semibold text-[16px] leading-[150%] tracking-[-0.019em] text-[#083F92]">
                {isLoadingTournaments ? <Skeleton className="h-6 w-48" /> : `${totalUpcoming} Upcoming Tournaments`}
              </span>
              <Link
                href="/tournaments"
                className="font-poppins font-normal text-[12px] leading-[150%] tracking-[-0.019em] text-[#083F92] underline hover:opacity-80 transition-opacity"
              >
                See All
              </Link>
            </div>

            {/* Scrollable List Container */}
            <div className="flex-grow overflow-y-auto pr-1 flex flex-col gap-3 max-h-[640px]">
              {isLoadingTournaments ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="w-full h-[72px] rounded-[8px]" />
                ))
              ) : tournaments.length === 0 ? (
                <div className="w-full h-full flex flex-col items-center justify-center text-[#083F92]/70 font-poppins text-[14px] min-h-[200px] border border-dashed border-[#083F92]/20 rounded-[8px] bg-[#083F92]/5">
                  No upcoming tournaments scheduled.
                </div>
              ) : tournaments.map((t, index) => {
                const isOdd = index % 2 === 0;
                const displayDate = t.date ? new Date(t.date).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', timeZone: 'UTC' }) : '';

                return (
                  <div
                    key={t._id}
                    onClick={() => router.push(`/tournaments/${t._id}`)}
                    className={`w-full min-h-[72px] h-auto flex items-center justify-between px-4 py-3 rounded-[8px] transition-all duration-150 hover:shadow-sm cursor-pointer border border-[#083F92]/5 hover:bg-[#083F92]/10 ${isOdd ? 'bg-[#083F92]/5' : 'bg-white'
                      }`}
                  >
                    {/* Left block info */}
                    <div className="flex flex-col items-start gap-1 justify-center max-w-[85%]">
                      <span className="font-poppins font-medium text-[13px] leading-[17px] tracking-[-0.03em] text-[#000000] truncate w-full">
                        {t.title}
                      </span>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 w-full">
                        {/* Date details */}
                        <div className="flex items-center gap-1 text-[#000000]/70 shrink-0">
                          <Calendar className="w-3.5 h-3.5 text-[#083F92]" />
                          <span className="font-poppins font-light text-[11px] leading-[14px] tracking-[-0.02em]">
                            {displayDate}
                          </span>
                        </div>
                        {/* Location details */}
                        <div className="flex items-center gap-1 text-[#000000]/70 truncate max-w-full">
                          <MapPin className="w-3.5 h-3.5 text-[#083F92]" />
                          <span className="font-poppins font-light text-[11px] leading-[14px] truncate">
                            {t.location}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Right chevron action */}
                    <ChevronRight className="w-4 h-4 text-[#000000]/80 shrink-0" />
                  </div>
                );
              })}
            </div>

          </div>

        </div>

      </div>
    </PageTransition>
  );
}
