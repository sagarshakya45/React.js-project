'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Building2,
  Bookmark,
  Calendar,
  Clock,
  Sparkles,
  PieChart as PieIcon,
  FileText,
  CheckCircle2,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';
import StatCard from '@/components/dashboard/StatCard';
import IndustryPieChart from '@/components/dashboard/IndustryPieChart';
import RecentMeetings from '@/components/dashboard/RecentMeetings';
import DashboardLayout from '@/layouts/DashboardLayout';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { formatINR } from '@/lib/currency';
import { resolveDeckPdfUrl } from '@/lib/pdfStorage';

export default function InvestorDashboard() {
  const [data, setData] = useState({
    user: null,
    investor: null,
    startups: [],
    meetings: [],
    favorites: [],
    decks: [],
  });
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      const [meRes, stpRes, meetRes, favRes, deckRes] = await Promise.all([
        fetch('/api/auth/me'),
        fetch('/api/startups'),
        fetch('/api/meetings'),
        fetch('/api/favorites'),
        fetch('/api/pitch-decks'),
      ]);

      const me = meRes.ok ? await meRes.json() : {};
      const stp = stpRes.ok ? await stpRes.json() : { startups: [] };
      const meets = meetRes.ok ? await meetRes.json() : { meetings: [] };
      const favs = favRes.ok ? await favRes.json() : { favorites: [] };
      const decks = deckRes.ok ? await deckRes.json() : { decks: [] };

      setData({
        user: me.user || null,
        investor: me.profile || null,
        startups: stp.startups || [],
        meetings: meets.meetings || [],
        favorites: favs.favorites || [],
        decks: decks.decks || [],
      });
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleUpdateMeetingStatus = async (meetingId, status) => {
    try {
      const res = await fetch(`/api/meetings/${meetingId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        loadData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdateDeal = async (meeting, dealStatus) => {
    try {
      const res = await fetch(`/api/meetings/${meeting._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'Completed', dealStatus }),
      });
      if (res.ok) {
        loadData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleViewDeck = async (deck) => {
    try {
      const { url, revoke } = await resolveDeckPdfUrl(deck.fileUrl);
      if (!url) return;
      window.open(url, '_blank', 'noopener,noreferrer');
      if (revoke) setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (e) {
      alert(e.message || 'Unable to open PDF');
    }
  };

  const incomingPitchRequests = data.meetings.filter((m) => m.status === 'Pending').length;
  const acceptedMeetings = data.meetings.filter((m) => m.status === 'Accepted').length;

  if (loading) return <DashboardLayout><LoadingSpinner fullScreen label="Loading investor dashboard..." /></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="space-y-8">
      {/* Banner */}
      <div className="flex flex-col justify-between gap-6 p-6 bg-white border rounded-3xl sm:p-8 border-sage/60 shadow-card md:flex-row md:items-center">
        <div className="max-w-2xl space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 text-xs font-bold text-white rounded-full bg-forest">
            <Sparkles className="w-3.5 h-3.5 text-emerald" />
            <span>Accredited General Partner Terminal</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl text-charcoal">
             {data.user?.fullName || 'Investor Partner'}
          </h1>
          <p className="text-xs leading-relaxed sm:text-sm text-charcoal-muted">
            Review incoming founder pitches, track diligence documents, and screen verified early-stage ventures.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link href="/discover">
            <Button size="sm" variant="primary">
              <Building2 className="w-4 h-4 mr-1" />
              Screen Startups
            </Button>
          </Link>
          <Link href="/compare">
            <Button size="sm" variant="secondary">
              Comparison Matrix
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Verified Startups"
          value={data.startups.length}
          subtitle="Qualified pipeline candidates"
          badgeText="Active Pipeline"
          icon={Building2}
        />

        <StatCard
          title="Incoming Pitch Requests"
          value={incomingPitchRequests}
          subtitle="Awaiting partner decision"
          trend={incomingPitchRequests > 0 ? 'Requires attention' : 'Inbox zero'}
          trendPositive={incomingPitchRequests === 0}
          icon={Clock}
        />

        <StatCard
          title="Scheduled Pitch Meetings"
          value={acceptedMeetings}
          subtitle="Calendar confirmed"
          trend="Strong pipeline flow"
          trendPositive={true}
          icon={Calendar}
        />

        <StatCard
          title="Bookmarked Startups"
          value={data.favorites.length}
          subtitle="Shortlisted for thesis review"
          trend="Saved to watch-list"
          trendPositive={true}
          icon={Bookmark}
        />
      </div>

      {/* Analytics & Pitch Requests */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Industry Allocation Chart */}
        <Card className="space-y-4 lg:col-span-1">
          <div className="pb-3 border-b border-sage/40">
            <h3 className="text-base font-bold text-charcoal">Portfolio Sector Fit</h3>
            <p className="text-xs text-charcoal-muted">Targeted deployment across tech verticals</p>
          </div>

          <IndustryPieChart startups={data.startups} />

          <div className="pt-2 text-center border-t border-sage/40">
            <span className="text-[11px] text-charcoal-muted font-medium">
              Live sector mix from current startup pipeline
            </span>
          </div>
        </Card>

        {/* Incoming Pitch Requests with Accept/Reject Controls */}
        <Card className="space-y-4 lg:col-span-2">
          <div className="flex items-center justify-between pb-3 border-b border-sage/40">
            <div>
              <h3 className="text-base font-bold text-charcoal">Incoming Pitch Requests</h3>
              <p className="text-xs text-charcoal-muted">Review founders requesting partner time</p>
            </div>
            <Link href="/meetings" className="text-xs font-bold text-forest hover:text-emerald">
              Manage All ({data.meetings.length}) ↗
            </Link>
          </div>

          <RecentMeetings
            meetings={data.meetings}
            role="investor"
            onUpdateStatus={handleUpdateMeetingStatus}
            onUpdateDeal={handleUpdateDeal}
          />
        </Card>
      </div>

      {/* Recently Uploaded Pitch Decks & Discovery Quick Access */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-sage/40">
            <div>
              <h3 className="text-base font-bold text-charcoal">Recent Pitch Decks (Diligence)</h3>
              <p className="text-xs text-charcoal-muted">Institutional memos available for review</p>
            </div>
            <Link href="/pitch-decks" className="text-xs font-bold text-forest hover:text-emerald">
              Review Hub ↗
            </Link>
          </div>

          <div className="space-y-3">
            {data.decks.map((deck) => (
              <div
                key={deck._id}
                className="p-3.5 rounded-2xl bg-ivory border border-sage/60 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 truncate">
                  <div className="flex items-center justify-center text-white w-9 h-9 rounded-xl bg-forest shrink-0">
                    <FileText className="w-4 h-4 text-emerald" />
                  </div>
                  <div className="truncate">
                    <p className="text-xs font-bold truncate text-charcoal">{deck.title}</p>
                    <p className="text-[10px] text-charcoal-muted">
                      {(deck.fileSize / 1000000).toFixed(2)} MB • Version {deck.version}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleViewDeck(deck)}
                  className="px-3 py-1.5 rounded-xl bg-forest text-white text-xs font-semibold hover:bg-forest-light shrink-0"
                >
                  View PDF
                </button>
              </div>
            ))}
          </div>
        </Card>

        {/* Shortlist & Quick Discovery */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-sage/40">
            <div>
              <h3 className="text-base font-bold text-charcoal">Pipeline Startups</h3>
              <p className="text-xs text-charcoal-muted">Fast screen seed and Series A profiles</p>
            </div>
            <Link href="/discover" className="text-xs font-bold text-forest hover:text-emerald">
              Browse Directory ↗
            </Link>
          </div>

          <div className="space-y-3">
            {[...data.startups]
              .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
              .slice(0, 3)
              .map((s) => (
              <div
                key={s._id}
                className="flex items-center justify-between p-3 border rounded-2xl bg-ivory border-sage/60"
              >
                <div>
                  <h4 className="text-xs font-bold text-charcoal">{s.startupName}</h4>
                  <p className="text-[11px] text-charcoal-muted">
                    {s.industry} • Ask: {formatINR(s.fundingRequired)} • Raised: {formatINR(s.fundingRaised || 0)}
                  </p>
                </div>
                <Link href={`/compare`}>
                  <Button size="sm" variant="secondary">
                    Compare
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
    </DashboardLayout>
  );
}

