'use client';
import React, { useState, useEffect, useMemo } from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';

const PALETTE = ['#145A46', '#19A77A', '#C9A96E', '#252B29', '#88A89A', '#4A7C6F', '#D4B896'];

function buildIndustryDistribution(startups = []) {
  if (!Array.isArray(startups) || startups.length === 0) return [];

  const counts = {};
  startups.forEach((s) => {
    const key = s.industry || 'Other';
    counts[key] = (counts[key] || 0) + 1;
  });

  const total = startups.length;
  return Object.entries(counts)
    .map(([name, count], index) => ({
      name,
      value: Math.round((count / total) * 1000) / 10, // one decimal %
      count,
      color: PALETTE[index % PALETTE.length],
    }))
    .sort((a, b) => b.count - a.count);
}

export default function IndustryPieChart({ startups = [] }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const data = useMemo(() => buildIndustryDistribution(startups), [startups]);

  if (!mounted) {
    return (
      <div className="h-64 flex items-center justify-center text-xs text-charcoal-muted">
        Loading portfolio industry distribution...
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="h-64 flex flex-col items-center justify-center text-center px-4 gap-1">
        <p className="text-sm font-semibold text-charcoal">No startup pipeline yet</p>
        <p className="text-xs text-charcoal-muted">
          Sector allocation appears once startups are available in Discover.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full h-72">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={55}
            outerRadius={85}
            paddingAngle={4}
            dataKey="value"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} stroke="#FFFFFF" strokeWidth={2} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value, _name, props) => [
              `${value}% (${props.payload.count} startup${props.payload.count === 1 ? '' : 's'})`,
              'Sector Share',
            ]}
            contentStyle={{
              backgroundColor: '#FFFFFF',
              borderRadius: '12px',
              border: '1px solid #DDEBE3',
              boxShadow: '0 8px 24px rgba(20,90,70,0.1)',
              fontSize: '12px',
            }}
          />
          <Legend
            verticalAlign="bottom"
            iconType="circle"
            wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
