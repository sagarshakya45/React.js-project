'use client';
import React, { useState, useEffect } from 'react';
import { ShieldCheck, CheckCircle2, Clock, XCircle } from 'lucide-react';
import DashboardLayout from '@/layouts/DashboardLayout';
import VerificationTable from '@/components/admin/VerificationTable';
import Badge from '@/components/ui/Badge';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

export default function VerificationQueuePage() {
  const [verifications, setVerifications] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  const loadVerifications = async () => {
    try {
      const res = await fetch('/api/admin/verify');
      if (res.ok) {
        const data = await res.json();
        setVerifications(data.verifications || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVerifications();
  }, []);

  const handleReviewVerification = async (verificationId, status) => {
    try {
      const res = await fetch('/api/admin/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          verificationId,
          status,
          adminNotes: 'Reviewed via Verification Queue.',
        }),
      });
      const data = await res.json();
      if (data.success) {
        setMessage(`Verification ${status.toLowerCase()} successfully.`);
        setTimeout(() => setMessage(''), 3000);
        loadVerifications();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const pendingCount = verifications.filter((v) => v.status === 'Pending').length;
  const approvedCount = verifications.filter((v) => v.status === 'Approved').length;
  const rejectedCount = verifications.filter((v) => v.status === 'Rejected').length;

  const filtered = verifications.filter((v) => {
    if (statusFilter !== 'All' && v.status !== statusFilter) return false;
    if (typeFilter !== 'All' && v.targetType !== typeFilter) return false;
    return true;
  });

  if (loading) {
    return (
      <DashboardLayout>
        <LoadingSpinner fullScreen label="Loading verification queue..." />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-8 max-w-6xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-sage/60">
          <div>
            <h1 className="text-2xl font-extrabold text-charcoal tracking-tight flex items-center gap-2">
              <ShieldCheck className="w-6 h-6 text-forest" />
              <span>Credential Verification Queue</span>
            </h1>
            <p className="text-xs text-charcoal-muted mt-1">
              Audit corporate filings, founder KYC, and accredited investor compliance dossiers.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-sage text-xs font-semibold bg-white focus:outline-none focus:border-forest"
            >
              <option value="All">All Entities</option>
              <option value="startup">Startups</option>
              <option value="investor">Investors</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-sage text-xs font-semibold bg-white focus:outline-none focus:border-forest"
            >
              <option value="All">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>
        </div>

        {message && (
          <div className="p-4 rounded-2xl bg-emerald/15 border border-emerald/30 text-emerald-hover text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{message}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-white border border-sage/60 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-[10px] text-amber-700 uppercase font-bold block">Pending Review</span>
              <span className="text-2xl font-extrabold text-amber-600 mt-0.5 block">{pendingCount}</span>
            </div>
            <Clock className="w-6 h-6 text-amber-500" />
          </div>
          <div className="p-4 rounded-2xl bg-white border border-sage/60 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-[10px] text-emerald-hover uppercase font-bold block">Approved</span>
              <span className="text-2xl font-extrabold text-emerald mt-0.5 block">{approvedCount}</span>
            </div>
            <CheckCircle2 className="w-6 h-6 text-emerald" />
          </div>
          <div className="p-4 rounded-2xl bg-white border border-sage/60 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-[10px] text-red-700 uppercase font-bold block">Rejected</span>
              <span className="text-2xl font-extrabold text-red-600 mt-0.5 block">{rejectedCount}</span>
            </div>
            <XCircle className="w-6 h-6 text-red-500" />
          </div>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-xs text-charcoal-muted">
            Showing <strong className="text-charcoal">{filtered.length}</strong> verification dossiers
          </span>
          <Badge variant="gold">{pendingCount} Pending</Badge>
        </div>

        <VerificationTable verifications={filtered} onReview={handleReviewVerification} />
      </div>
    </DashboardLayout>
  );
}
