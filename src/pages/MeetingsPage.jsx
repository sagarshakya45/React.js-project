'use client';
import React, { useState, useEffect } from 'react';
import {
  Calendar as CalendarIcon,
  Clock,
  Video,
  CheckCircle,
  XCircle,
  AlertCircle,
  User,
  Building,
  PlusCircle,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import DashboardLayout from '@/layouts/DashboardLayout';
import CalendarView from '@/components/meetings/CalendarView';
import RecentMeetings from '@/components/dashboard/RecentMeetings';
import BookingModal from '@/components/meetings/BookingModal';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import Modal from '@/components/ui/Modal';
import Input from '@/components/ui/Input';

export default function MeetingsPage() {
  const [user, setUser] = useState(null);
  const [meetings, setMeetings] = useState([]);
  const [investors, setInvestors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('calendar'); // 'calendar' | 'list'
  const [bookingOpen, setBookingOpen] = useState(false);
  const [selectedInvestor, setSelectedInvestor] = useState(null);
  const [actionMessage, setActionMessage] = useState('');

  // Post-Google Meet Deal Outcome Modal state
  const [dealModalOpen, setDealModalOpen] = useState(false);
  const [dealTargetMeeting, setDealTargetMeeting] = useState(null);
  const [dealDecision, setDealDecision] = useState('Confirmed');
  const [dealAmount, setDealAmount] = useState('');
  const [dealNotes, setDealNotes] = useState('');
  const [savingDeal, setSavingDeal] = useState(false);

  const loadMeetings = async () => {
    try {
      const [meRes, meetRes, invRes] = await Promise.all([
        fetch('/api/auth/me'),
        fetch('/api/meetings'),
        fetch('/api/investors'),
      ]);

      const me = meRes.ok ? await meRes.json() : {};
      const meetData = meetRes.ok ? await meetRes.json() : { meetings: [] };
      const invData = invRes.ok ? await invRes.json() : { investors: [] };

      setUser(me.user || null);
      setMeetings(meetData.meetings || []);
      setInvestors(invData.investors || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMeetings();
  }, []);

  const handleUpdateStatus = async (meetingId, status) => {
    try {
      const res = await fetch(`/api/meetings/${meetingId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (data.success) {
        setActionMessage(`Meeting marked as ${status}`);
        setTimeout(() => setActionMessage(''), 3000);
        loadMeetings();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleStartBooking = () => {
    if (investors.length > 0) {
      setSelectedInvestor(investors[0]);
      setBookingOpen(true);
    }
  };

  const handleOpenDealModal = (meeting, decision) => {
    setDealTargetMeeting(meeting);
    setDealDecision(decision);
    setDealAmount(meeting.dealAmount ? String(meeting.dealAmount) : '');
    setDealNotes(meeting.dealNotes || '');
    setDealModalOpen(true);
  };

  const handleSaveDealOutcome = async (e) => {
    e.preventDefault();
    if (!dealTargetMeeting) return;
    setSavingDeal(true);
    try {
      const res = await fetch(`/api/meetings/${dealTargetMeeting._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'Completed',
          dealStatus: dealDecision,
          dealAmount: dealDecision === 'Confirmed' ? Number(dealAmount) || 0 : 0,
          dealNotes,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setActionMessage(
          dealDecision === 'Confirmed'
            ? 'Deal marked as Confirmed after Google Meet!'
            : 'Deal marked as Not Confirmed.'
        );
        setTimeout(() => setActionMessage(''), 4000);
        setDealModalOpen(false);
        loadMeetings();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSavingDeal(false);
    }
  };

  const pendingCount = meetings.filter((m) => m.status === 'Pending').length;
  const acceptedCount = meetings.filter((m) => m.status === 'Accepted').length;
  const confirmedDealsCount = meetings.filter((m) => m.dealStatus === 'Confirmed').length;

  if (loading) return <DashboardLayout><LoadingSpinner fullScreen label="Loading your pitch calendar..." /></DashboardLayout>;
  return (
    <DashboardLayout>
      <div className="space-y-8 max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-sage/60">
          <div>
            <h1 className="text-2xl font-extrabold text-charcoal tracking-tight flex items-center gap-2">
              <span>Pitch Meeting & Calendar Synchronizer</span>
            </h1>
            <p className="text-xs text-charcoal-muted mt-1">
              Synchronize direct pitch slots with automated double-booking prevention and Google Meet integration.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="bg-white border border-sage rounded-xl p-1 flex items-center text-xs">
              <button
                onClick={() => setViewMode('calendar')}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                  viewMode === 'calendar' ? 'bg-forest text-white' : 'text-charcoal hover:bg-sage/40'
                }`}
              >
                Calendar View
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                  viewMode === 'list' ? 'bg-forest text-white' : 'text-charcoal hover:bg-sage/40'
                }`}
              >
                List View ({meetings.length})
              </button>
            </div>

            {user?.role === 'startup' && (
              <Button size="sm" variant="primary" onClick={handleStartBooking}>
                <PlusCircle className="w-4 h-4 mr-1" />
                Schedule Pitch
              </Button>
            )}
          </div>
        </div>

        {actionMessage && (
          <div className="p-4 rounded-2xl bg-emerald/15 border border-emerald/30 text-emerald-hover text-xs font-semibold flex items-center gap-2">
            <CheckCircle className="w-4 h-4" />
            <span>{actionMessage}</span>
          </div>
        )}

        {/* Stats Pill Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-2xl bg-white border border-sage/60 text-xs shadow-sm">
            <span className="text-[10px] text-charcoal-muted uppercase block">Total Sessions</span>
            <span className="text-xl font-extrabold text-charcoal mt-0.5 block">{meetings.length}</span>
          </div>
          <div className="p-3.5 rounded-2xl bg-white border border-sage/60 text-xs shadow-sm">
            <span className="text-[10px] text-emerald-hover uppercase block">Accepted / Confirmed</span>
            <span className="text-xl font-extrabold text-emerald mt-0.5 block">{acceptedCount}</span>
          </div>
          <div className="p-3.5 rounded-2xl bg-white border border-sage/60 text-xs shadow-sm">
            <span className="text-[10px] text-amber-700 uppercase block">Awaiting Decision</span>
            <span className="text-xl font-extrabold text-amber-600 mt-0.5 block">{pendingCount}</span>
          </div>
          <div className="p-3.5 rounded-2xl bg-white border border-sage/60 text-xs shadow-sm">
            <span className="text-[10px] text-forest uppercase block">Deals Confirmed</span>
            <span className="text-xl font-extrabold text-forest mt-0.5 block">{confirmedDealsCount}</span>
          </div>
        </div>

        {/* Calendar or List View */}
        {viewMode === 'calendar' ? (
          <div className="space-y-6">
            <CalendarView meetings={meetings} />

            <div className="space-y-3">
              <h3 className="text-base font-bold text-charcoal">Session Queue Details</h3>
              <RecentMeetings
                meetings={meetings}
                role={user?.role || 'startup'}
                onUpdateStatus={handleUpdateStatus}
                onUpdateDeal={handleOpenDealModal}
              />
            </div>
          </div>
        ) : (
          <Card className="space-y-4">
            <div className="pb-3 border-b border-sage/40">
              <h3 className="text-base font-bold text-charcoal">All Scheduled Meetings</h3>
              <p className="text-xs text-charcoal-muted">Filterable log of all investor interactions</p>
            </div>
            <RecentMeetings
              meetings={meetings}
              role={user?.role || 'startup'}
              onUpdateStatus={handleUpdateStatus}
              onUpdateDeal={handleOpenDealModal}
            />
          </Card>
        )}

        {/* Booking Modal */}
        <BookingModal
          isOpen={bookingOpen}
          onClose={() => setBookingOpen(false)}
          investor={selectedInvestor}
          investors={investors}
          onBookingSuccess={() => {
            loadMeetings();
          }}
        />

        {/* Post-Google Meet Deal Outcome Modal */}
        <Modal
          isOpen={dealModalOpen}
          onClose={() => setDealModalOpen(false)}
          title="Post-Google Meet Deal Confirmation"
          subtitle={dealTargetMeeting ? `${dealTargetMeeting.agenda} (${dealTargetMeeting.date})` : ''}
        >
          <form onSubmit={handleSaveDealOutcome} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setDealDecision('Confirmed')}
                className={`p-3 rounded-xl border text-xs font-bold transition-all ${
                  dealDecision === 'Confirmed'
                    ? 'bg-emerald/15 border-emerald text-emerald-hover'
                    : 'bg-white border-sage text-charcoal'
                }`}
              >
                Deal Confirmed
              </button>
              <button
                type="button"
                onClick={() => setDealDecision('Not Confirmed')}
                className={`p-3 rounded-xl border text-xs font-bold transition-all ${
                  dealDecision === 'Not Confirmed'
                    ? 'bg-red-50 border-red-300 text-red-700'
                    : 'bg-white border-sage text-charcoal'
                }`}
              >
                Deal Not Confirmed
              </button>
            </div>

            {dealDecision === 'Confirmed' && (
              <Input
                label="Committed Deal Amount (₹ INR, Optional)"
                type="number"
                value={dealAmount}
                onChange={(e) => setDealAmount(e.target.value)}
                placeholder="e.g. 2500000"
              />
            )}

            <div>
              <label className="block text-xs font-semibold text-charcoal uppercase tracking-wider mb-1.5">
                Post-Meet Notes (Optional)
              </label>
              <textarea
                rows={3}
                className="w-full bg-white border border-sage-dark/60 rounded-xl p-3 text-sm text-charcoal focus:outline-none focus:border-forest"
                value={dealNotes}
                onChange={(e) => setDealNotes(e.target.value)}
                placeholder="Summary of terms, next steps, or reason..."
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setDealModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" isLoading={savingDeal}>
                Save Deal Status
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </DashboardLayout>
  );
}

