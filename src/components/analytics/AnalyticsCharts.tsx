"use client";

import React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Surface } from "@/components/ui/primitives";

const SUBJECT_COLORS = ["#f5f5f7", "#a1a1aa", "#71717a", "#52525b", "#3f3f46"];

interface AnalyticsChartsProps {
  weeklyBars: Array<{ dateKey: string; label: string; minutes: number; target: number }>;
  monthlyTrend: Array<{ dateKey: string; label: string; minutes: number }>;
  subjectDistribution: Array<{ subject: string; minutes: number }>;
  durationBuckets: Array<{ label: string; count: number }>;
}

export function AnalyticsCharts({
  weeklyBars,
  monthlyTrend,
  subjectDistribution,
  durationBuckets,
}: AnalyticsChartsProps) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* 1. Weekly Study Bar Chart */}
      <Surface className="p-6">
        <h3 className="text-sm font-semibold tracking-tight">Weekly Study Duration</h3>
        <p className="text-xs text-text-secondary">Minutes focused per day (last 7 days)</p>
        <div className="mt-4 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weeklyBars}>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: "#a1a1aa", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: "#a1a1aa", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={32}
              />
              <Tooltip
                cursor={{ fill: "rgba(255,255,255,0.04)" }}
                contentStyle={{
                  backgroundColor: "#141418",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: "12px",
                  fontSize: "12px",
                  color: "#f5f5f7",
                }}
              />
              <Bar dataKey="minutes" name="Minutes" fill="#e4e4e7" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Surface>

      {/* 2. Monthly Productivity Trend */}
      <Surface className="p-6">
        <h3 className="text-sm font-semibold tracking-tight">Monthly Productivity Trend</h3>
        <p className="text-xs text-text-secondary">30-day rolling focus minutes</p>
        <div className="mt-4 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={monthlyTrend}>
              <defs>
                <linearGradient id="focusAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#e4e4e7" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#e4e4e7" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: "#a1a1aa", fontSize: 10 }}
                interval={4}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: "#a1a1aa", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={32}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#141418",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: "12px",
                  fontSize: "12px",
                  color: "#f5f5f7",
                }}
              />
              <Area
                type="monotone"
                dataKey="minutes"
                name="Minutes"
                stroke="#f5f5f7"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#focusAreaGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Surface>

      {/* 3. Subject-wise Distribution */}
      <Surface className="p-6">
        <h3 className="text-sm font-semibold tracking-tight">Subject Distribution</h3>
        <p className="text-xs text-text-secondary">Time allocation across study subjects</p>
        {subjectDistribution.length === 0 ? (
          <div className="flex h-64 items-center justify-center text-xs text-text-tertiary">
            No subject records in this range
          </div>
        ) : (
          <div className="mt-4 grid items-center gap-4 sm:grid-cols-2">
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={subjectDistribution}
                    dataKey="minutes"
                    nameKey="subject"
                    innerRadius={48}
                    outerRadius={78}
                    paddingAngle={3}
                  >
                    {subjectDistribution.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={SUBJECT_COLORS[index % SUBJECT_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#141418",
                      border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: "12px",
                      fontSize: "12px",
                      color: "#f5f5f7",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="space-y-2">
              {subjectDistribution.slice(0, 6).map((s, idx) => (
                <li key={s.subject} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 truncate text-text-primary">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: SUBJECT_COLORS[idx % SUBJECT_COLORS.length] }}
                    />
                    <span className="truncate">{s.subject}</span>
                  </span>
                  <span className="font-mono tabular-nums text-text-secondary">{s.minutes}m</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Surface>

      {/* 4. Session Duration Distribution */}
      <Surface className="p-6">
        <h3 className="text-sm font-semibold tracking-tight">Session Duration Distribution</h3>
        <p className="text-xs text-text-secondary">Completed focus sessions by length</p>
        <div className="mt-4 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={durationBuckets}>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: "#a1a1aa", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: "#a1a1aa", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={28}
              />
              <Tooltip
                cursor={{ fill: "rgba(255,255,255,0.04)" }}
                contentStyle={{
                  backgroundColor: "#141418",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: "12px",
                  fontSize: "12px",
                  color: "#f5f5f7",
                }}
              />
              <Bar dataKey="count" name="Sessions" fill="#a1a1aa" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Surface>
    </div>
  );
}
