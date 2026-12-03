'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Users,
  Building2,
  Briefcase,
  Calendar,
  ShieldCheck,
  CheckCircle2,
  FileText,
  Star,
  Ban,
  Handshake,
  Search,
} from 'lucide-react';
import StatCard from '@/components/dashboard/StatCard';
import VerificationTable from '@/components/admin/VerificationTable';
import StartupOversightModal from '@/components/admin/StartupOversightModal';
import DashboardLayout from '@/layouts/DashboardLayout';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { formatINR } from '@/lib/currency';
import { resolveDeckPdfUrl } from '@/lib/pdfStorage';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [usersList, setUsersList] = useState([]);
  const [verifications, setVerifications] = useState([]);
  const [startups, setStartups] = useState([]);
  const [decks, setDecks] = useState([]);
  const [meetings, setMeetings] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [oversightStartup, setOversightStartup] = useState(null);
  const [oversightModalOpen, setOversightModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  const loadAdminData = async () => {
    try {
      const [statsRes, verRes, stpRes, deckRes, meetRes] = await Promise.all([
        fetch('/api/admin/stats'),
        fetch('/api/admin/verify'),
        fetch('/api/startups'),
        fetch('/api/pitch-decks'),
        fetch('/api/meetings'),
      ]);

      if (statsRes.ok) {
        const sData = await statsRes.json();
        setStats(sData.stats);
        setUsersList(sData.usersList || []);
      }

      if (verRes.ok) {
        const vData = await verRes.json();
        setVerifications(vData.verifications || []);
      }

      if (stpRes.ok) {
        const stpData = await stpRes.json();
        setStartups(stpData.startups || []);
      }

      if (deckRes.ok) {
        const dData = await deckRes.json();
        setDecks(dData.decks || []);
      }

      if (meetRes.ok) {
        const mData = await meetRes.json();
        setMeetings(mData.meetings || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const handleReviewVerification = async (verificationId, status) => {
    try {
      const res = await fetch('/api/admin/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ verificationId, status, adminNotes: `Reviewed via Admin Command Console.` }),
      });
      const data = await res.json();
      if (data.success) {
        setMessage(`Verification ${status.toLowerCase()} successfully.`);
        setTimeout(() => setMessage(''), 3000);
        loadAdminData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSeedDatabase = async () => {
    try {
      setMessage('Seeding database records...');
      const res = await fetch('/api/seed', { method: 'POST' });
      const data = await res.json();
      setMessage(data.message);
      setTimeout(() => setMessage(''), 4000);
      loadAdminData();
    } catch (e) {
      setMessage('Seed operation failed: ' + e.message);
    }
  };

  const handleToggleUserVerify = async (user) => {
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isVerified: !user.isVerified }),
      });
      if (res.ok) {
        setMessage(`${user.fullName} marked as ${!user.isVerified ? 'Verified' : 'Unverified'}.`);
        setTimeout(() => setMessage(''), 3000);
        loadAdminData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggleUserStatus = async (user) => {
    const nextStatus = user.status === 'suspended' ? 'active' : 'suspended';
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        setMessage(`${user.fullName} account ${nextStatus}.`);
        setTimeout(() => setMessage(''), 3000);
        loadAdminData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggleStartupVerify = async (startup) => {
    try {
      const res = await fetch(`/api/admin/startups/${startup._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isVerified: !startup.isVerified }),
      });
      if (res.ok) {
        setMessage(`${startup.startupName} ${!startup.isVerified ? 'verified' : 'unverified'}.`);
        setTimeout(() => setMessage(''), 3000);
        loadAdminData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggleStartupFeature = async (startup) => {
    try {
      const res = await fetch(`/api/admin/startups/${startup._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isFeatured: !startup.isFeatured }),
      });
      if (res.ok) {
        setMessage(`${startup.startupName} ${!startup.isFeatured ? 'featured' : 'unfeatured'}.`);
        setTimeout(() => setMessage(''), 3000);
        loadAdminData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleViewStartupDeck = (startup) => {
    setOversightStartup(startup);
    setOversightModalOpen(true);
  };

  const filteredUsers = usersList.filter((u) => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false;
    if (userSearch) {
      const q = userSearch.toLowerCase();
      return u.fullName?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q);
    }
    return true;
  });

  if (loading) return <DashboardLayout><LoadingSpinner fullScreen label="Loading admin console..." /></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="space-y-8">
      {/* Banner */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-sage/60 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-forest text-white text-xs font-bold">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald" />
            <span>Platform Governance & Compliance Console</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-charcoal tracking-tight">
            Administrator Command Center
          </h1>
          <p className="text-xs sm:text-sm text-charcoal-muted leading-relaxed">
            Supervise accredited investor compliance, verify founder credentials, monitor live deal flow, and audit platform security.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link href="/discover">
            <Button size="sm" variant="primary">
              Startup Oversight
            </Button>
          </Link>
          <Link href="/pitch-decks">
            <Button size="sm" variant="secondary">
              Pitch Deck Audit
            </Button>
          </Link>
          <Button size="sm" variant="outline" onClick={handleSeedDatabase}>
            Reset / Seed Demo Data
          </Button>
        </div>
      </div>

      {message && (
        <div className="p-4 rounded-2xl bg-emerald/15 border border-emerald/30 text-emerald-hover text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{message}</span>
        </div>
      )}

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Registered Users"
          value={stats?.totalUsers || 7}
          subtitle="Founders, VCs, and Staff"
          icon={Users}
        />

        <StatCard
          title="Startup Profiles"
          value={stats?.totalStartups || 3}
          subtitle={`Total Target: ${formatINR(stats?.totalFundingRequired || 525000000)}`}
          icon={Building2}
        />

        <StatCard
          title="Active Investors"
          value={stats?.totalInvestors || 3}
          subtitle="Institutional check writers"
          icon={Briefcase}
        />

        <StatCard
          title="Platform Meetings"
          value={stats?.totalMeetings ?? meetings.length}
          subtitle={`${stats?.acceptedMeetings ?? 0} accepted • ${stats?.confirmedDeals ?? 0} deals confirmed`}
          icon={Calendar}
        />
      </div>

      {/* Verifications Section */}
      <div id="verifications" className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-charcoal">Credential Verification Queue</h3>
            <p className="text-xs text-charcoal-muted">
              Audit corporate filings and SEC accredited investor submissions
            </p>
          </div>
          <Badge variant="gold">
            {stats?.pendingVerifications || verifications.filter((v) => v.status === 'Pending').length} Pending
          </Badge>
        </div>

        <VerificationTable
          verifications={verifications}
          onReview={handleReviewVerification}
        />
      </div>

      {/* Startup & Pitch Deck Oversight Table */}
      <Card className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-sage/40">
          <div>
            <h3 className="text-base font-bold text-charcoal">Startup & Pitch Deck Oversight</h3>
            <p className="text-xs text-charcoal-muted">
              Verify startup profiles, feature top ventures, and audit uploaded pitch deck PDFs
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="emerald">{startups.length} Startups</Badge>
            <Badge variant="gold">{decks.length} Decks</Badge>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-ivory border-b border-sage/60 text-charcoal-muted uppercase font-bold tracking-wider">
                <th className="p-3.5">Startup</th>
                <th className="p-3.5">Founder</th>
                <th className="p-3.5">Stage & Sector</th>
                <th className="p-3.5">Target Ask</th>
                <th className="p-3.5">Verification</th>
                <th className="p-3.5 text-right">Admin Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sage/40">
              {startups.map((s) => (
                <tr key={s._id} className="hover:bg-ivory/30">
                  <td className="p-3.5 font-bold text-charcoal">
                    <div className="flex items-center gap-1.5">
                      <span>{s.startupName}</span>
                      {s.isFeatured && (
                        <Badge variant="gold" size="sm">Featured</Badge>
                      )}
                    </div>
                  </td>
                  <td className="p-3.5 text-charcoal-muted">{s.founderName}</td>
                  <td className="p-3.5 text-charcoal-muted">{s.startupStage} • {s.industry}</td>
                  <td className="p-3.5 font-semibold text-forest">{formatINR(s.fundingRequired || 0)}</td>
                  <td className="p-3.5">
                    <Badge variant={s.isVerified ? 'emerald' : 'amber'} size="sm">
                      {s.isVerified ? 'Verified' : 'Unverified'}
                    </Badge>
                  </td>
                  <td className="p-3.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => handleViewStartupDeck(s)}
                      >
                        <FileText className="w-3.5 h-3.5 mr-1" />
                        Deck
                      </Button>
                      <Button
                        size="sm"
                        variant={s.isVerified ? 'outline' : 'emerald'}
                        onClick={() => handleToggleStartupVerify(s)}
                      >
                        <ShieldCheck className="w-3.5 h-3.5 mr-1" />
                        {s.isVerified ? 'Unverify' : 'Verify'}
                      </Button>
                      <Button
                        size="sm"
                        variant={s.isFeatured ? 'primary' : 'outline'}
                        onClick={() => handleToggleStartupFeature(s)}
                      >
                        <Star className="w-3.5 h-3.5 mr-1" />
                        {s.isFeatured ? 'Featured' : 'Feature'}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Platform User Management Table */}
      <Card className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-sage/40">
          <div>
            <h3 className="text-base font-bold text-charcoal">Registered Platform Accounts</h3>
            <p className="text-xs text-charcoal-muted">Manage user verification, account status, and role permissions</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-charcoal-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search users..."
                className="pl-8 pr-3 py-1.5 rounded-xl border border-sage text-xs bg-white focus:outline-none focus:border-forest"
              />
            </div>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-sage text-xs font-semibold bg-white focus:outline-none focus:border-forest"
            >
              <option value="all">All Roles</option>
              <option value="startup">Startups</option>
              <option value="investor">Investors</option>
              <option value="admin">Admins</option>
            </select>
            <Badge variant="forest">{filteredUsers.length} Accounts</Badge>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-ivory border-b border-sage/60 text-charcoal-muted uppercase font-bold tracking-wider">
                <th className="p-3.5">Name</th>
                <th className="p-3.5">Email</th>
                <th className="p-3.5">Assigned Role</th>
                <th className="p-3.5">Accreditation</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Member Since</th>
                <th className="p-3.5 text-right">Admin Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sage/40">
              {filteredUsers.map((user) => (
                <tr key={user.id} className="hover:bg-ivory/30">
                  <td className="p-3.5 font-bold text-charcoal">{user.fullName}</td>
                  <td className="p-3.5 text-charcoal-muted">{user.email}</td>
                  <td className="p-3.5">
                    <Badge
                      variant={
                        user.role === 'admin'
                          ? 'forest'
                          : user.role === 'investor'
                          ? 'gold'
                          : 'emerald'
                      }
                      size="sm"
                    >
                      {user.role}
                    </Badge>
                  </td>
                  <td className="p-3.5">
                    {user.isVerified ? (
                      <span className="text-emerald-hover font-bold inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Verified
                      </span>
                    ) : (
                      <span className="text-charcoal-muted">Unverified</span>
                    )}
                  </td>
                  <td className="p-3.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        user.status === 'suspended'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-emerald/15 text-emerald-hover'
                      }`}
                    >
                      {user.status || 'active'}
                    </span>
                  </td>
                  <td className="p-3.5 text-charcoal-muted">
                    {new Date(user.createdAt).toLocaleDateString([], {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </td>
                  <td className="p-3.5 text-right">
                    {user.role !== 'admin' ? (
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          size="sm"
                          variant={user.isVerified ? 'secondary' : 'emerald'}
                          onClick={() => handleToggleUserVerify(user)}
                        >
                          {user.isVerified ? 'Unverify' : 'Verify'}
                        </Button>
                        <Button
                          size="sm"
                          variant={user.status === 'suspended' ? 'primary' : 'danger'}
                          onClick={() => handleToggleUserStatus(user)}
                        >
                          <Ban className="w-3 h-3 mr-1" />
                          {user.status === 'suspended' ? 'Activate' : 'Suspend'}
                        </Button>
                      </div>
                    ) : (
                      <span className="text-[11px] text-charcoal-muted italic">Protected</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Platform Deal & Meeting Monitor */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-sage/40">
          <div>
            <h3 className="text-base font-bold text-charcoal">Deal Flow & Google Meet Monitor</h3>
            <p className="text-xs text-charcoal-muted">Audit investor-founder meetings and post-meet deal confirmations</p>
          </div>
          <Link href="/meetings">
            <Button size="sm" variant="secondary">
              View All Meetings
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {meetings.slice(0, 6).map((m) => (
            <div key={m._id} className="p-3.5 rounded-2xl bg-ivory border border-sage/60 flex items-center justify-between gap-3 text-xs">
              <div className="min-w-0">
                <p className="font-bold text-charcoal truncate">{m.agenda}</p>
                <p className="text-charcoal-muted mt-0.5">{m.date} • {m.startTime}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <Badge variant={m.status === 'Accepted' ? 'emerald' : m.status === 'Completed' ? 'sage' : 'amber'} size="sm">
                  {m.status}
                </Badge>
                {m.dealStatus === 'Confirmed' && (
                  <Badge variant="emerald" size="sm">
                    <Handshake className="w-3 h-3 mr-1" />
                    Deal Confirmed
                  </Badge>
                )}
                {m.dealStatus === 'Not Confirmed' && (
                  <Badge variant="red" size="sm">No Deal</Badge>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>
      <StartupOversightModal
        isOpen={oversightModalOpen}
        onClose={() => setOversightModalOpen(false)}
        startup={oversightStartup}
        onToggleVerify={(s) => {
          handleToggleStartupVerify(s);
          setOversightStartup((prev) => (prev && prev._id === s._id ? { ...prev, isVerified: !s.isVerified } : prev));
        }}
        onToggleFeature={(s) => {
          handleToggleStartupFeature(s);
          setOversightStartup((prev) => (prev && prev._id === s._id ? { ...prev, isFeatured: !s.isFeatured } : prev));
        }}
        onDeckDeleted={loadAdminData}
      />
    </div>
    </DashboardLayout>
  );
}

