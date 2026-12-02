'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  User,
  Building,
  IndianRupee,
  Globe,
  MapPin,
  Calendar,
  Save,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ShieldCheck,
  TrendingUp,
  Users,
  ArrowRight,
  Lock,
} from 'lucide-react';
import DashboardLayout from '@/layouts/DashboardLayout';
import Card from '@/components/ui/Card';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import Button from '@/components/ui/Button';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import Badge from '@/components/ui/Badge';

export default function ProfilePage() {
  const [user, setUser] = useState(null);
  const [profileType, setProfileType] = useState('startup'); // 'startup' | 'investor' | 'admin'
  const [adminStats, setAdminStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Admin form fields
  const [adminForm, setAdminForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    title: 'Platform Administrator',
    department: 'Platform Governance & Compliance',
    location: 'Bengaluru, India',
    bio: '',
    governanceSettings: {
      requireVerificationForPitches: true,
      notifyOnNewDossiers: true,
      auditLoggingEnabled: true,
    },
  });

  // Startup form fields
  const [startupForm, setStartupForm] = useState({
    startupName: '',
    founderName: '',
    industry: 'AI & Machine Learning',
    description: '',
    website: '',
    location: '',
    foundedYear: 2024,
    teamSize: '5-10',
    startupStage: 'Seed',
    businessModel: 'B2B SaaS',
    targetAudience: '',
    fundingRequired: 0,
    fundingRaised: 0,
    currentValuation: 0,
  });

  // Investor form fields
  const [investorForm, setInvestorForm] = useState({
    fullName: '',
    organization: '',
    title: 'Managing Partner',
    biography: '',
    location: '',
    checkSizeMin: 250000,
    checkSizeMax: 2000000,
    preferredIndustries: ['AI & Machine Learning', 'FinTech'],
    preferredStages: ['Seed', 'Series A'],
  });

  useEffect(() => {
    async function fetchProfile() {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
          const role = data.user.role;
          setProfileType(role === 'admin' ? 'admin' : role === 'investor' ? 'investor' : 'startup');

          if (role === 'admin') {
            setAdminForm({
              fullName: data.user.fullName || 'Platform Admin',
              email: data.user.email || '',
              phone: data.user.phone || '',
              title: data.user.title || 'Platform Administrator',
              department: data.user.department || 'Platform Governance & Compliance',
              location: data.user.location || 'Bengaluru, India',
              bio: data.user.bio || 'Overseeing accredited investor onboarding, founder KYC verification, and institutional deal compliance.',
              governanceSettings: {
                requireVerificationForPitches: data.user.governanceSettings?.requireVerificationForPitches ?? true,
                notifyOnNewDossiers: data.user.governanceSettings?.notifyOnNewDossiers ?? true,
                auditLoggingEnabled: data.user.governanceSettings?.auditLoggingEnabled ?? true,
              },
            });
            try {
              const statsRes = await fetch('/api/admin/stats');
              if (statsRes.ok) {
                const statsData = await statsRes.json();
                setAdminStats(statsData.stats || null);
              }
            } catch (e) {}
          } else if (data.profile) {
            if (data.user.role === 'investor') {
              setInvestorForm({
                fullName: data.profile.fullName || data.user.fullName,
                organization: data.profile.organization || '',
                title: data.profile.title || 'Partner',
                biography: data.profile.biography || '',
                location: data.profile.location || '',
                checkSizeMin: data.profile.checkSizeMin || 250000,
                checkSizeMax: data.profile.checkSizeMax || 2000000,
                preferredIndustries: data.profile.preferredIndustries || ['AI & Machine Learning'],
                preferredStages: data.profile.preferredStages || ['Seed'],
              });
            } else {
              setStartupForm({
                startupName: data.profile.startupName || '',
                founderName: data.profile.founderName || data.user.fullName,
                industry: data.profile.industry || 'AI & Machine Learning',
                description: data.profile.description || '',
                website: data.profile.website || '',
                location: data.profile.location || '',
                foundedYear: data.profile.foundedYear || 2024,
                teamSize: data.profile.teamSize || '5-10',
                startupStage: data.profile.startupStage || 'Seed',
                businessModel: data.profile.businessModel || 'B2B SaaS',
                targetAudience: data.profile.targetAudience || '',
                fundingRequired: Number(data.profile.fundingRequired ?? 0),
                fundingRaised: Number(data.profile.fundingRaised ?? 0),
                currentValuation: Number(data.profile.currentValuation ?? 0),
              });
            }
          }
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }

    fetchProfile();
  }, []);

  const handleStartupSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');

    try {
      const res = await fetch('/api/startups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(startupForm),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to update startup profile');
      }

      setMessage('Startup institutional profile saved successfully!');
      setTimeout(() => setMessage(''), 4000);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleInvestorSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');

    try {
      const res = await fetch('/api/investors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(investorForm),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to update investor thesis');
      }

      setMessage('Investor thesis and ticket parameters saved successfully!');
      setTimeout(() => setMessage(''), 4000);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleAdminSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');

    try {
      const res = await fetch('/api/auth/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: adminForm.fullName,
          phone: adminForm.phone,
          title: adminForm.title,
          department: adminForm.department,
          location: adminForm.location,
          bio: adminForm.bio,
          governanceSettings: adminForm.governanceSettings,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to update administrator profile');
      }

      setUser(data.user);
      setMessage('Administrator profile and governance preferences saved successfully!');
      setTimeout(() => setMessage(''), 4000);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const industriesList = [
    'AI & Machine Learning',
    'FinTech',
    'CleanTech & Energy',
    'SaaS & Enterprise',
    'HealthTech',
    'Cybersecurity',
    'EdTech',
    'BioTech',
    'E-Commerce & Retail',
    'AgriTech',
    'Other',
  ];

  const stagesList = ['Ideation', 'Pre-Seed', 'Seed', 'Series A', 'Series B+'];

  if (loading) return <DashboardLayout><LoadingSpinner fullScreen label="Loading profile details..." /></DashboardLayout>;
  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-sage/60">
          <div>
            <h1 className="text-2xl font-extrabold text-charcoal tracking-tight">
              {profileType === 'admin'
                ? 'Administrator Profile & Governance'
                : profileType === 'investor'
                ? 'Investor Thesis & Profile'
                : 'Startup Venture Profile'}
            </h1>
            <p className="text-xs text-charcoal-muted mt-1">
              {profileType === 'admin'
                ? 'Manage your compliance officer identity, contact details, and platform governance preferences.'
                : profileType === 'investor'
                ? 'Configure your investment ticket range, stage preferences, and sector thesis.'
                : 'Manage verified business model metrics, valuation caps, and company information.'}
            </p>
          </div>

          <Badge variant={profileType === 'admin' ? 'forest' : 'gold'} size="lg">
            <ShieldCheck className="w-4 h-4 text-gold-dark" />
            {profileType === 'admin' ? 'Platform Super Admin' : 'Verified Accreditation'}
          </Badge>
        </div>

        {message && (
          <div className="p-4 rounded-2xl bg-emerald/15 border border-emerald/30 text-emerald-hover text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{message}</span>
          </div>
        )}

        {error && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            <span>{error}</span>
          </div>
        )}

        {/* Profile Content */}
        {profileType === 'admin' ? (
          <div className="space-y-6">
            {/* Platform Oversight Snapshot */}
            <Card className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-sage/40">
                <div>
                  <h3 className="text-sm font-bold text-charcoal uppercase tracking-wider">
                    Platform Governance Snapshot
                  </h3>
                  <p className="text-xs text-charcoal-muted mt-0.5">
                    Live administrative overview & quick compliance shortcuts
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Link href="/dashboard/admin">
                    <Button size="sm" variant="primary">
                      Admin Console
                      <ArrowRight className="w-3.5 h-3.5 ml-1" />
                    </Button>
                  </Link>
                  <Link href="/dashboard/admin#verifications">
                    <Button size="sm" variant="secondary">
                      Verification Queue
                    </Button>
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-ivory border border-sage/60">
                  <span className="text-[10px] text-charcoal-muted uppercase block">Registered Users</span>
                  <span className="text-xl font-extrabold text-charcoal mt-0.5 block">
                    {adminStats?.totalUsers ?? '—'}
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-ivory border border-sage/60">
                  <span className="text-[10px] text-charcoal-muted uppercase block">Pending KYC / Dossiers</span>
                  <span className="text-xl font-extrabold text-amber-600 mt-0.5 block">
                    {adminStats?.pendingVerifications ?? '—'}
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-ivory border border-sage/60">
                  <span className="text-[10px] text-charcoal-muted uppercase block">Startups & Investors</span>
                  <span className="text-xl font-extrabold text-forest mt-0.5 block">
                    {adminStats ? `${adminStats.totalStartups} / ${adminStats.totalInvestors}` : '—'}
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-ivory border border-sage/60">
                  <span className="text-[10px] text-charcoal-muted uppercase block">Total Pitch Meetings</span>
                  <span className="text-xl font-extrabold text-emerald-hover mt-0.5 block">
                    {adminStats?.totalMeetings ?? '—'}
                  </span>
                </div>
              </div>
            </Card>

            {/* Admin Identity & Governance Form */}
            <form onSubmit={handleAdminSave} className="space-y-6">
              <Card className="space-y-4">
                <h3 className="text-sm font-bold text-charcoal uppercase tracking-wider pb-2 border-b border-sage/40">
                  Administrator Identity & Contact Details
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Full Name"
                    value={adminForm.fullName}
                    onChange={(e) => setAdminForm({ ...adminForm, fullName: e.target.value })}
                    required
                  />

                  <Input
                    label="Official Admin Email"
                    value={adminForm.email}
                    disabled
                  />

                  <Input
                    label="Contact Phone"
                    value={adminForm.phone}
                    onChange={(e) => setAdminForm({ ...adminForm, phone: e.target.value })}
                    placeholder="+91 98765 43210"
                  />

                  <Input
                    label="Administrative Title"
                    value={adminForm.title}
                    onChange={(e) => setAdminForm({ ...adminForm, title: e.target.value })}
                    placeholder="e.g. Platform Administrator"
                    required
                  />

                  <Input
                    label="Department / Division"
                    value={adminForm.department}
                    onChange={(e) => setAdminForm({ ...adminForm, department: e.target.value })}
                    placeholder="e.g. Platform Governance & Compliance"
                    required
                  />

                  <Input
                    label="Office Location"
                    value={adminForm.location}
                    onChange={(e) => setAdminForm({ ...adminForm, location: e.target.value })}
                    placeholder="e.g. Bengaluru, India"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-charcoal uppercase tracking-wider mb-1.5">
                    Compliance & Governance Responsibilities
                  </label>
                  <textarea
                    rows={3}
                    className="w-full bg-white border border-sage-dark/60 rounded-xl p-3 text-sm text-charcoal focus:outline-none focus:border-forest focus:ring-2 focus:ring-forest/20"
                    value={adminForm.bio}
                    onChange={(e) => setAdminForm({ ...adminForm, bio: e.target.value })}
                    placeholder="Describe your administrative scope and compliance responsibilities..."
                  />
                </div>
              </Card>

              <Card className="space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-sage/40">
                  <Lock className="w-4 h-4 text-forest" />
                  <h3 className="text-sm font-bold text-charcoal uppercase tracking-wider">
                    Platform Governance & Security Controls
                  </h3>
                </div>

                <div className="space-y-3 text-xs">
                  <label className="flex items-center justify-between p-3.5 rounded-2xl bg-ivory border border-sage/60 cursor-pointer">
                    <div>
                      <span className="font-bold text-charcoal block">Require KYC Verification Before Pitch Booking</span>
                      <span className="text-charcoal-muted">Enforce compliance approval before startups can schedule investor meetings.</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={adminForm.governanceSettings.requireVerificationForPitches}
                      onChange={(e) =>
                        setAdminForm({
                          ...adminForm,
                          governanceSettings: {
                            ...adminForm.governanceSettings,
                            requireVerificationForPitches: e.target.checked,
                          },
                        })
                      }
                      className="w-4 h-4 accent-forest rounded"
                    />
                  </label>

                  <label className="flex items-center justify-between p-3.5 rounded-2xl bg-ivory border border-sage/60 cursor-pointer">
                    <div>
                      <span className="font-bold text-charcoal block">Notify on New Accreditation Dossiers</span>
                      <span className="text-charcoal-muted">Receive immediate alerts when founders or VCs submit verification documents.</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={adminForm.governanceSettings.notifyOnNewDossiers}
                      onChange={(e) =>
                        setAdminForm({
                          ...adminForm,
                          governanceSettings: {
                            ...adminForm.governanceSettings,
                            notifyOnNewDossiers: e.target.checked,
                          },
                        })
                      }
                      className="w-4 h-4 accent-forest rounded"
                    />
                  </label>

                  <label className="flex items-center justify-between p-3.5 rounded-2xl bg-ivory border border-sage/60 cursor-pointer">
                    <div>
                      <span className="font-bold text-charcoal block">Immutable Audit Logging</span>
                      <span className="text-charcoal-muted">Record all verification approvals, rejections, and deal confirmations.</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={adminForm.governanceSettings.auditLoggingEnabled}
                      onChange={(e) =>
                        setAdminForm({
                          ...adminForm,
                          governanceSettings: {
                            ...adminForm.governanceSettings,
                            auditLoggingEnabled: e.target.checked,
                          },
                        })
                      }
                      className="w-4 h-4 accent-forest rounded"
                    />
                  </label>
                </div>
              </Card>

              <div className="flex justify-end">
                <Button type="submit" variant="primary" size="lg" isLoading={saving}>
                  <Save className="w-4 h-4 mr-1" />
                  Save Admin Profile
                </Button>
              </div>
            </form>
          </div>
        ) : profileType === 'investor' ? (
          /* Investor Form */
          <form onSubmit={handleInvestorSave} className="space-y-6">
            <Card className="space-y-4">
              <h3 className="text-sm font-bold text-charcoal uppercase tracking-wider pb-2 border-b border-sage/40">
                Partner Identity & Firm Details
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Full Name"
                  value={investorForm.fullName}
                  onChange={(e) => setInvestorForm({ ...investorForm, fullName: e.target.value })}
                  required
                />

                <Input
                  label="Venture Capital Firm / Syndicate"
                  value={investorForm.organization}
                  onChange={(e) => setInvestorForm({ ...investorForm, organization: e.target.value })}
                  placeholder="e.g. Apex Horizon Ventures"
                  required
                />

                <Input
                  label="Partner Title"
                  value={investorForm.title}
                  onChange={(e) => setInvestorForm({ ...investorForm, title: e.target.value })}
                  required
                />

                <Input
                  label="Headquarters / Location"
                  value={investorForm.location}
                  onChange={(e) => setInvestorForm({ ...investorForm, location: e.target.value })}
                  placeholder="e.g. San Francisco, CA"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal uppercase tracking-wider mb-1.5">
                  Investment Biography & Thesis Summary
                </label>
                <textarea
                  rows={4}
                  className="w-full bg-white border border-sage-dark/60 rounded-xl p-3 text-sm text-charcoal focus:outline-none focus:border-forest focus:ring-2 focus:ring-forest/20"
                  value={investorForm.biography}
                  onChange={(e) => setInvestorForm({ ...investorForm, biography: e.target.value })}
                  required
                />
              </div>
            </Card>

            <Card className="space-y-4">
              <h3 className="text-sm font-bold text-charcoal uppercase tracking-wider pb-2 border-b border-sage/40">
                Deployment Parameters
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Minimum Check Size (₹ INR)"
                  type="number"
                  value={investorForm.checkSizeMin}
                  onChange={(e) => setInvestorForm({ ...investorForm, checkSizeMin: Number(e.target.value) })}
                  required
                />

                <Input
                  label="Maximum Check Size (₹ INR)"
                  type="number"
                  value={investorForm.checkSizeMax}
                  onChange={(e) => setInvestorForm({ ...investorForm, checkSizeMax: Number(e.target.value) })}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal uppercase tracking-wider mb-2">
                  Preferred Sectors
                </label>
                <div className="flex flex-wrap gap-2">
                  {industriesList.map((ind) => {
                    const isSelected = investorForm.preferredIndustries.includes(ind);
                    return (
                      <button
                        type="button"
                        key={ind}
                        onClick={() => {
                          const updated = isSelected
                            ? investorForm.preferredIndustries.filter((i) => i !== ind)
                            : [...investorForm.preferredIndustries, ind];
                          setInvestorForm({ ...investorForm, preferredIndustries: updated });
                        }}
                        className={`text-xs px-3 py-1.5 rounded-xl border transition-all ${
                          isSelected
                            ? 'bg-forest text-white border-forest shadow-xs'
                            : 'bg-white text-charcoal border-sage hover:border-emerald'
                        }`}
                      >
                        {ind}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal uppercase tracking-wider mb-2">
                  Preferred Investment Stages
                </label>
                <div className="flex flex-wrap gap-2">
                  {stagesList.map((stg) => {
                    const isSelected = investorForm.preferredStages.includes(stg);
                    return (
                      <button
                        type="button"
                        key={stg}
                        onClick={() => {
                          const updated = isSelected
                            ? investorForm.preferredStages.filter((s) => s !== stg)
                            : [...investorForm.preferredStages, stg];
                          setInvestorForm({ ...investorForm, preferredStages: updated });
                        }}
                        className={`text-xs px-3 py-1.5 rounded-xl border transition-all ${
                          isSelected
                            ? 'bg-emerald text-white border-emerald shadow-xs'
                            : 'bg-white text-charcoal border-sage hover:border-emerald'
                        }`}
                      >
                        {stg}
                      </button>
                    );
                  })}
                </div>
              </div>
            </Card>

            <div className="flex justify-end">
              <Button type="submit" variant="primary" size="lg" isLoading={saving}>
                <Save className="w-4 h-4 mr-1" />
                Save Investor Thesis
              </Button>
            </div>
          </form>
        ) : (
          /* Startup Founder Form */
          <form onSubmit={handleStartupSave} className="space-y-6">
            <Card className="space-y-4">
              <h3 className="text-sm font-bold text-charcoal uppercase tracking-wider pb-2 border-b border-sage/40">
                Company & Founder Identity
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Startup Name"
                  value={startupForm.startupName}
                  onChange={(e) => setStartupForm({ ...startupForm, startupName: e.target.value })}
                  placeholder="e.g. Zenith AI"
                  required
                />

                <Input
                  label="Founder / CEO Name"
                  value={startupForm.founderName}
                  onChange={(e) => setStartupForm({ ...startupForm, founderName: e.target.value })}
                  required
                />

                <Select
                  label="Industry Vertical"
                  value={startupForm.industry}
                  onChange={(e) => setStartupForm({ ...startupForm, industry: e.target.value })}
                  options={industriesList.map((i) => ({ value: i, label: i }))}
                />

                <Select
                  label="Current Startup Stage"
                  value={startupForm.startupStage}
                  onChange={(e) => setStartupForm({ ...startupForm, startupStage: e.target.value })}
                  options={stagesList.map((s) => ({ value: s, label: s }))}
                />

                <Input
                  label="Website URL"
                  value={startupForm.website}
                  onChange={(e) => setStartupForm({ ...startupForm, website: e.target.value })}
                  placeholder="https://zenithai.com"
                />

                <Input
                  label="Headquarters Location"
                  value={startupForm.location}
                  onChange={(e) => setStartupForm({ ...startupForm, location: e.target.value })}
                  placeholder="e.g. San Francisco, CA"
                  required
                />

                <Input
                  label="Founded Year"
                  type="number"
                  value={startupForm.foundedYear}
                  onChange={(e) => setStartupForm({ ...startupForm, foundedYear: Number(e.target.value) })}
                  required
                />

                <Input
                  label="Team Size"
                  value={startupForm.teamSize}
                  onChange={(e) => setStartupForm({ ...startupForm, teamSize: e.target.value })}
                  placeholder="e.g. 8-15"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal uppercase tracking-wider mb-1.5">
                  Executive Description
                </label>
                <textarea
                  rows={4}
                  className="w-full bg-white border border-sage-dark/60 rounded-xl p-3 text-sm text-charcoal focus:outline-none focus:border-forest focus:ring-2 focus:ring-forest/20"
                  value={startupForm.description}
                  onChange={(e) => setStartupForm({ ...startupForm, description: e.target.value })}
                  placeholder="Describe your core product, enterprise problem, and differentiation..."
                  required
                />
              </div>
            </Card>

            <Card className="space-y-4">
              <h3 className="text-sm font-bold text-charcoal uppercase tracking-wider pb-2 border-b border-sage/40">
                Capital Ask & Valuation Framework
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Funding Target / Round Ask (₹ INR)"
                  type="number"
                  value={startupForm.fundingRequired}
                  onChange={(e) => setStartupForm({ ...startupForm, fundingRequired: Number(e.target.value) })}
                  required
                />

                <Input
                  label="Capital Raised So Far (₹ INR)"
                  type="number"
                  value={startupForm.fundingRaised}
                  onChange={(e) => setStartupForm({ ...startupForm, fundingRaised: Number(e.target.value) })}
                  required
                />

                <Input
                  label="Current Pre-Money Valuation (₹ INR)"
                  type="number"
                  value={startupForm.currentValuation}
                  onChange={(e) => setStartupForm({ ...startupForm, currentValuation: Number(e.target.value) })}
                  required
                />

                <Input
                  label="Business Model"
                  value={startupForm.businessModel}
                  onChange={(e) => setStartupForm({ ...startupForm, businessModel: e.target.value })}
                  placeholder="e.g. B2B SaaS / Enterprise"
                  required
                />

                <Input
                  label="Target Audience"
                  value={startupForm.targetAudience}
                  onChange={(e) => setStartupForm({ ...startupForm, targetAudience: e.target.value })}
                  placeholder="e.g. Mid-market fintechs and banks"
                  required
                />
              </div>
            </Card>

            <div className="flex justify-end">
              <Button type="submit" variant="primary" size="lg" isLoading={saving}>
                <Save className="w-4 h-4 mr-1" />
                Save Startup Profile
              </Button>
            </div>
          </form>
        )}
      </div>
    </DashboardLayout>
  );
}

