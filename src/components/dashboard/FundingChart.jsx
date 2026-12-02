'use client';
import React, { useState, useEffect, useMemo } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { formatINR } from '@/lib/currency';

function buildMonthlySeries(fundingTarget, fundingRaised) {
  const target = Math.max(Number(fundingTarget) || 0, 0);
  const raised = Math.max(Number(fundingRaised) || 0, 0);
  const now = new Date();
  const months = [];

  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push(d.toLocaleString('en-IN', { month: 'short' }));
  }

  // Linear progress toward actual raised amount; target stays constant.
  return months.map((month, index) => {
    const progress = (index + 1) / months.length;
    const monthRaised = Math.round(raised * progress);
    const softCommit = Math.min(target, Math.round(monthRaised + (target - raised) * progress * 0.35));

    return {
      month: index === months.length - 1 ? `${month} (Now)` : month,
      raised: monthRaised,
      target,
      committed: softCommit,
    };
  });
}

export default function FundingChart({ fundingTarget = 0, fundingRaised = 0 }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const target = Math.max(Number(fundingTarget) || 0, 0);
  const raised = Math.max(Number(fundingRaised) || 0, 0);
  const data = useMemo(() => buildMonthlySeries(target, raised), [target, raised]);
  const yMax = Math.max(target, raised, 1);

  if (!mounted) {
    return (
      <div className="h-64 flex items-center justify-center text-xs text-charcoal-muted">
        Loading analytics visualization...
      </div>
    );
  }

  if (target === 0 && raised === 0) {
    return (
      <div className="h-64 flex flex-col items-center justify-center text-center px-6 gap-1">
        <p className="text-sm font-semibold text-charcoal">No funding data yet</p>
        <p className="text-xs text-charcoal-muted">
          Update your funding target and raised amount in Profile to populate this chart.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full h-72">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
          <defs>
            <linearGradient id="emeraldGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#19A77A" stopOpacity={0.4} />
              <stop offset="95%" stopColor="#19A77A" stopOpacity={0.0} />
            </linearGradient>
            <linearGradient id="forestGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#145A46" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#145A46" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#DDEBE3" />
          <XAxis
            dataKey="month"
            tick={{ fontSize: 11, fill: '#636F6B' }}
            axisLine={{ stroke: '#DDEBE3' }}
            tickLine={false}
          />
          <YAxis
            domain={[0, yMax]}
            tickFormatter={(val) => formatINR(val)}
            tick={{ fontSize: 11, fill: '#636F6B' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            formatter={(value, name) => [formatINR(value, false), name]}
            contentStyle={{
              backgroundColor: '#FFFFFF',
              borderRadius: '12px',
              border: '1px solid #DDEBE3',
              boxShadow: '0 8px 24px rgba(20,90,70,0.1)',
              fontSize: '12px',
            }}
          />
          {target > 0 && (
            <ReferenceLine
              y={target}
              stroke="#C9A96E"
              strokeDasharray="4 4"
              label={{ value: `Target ${formatINR(target)}`, fill: '#C9A96E', fontSize: 10, position: 'insideTopRight' }}
            />
          )}
          <Area
            type="monotone"
            dataKey="committed"
            name="Pipeline Soft Commits"
            stroke="#145A46"
            strokeWidth={2}
            strokeDasharray="4 4"
            fillOpacity={1}
            fill="url(#forestGrad)"
          />
          <Area
            type="monotone"
            dataKey="raised"
            name="Capital Secured"
            stroke="#19A77A"
            strokeWidth={3}
            fillOpacity={1}
            fill="url(#emeraldGrad)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
