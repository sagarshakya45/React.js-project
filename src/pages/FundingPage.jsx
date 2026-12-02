'use client';
import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  IndianRupee,
  Award,
  CheckCircle2,
  Calendar,
  Layers,
  Sparkles,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import DashboardLayout from '@/layouts/DashboardLayout';
import FundingChart from '@/components/dashboard/FundingChart';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { formatINR } from '@/lib/currency';

export default function FundingTrackerPage() {
  const [startup, setStartup] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          setStartup(
            data.profile || {
              startupName: data.user?.fullName ? `${data.user.fullName}'s Venture` : 'Your Startup',
              startupStage: 'Seed',
              fundingRequired: 0,
              fundingRaised: 0,
              currentValuation: 0,
            }
          );
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  const target = Number(startup?.fundingRequired) || 0;
  const secured = Number(startup?.fundingRaised) || 0;
  const remaining = Math.max(target - secured, 0);
  const progressPercent = target > 0 ? Math.min(Math.round((secured / target) * 100), 100) : 0;

  const milestones = [
    {
      title: 'Round Opened',
      amount: formatINR(0),
      status: secured > 0 || target > 0 ? 'Completed' : 'Pending',
      date: 'Start',
      notes: 'Fundraising round initialized against your target ask.',
    },
    {
      title: 'Early Capital Secured',
      amount: formatINR(Math.round(target * 0.33)),
      status: progressPercent >= 33 ? 'Completed' : progressPercent > 0 ? 'In Progress' : 'Pending',
      date: '33% Target',
      notes: 'First tranche of verified capital against the round.',
    },
    {
      title: 'Majority Round Progress',
      amount: formatINR(Math.round(target * 0.66)),
      status: progressPercent >= 66 ? 'Completed' : progressPercent >= 33 ? 'In Progress' : 'Pending',
      date: '66% Target',
      notes: 'Majority of round allocation closed or in soft commit.',
    },
    {
      title: 'Full Round Close',
      amount: formatINR(target),
      status: progressPercent >= 100 ? 'Completed' : progressPercent >= 66 ? 'In Progress' : 'Pending',
      date: '100% Target',
      notes: 'Target ask fully secured and ready for closing filings.',
    },
  ];

  if (loading) return <DashboardLayout><LoadingSpinner fullScreen label="Loading funding tracker..." /></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="space-y-8 max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-sage/60">
          <div>
            <h1 className="text-2xl font-extrabold text-charcoal tracking-tight flex items-center gap-2">
              <span>Institutional Funding Progress Tracker</span>
            </h1>
            <p className="text-xs text-charcoal-muted mt-1">
              Real-time monitoring of secured wire transfers, remaining allocation tranches, and syndicate closing milestones.
            </p>
          </div>

          <Badge variant="emerald" size="lg">
            Round: {startup?.startupStage || 'Seed'} Stage
          </Badge>
        </div>

        {/* Regulatory Governance Banner */}
        <div className="p-4 rounded-2xl bg-ivory border border-sage/80 flex items-start gap-3 text-xs text-charcoal">
          <ShieldAlert className="w-5 h-5 text-gold shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Regulatory Protocol:</strong> In accordance with financial communications integrity standards, only executed term sheets and verified bank wires are categorized as <em>Funding Secured</em>. Pitch discussions and proposed syndicate commitments are tracked strictly as soft commits.
          </p>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="border-sage/70 space-y-1">
            <span className="text-xs font-semibold text-charcoal-muted uppercase tracking-wider">
              Total Target Round Ask
            </span>
            <p className="text-3xl font-extrabold text-charcoal tracking-tight">
              {formatINR(target)}
            </p>
            <p className="text-xs text-charcoal-muted mt-2">
              Based on Pre-Money Valuation of {formatINR(startup?.currentValuation || 0)}
            </p>
          </Card>

          <Card className="border-emerald/40 bg-emerald/5 space-y-1">
            <span className="text-xs font-semibold text-emerald-hover uppercase tracking-wider">
              Capital Secured / Executed
            </span>
            <p className="text-3xl font-extrabold text-emerald tracking-tight">
              {formatINR(secured)}
            </p>
            <p className="text-xs text-emerald-hover font-bold mt-2">
              {progressPercent}% of round allocation closed
            </p>
          </Card>

          <Card className="border-sage/70 space-y-1">
            <span className="text-xs font-semibold text-charcoal-muted uppercase tracking-wider">
              Remaining Open Allocation
            </span>
            <p className="text-3xl font-extrabold text-forest tracking-tight">
              {formatINR(remaining)}
            </p>
            <p className="text-xs text-charcoal-muted mt-2">
              Available for accredited syndicate participants
            </p>
          </Card>
        </div>

        {/* Big Progress Bar */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between text-xs font-bold text-charcoal">
            <span>Overall Round Mobilization</span>
            <span className="text-emerald text-sm font-extrabold">{progressPercent}% Closed</span>
          </div>

          <div className="w-full bg-sage-light h-4 rounded-full overflow-hidden p-0.5 border border-sage">
            <div
              className="bg-emerald h-full rounded-full transition-all duration-500 shadow-emerald-glow"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-charcoal-muted pt-1">
            <span>₹0</span>
            <span>{formatINR(Math.round(target * 0.33))}</span>
            <span>{formatINR(Math.round(target * 0.66))}</span>
            <span>{formatINR(target)} (Full Target)</span>
          </div>
        </Card>

        {/* Capital Mobilization Area Chart */}
        <Card className="space-y-4">
          <div className="pb-3 border-b border-sage/40">
            <h3 className="text-base font-bold text-charcoal">Tranche Progression Timeline</h3>
            <p className="text-xs text-charcoal-muted">Monthly closed capital versus prospective pipeline commits</p>
          </div>

          <FundingChart fundingTarget={target} fundingRaised={secured} />
        </Card>

        {/* Milestones Roadmap */}
        <Card className="space-y-6">
          <div className="pb-3 border-b border-sage/40">
            <h3 className="text-base font-bold text-charcoal">Funding Round Milestones</h3>
            <p className="text-xs text-charcoal-muted">Track progress through structural stages of the syndicate</p>
          </div>

          <div className="space-y-4">
            {milestones.map((m, idx) => (
              <div
                key={idx}
                className="p-4 rounded-2xl bg-ivory border border-sage/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-charcoal">{m.title}</span>
                    <Badge
                      variant={
                        m.status === 'Completed'
                          ? 'emerald'
                          : m.status === 'In Progress'
                          ? 'gold'
                          : 'sage'
                      }
                      size="sm"
                    >
                      {m.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-charcoal-muted">{m.notes}</p>
                </div>

                <div className="flex items-center gap-4 shrink-0 sm:text-right">
                  <div>
                    <span className="text-sm font-extrabold text-forest block">{m.amount}</span>
                    <span className="text-[10px] text-charcoal-muted">{m.date}</span>
                  </div>
                  {m.status === 'Completed' && (
                    <CheckCircle2 className="w-5 h-5 text-emerald" />
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}

