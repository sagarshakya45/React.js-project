'use client';
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Compass,
  Sparkles,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import DashboardLayout from '@/layouts/DashboardLayout';
import InvestorCard from '@/components/investor/InvestorCard';
import InvestorFilters from '@/components/investor/InvestorFilters';
import StartupCard from '@/components/startup/StartupCard';
import BookingModal from '@/components/meetings/BookingModal';
import StartupOversightModal from '@/components/admin/StartupOversightModal';
import Button from '@/components/ui/Button';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { resolveDeckPdfUrl } from '@/lib/pdfStorage';

export default function DiscoverPage() {
  const router = useRouter();
  const [role, setRole] = useState(null);
  const [investors, setInvestors] = useState([]);
  const [startups, setStartups] = useState([]);
  const [matchesMap, setMatchesMap] = useState({});
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    search: '',
    industry: 'All',
    stage: 'All',
    location: 'All',
    sortBy: 'recent',
  });

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  const [selectedInvestorForBooking, setSelectedInvestorForBooking] = useState(null);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);

  // Admin oversight modal & filter
  const [oversightStartup, setOversightStartup] = useState(null);
  const [oversightModalOpen, setOversightModalOpen] = useState(false);
  const [adminQuickFilter, setAdminQuickFilter] = useState('all'); // 'all' | 'unverified' | 'verified' | 'featured' | 'hasDeck'
  const [decksMap, setDecksMap] = useState({});

  const isAdmin = role === 'admin';
  const isInvestorView = role === 'investor' || isAdmin;

  const loadData = async () => {
    try {
      const meRes = await fetch('/api/auth/me');
      const me = meRes.ok ? await meRes.json() : {};
      const userRole = me.user?.role || 'startup';
      setRole(userRole);

      const showStartups = userRole === 'investor' || userRole === 'admin';

      if (showStartups) {
        const [stpRes, favRes, deckRes] = await Promise.all([
          fetch('/api/startups'),
          fetch('/api/favorites'),
          fetch('/api/pitch-decks'),
        ]);
        const stpData = stpRes.ok ? await stpRes.json() : { startups: [] };
        const favData = favRes.ok ? await favRes.json() : { favorites: [] };
        const deckData = deckRes.ok ? await deckRes.json() : { decks: [] };

        const dMap = {};
        (deckData.decks || []).forEach((d) => {
          if (d.startupId) {
            dMap[d.startupId.toString()] = (dMap[d.startupId.toString()] || 0) + 1;
          }
        });
        setDecksMap(dMap);

        const sorted = [...(stpData.startups || [])].sort((a, b) => {
          const dateA = new Date(a.createdAt || 0).getTime();
          const dateB = new Date(b.createdAt || 0).getTime();
          return dateB - dateA;
        });
        setStartups(sorted);
        setFavorites(
          (favData.favorites || [])
            .filter((f) => f.targetType === 'startup')
            .map((f) => f.targetId.toString())
        );
        setFilters((prev) => ({ ...prev, sortBy: 'recent' }));
      } else {
        const [invRes, matchRes, favRes] = await Promise.all([
          fetch('/api/investors'),
          fetch('/api/investors/match'),
          fetch('/api/favorites'),
        ]);

        const invData = invRes.ok ? await invRes.json() : { investors: [] };
        const matchData = matchRes.ok ? await matchRes.json() : { matches: [] };
        const favData = favRes.ok ? await favRes.json() : { favorites: [] };

        setInvestors(invData.investors || []);

        const mMap = {};
        (matchData.matches || []).forEach((m) => {
          mMap[m.investor._id] = m;
        });
        setMatchesMap(mMap);

        setFavorites(
          (favData.favorites || [])
            .filter((f) => f.targetType === 'investor')
            .map((f) => f.targetId.toString())
        );
        setFilters((prev) => ({ ...prev, sortBy: 'match' }));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleFilterChange = (key, val) => {
    setFilters((prev) => ({ ...prev, [key]: val }));
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setFilters({
      search: '',
      industry: 'All',
      stage: 'All',
      location: 'All',
      sortBy: isInvestorView ? 'recent' : 'match',
    });
    setCurrentPage(1);
  };

  const handleToggleFavorite = async (targetId, targetType) => {
    try {
      const res = await fetch('/api/favorites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetType, targetId }),
      });
      if (res.ok) {
        setFavorites((prev) =>
          prev.includes(targetId)
            ? prev.filter((id) => id !== targetId)
            : [...prev, targetId]
        );
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleOpenBooking = (investor) => {
    setSelectedInvestorForBooking(investor);
    setBookingModalOpen(true);
  };

  const handleOpenMessage = async (recipientUserId, name) => {
    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipientId: recipientUserId,
          content: isInvestorView
            ? `Hello ${name}, I reviewed your startup profile and would like to connect.`
            : `Hello ${name}, I am interested in connecting regarding our pitch materials.`,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        router.push(data.conversationId ? `/messages?conversationId=${data.conversationId}` : '/messages');
      } else {
        router.push('/messages');
      }
    } catch (e) {
      router.push('/messages');
    }
  };

  const handleViewStartupDeck = async (startup) => {
    if (isAdmin) {
      setOversightStartup(startup);
      setOversightModalOpen(true);
      return;
    }
    try {
      let targetUrl = startup.pitchDeckUrl;
      let targetDeckId = null;

      // Check latest uploaded deck for this startup
      const res = await fetch(`/api/pitch-decks?startupId=${startup._id}`);
      if (res.ok) {
        const data = await res.json();
        if (data.decks && data.decks.length > 0) {
          targetUrl = data.decks[0].fileUrl;
          targetDeckId = data.decks[0]._id;
        }
      }

      if (!targetUrl) {
        alert(`No pitch deck PDF has been uploaded for ${startup.startupName} yet.`);
        return;
      }

      const { url, revoke } = await resolveDeckPdfUrl(targetUrl);
      if (!url) {
        alert('Pitch deck file URL is empty.');
        return;
      }
      window.open(url, '_blank', 'noopener,noreferrer');
      if (revoke) {
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      }
      if (targetDeckId) {
        fetch(`/api/pitch-decks/${targetDeckId}/track`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'view' }),
        }).catch(() => {});
      }
    } catch (err) {
      alert(err.message || 'Unable to open pitch deck PDF.');
    }
  };

  const handleAdminToggleVerify = async (startup) => {
    try {
      const res = await fetch(`/api/admin/startups/${startup._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isVerified: !startup.isVerified }),
      });
      if (res.ok) {
        setStartups((prev) =>
          prev.map((s) => (s._id === startup._id ? { ...s, isVerified: !startup.isVerified } : s))
        );
        setOversightStartup((prev) =>
          prev && prev._id === startup._id ? { ...prev, isVerified: !startup.isVerified } : prev
        );
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleAdminToggleFeature = async (startup) => {
    try {
      const res = await fetch(`/api/admin/startups/${startup._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isFeatured: !startup.isFeatured }),
      });
      if (res.ok) {
        setStartups((prev) =>
          prev.map((s) => (s._id === startup._id ? { ...s, isFeatured: !startup.isFeatured } : s))
        );
        setOversightStartup((prev) =>
          prev && prev._id === startup._id ? { ...prev, isFeatured: !startup.isFeatured } : prev
        );
      }
    } catch (e) {
      console.error(e);
    }
  };

  const filteredInvestors = investors
    .filter((inv) => {
      if (filters.search) {
        const q = filters.search.toLowerCase();
        const matchName = inv.fullName?.toLowerCase().includes(q);
        const matchOrg = inv.organization?.toLowerCase().includes(q);
        const matchBio = inv.biography?.toLowerCase().includes(q);
        if (!matchName && !matchOrg && !matchBio) return false;
      }
      if (filters.industry !== 'All') {
        const hasInd = inv.preferredIndustries?.some(
          (ind) => ind.toLowerCase() === filters.industry.toLowerCase()
        );
        if (!hasInd) return false;
      }
      if (filters.stage !== 'All') {
        const hasStg = inv.preferredStages?.some(
          (stg) => stg.toLowerCase() === filters.stage.toLowerCase()
        );
        if (!hasStg) return false;
      }
      if (filters.location !== 'All') {
        if (!inv.location?.toLowerCase().includes(filters.location.toLowerCase())) {
          return false;
        }
      }
      return true;
    })
    .sort((a, b) => {
      if (filters.sortBy === 'match') {
        const scoreA = matchesMap[a._id]?.matchPercentage || 0;
        const scoreB = matchesMap[b._id]?.matchPercentage || 0;
        return scoreB - scoreA;
      }
      if (filters.sortBy === 'checkSize') {
        return (b.checkSizeMax || 0) - (a.checkSizeMax || 0);
      }
      return (a.fullName || '').localeCompare(b.fullName || '');
    });

  const filteredStartups = startups
    .filter((s) => {
      if (filters.search) {
        const q = filters.search.toLowerCase();
        const matchName = s.startupName?.toLowerCase().includes(q);
        const matchFounder = s.founderName?.toLowerCase().includes(q);
        const matchDesc = s.description?.toLowerCase().includes(q);
        if (!matchName && !matchFounder && !matchDesc) return false;
      }
      if (filters.industry !== 'All') {
        if (s.industry?.toLowerCase() !== filters.industry.toLowerCase()) return false;
      }
      if (filters.stage !== 'All') {
        if (s.startupStage?.toLowerCase() !== filters.stage.toLowerCase()) return false;
      }
      if (filters.location !== 'All') {
        if (!s.location?.toLowerCase().includes(filters.location.toLowerCase())) return false;
      }
      if (isAdmin && adminQuickFilter !== 'all') {
        if (adminQuickFilter === 'unverified' && s.isVerified) return false;
        if (adminQuickFilter === 'verified' && !s.isVerified) return false;
        if (adminQuickFilter === 'featured' && !s.isFeatured) return false;
        if (adminQuickFilter === 'hasDeck' && !s.pitchDeckUrl && !decksMap[s._id?.toString()]) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (filters.sortBy === 'funding') {
        return (b.fundingRequired || 0) - (a.fundingRequired || 0);
      }
      if (filters.sortBy === 'name') {
        return (a.startupName || '').localeCompare(b.startupName || '');
      }
      // Default / recent
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    });

  const activeList = isInvestorView ? filteredStartups : filteredInvestors;
  const totalPages = Math.ceil(activeList.length / itemsPerPage) || 1;
  const paginatedList = activeList.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  if (loading) {
    return (
      <DashboardLayout>
        <LoadingSpinner
          fullScreen
          label={isInvestorView ? 'Loading startup directory...' : 'Loading investor directory...'}
        />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-8 max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-sage/60">
          <div>
            <h1 className="text-2xl font-extrabold text-charcoal tracking-tight flex items-center gap-2">
              <span>
                {isAdmin
                  ? 'Startup Oversight & Compliance Directory'
                  : isInvestorView
                  ? 'Startup Discovery & Pipeline Screening'
                  : 'Investor Discovery & Weighted Matching'}
              </span>
            </h1>
            <p className="text-xs text-charcoal-muted mt-1">
              {isAdmin
                ? 'Audit registered ventures, inspect uploaded pitch decks, and manage verification or featured status.'
                : isInvestorView
                ? 'Browse recently added ventures, filter by sector and stage, and shortlist founders for diligence.'
                : 'Screen active angel syndicates, institutional general partners, and verified check writers.'}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-charcoal-muted">Sort by:</span>
            <select
              value={filters.sortBy}
              onChange={(e) => setFilters({ ...filters, sortBy: e.target.value })}
              className="bg-white border border-sage-dark/60 rounded-xl px-3 py-1.5 text-xs font-semibold text-charcoal focus:outline-none focus:border-forest"
            >
              {isInvestorView ? (
                <>
                  <option value="recent">Recently Added</option>
                  <option value="funding">Funding Ask (₹ Max)</option>
                  <option value="name">Startup Name (A-Z)</option>
                </>
              ) : (
                <>
                  <option value="match">Match Score (Highest)</option>
                  <option value="checkSize">Ticket Size (₹ Max)</option>
                  <option value="name">Partner Name (A-Z)</option>
                </>
              )}
            </select>
          </div>
        </div>

        <InvestorFilters
          filters={filters}
          onChange={handleFilterChange}
          onReset={handleResetFilters}
          mode={isInvestorView ? 'startup' : 'investor'}
        />

        {isAdmin && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-white border border-sage/60 shadow-sm">
                <span className="text-[10px] text-charcoal-muted uppercase block">Total Startups</span>
                <span className="text-xl font-extrabold text-charcoal mt-0.5 block">{startups.length}</span>
              </div>
              <div className="p-3.5 rounded-2xl bg-white border border-sage/60 shadow-sm">
                <span className="text-[10px] text-emerald-hover uppercase block">Verified</span>
                <span className="text-xl font-extrabold text-emerald mt-0.5 block">
                  {startups.filter((s) => s.isVerified).length}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-white border border-sage/60 shadow-sm">
                <span className="text-[10px] text-amber-700 uppercase block">Needs Verification</span>
                <span className="text-xl font-extrabold text-amber-600 mt-0.5 block">
                  {startups.filter((s) => !s.isVerified).length}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-white border border-sage/60 shadow-sm">
                <span className="text-[10px] text-gold-dark uppercase block">Featured</span>
                <span className="text-xl font-extrabold text-charcoal mt-0.5 block">
                  {startups.filter((s) => s.isFeatured).length}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-white border border-sage/60 shadow-sm">
                <span className="text-[10px] text-forest uppercase block">With Pitch Deck</span>
                <span className="text-xl font-extrabold text-forest mt-0.5 block">
                  {startups.filter((s) => s.pitchDeckUrl || decksMap[s._id?.toString()]).length}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {[
                { key: 'all', label: 'All Startups' },
                { key: 'unverified', label: 'Unverified' },
                { key: 'verified', label: 'Verified' },
                { key: 'featured', label: 'Featured' },
                { key: 'hasDeck', label: 'Has Pitch Deck' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setAdminQuickFilter(tab.key);
                    setCurrentPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                    adminQuickFilter === tab.key
                      ? 'bg-forest text-white border-forest shadow-xs'
                      : 'bg-white text-charcoal border-sage hover:border-emerald'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between text-xs text-charcoal-muted">
          <span>
            Showing <strong className="text-charcoal">{activeList.length}</strong>{' '}
            {isInvestorView ? 'startups' : 'accredited partners'}
          </span>
          <span className="font-semibold text-forest flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-emerald" />
            {isInvestorView ? 'Newest ventures listed first' : 'Transparent 0-100 Compatibility Weights Active'}
          </span>
        </div>

        {paginatedList.length === 0 ? (
          <div className="p-16 text-center bg-white rounded-3xl border border-sage/60">
            <Compass className="w-10 h-10 text-forest mx-auto mb-2 opacity-50" />
            <h4 className="text-base font-bold text-charcoal">
              {isInvestorView
                ? 'No startups match your filter query'
                : 'No investors match your filter query'}
            </h4>
            <p className="text-xs text-charcoal-muted mt-1 max-w-md mx-auto">
              Try adjusting your industry sector, location, or stage criteria to explore additional results.
            </p>
            <Button size="sm" variant="outline" className="mt-4" onClick={handleResetFilters}>
              Reset All Filters
            </Button>
          </div>
        ) : isInvestorView ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {paginatedList.map((startup) => (
              <StartupCard
                key={startup._id}
                startup={startup}
                isAdmin={isAdmin}
                isFavorite={!isAdmin && favorites.includes(startup._id.toString())}
                onToggleFavorite={!isAdmin ? (id) => handleToggleFavorite(id, 'startup') : undefined}
                onMessage={!isAdmin ? (s) => handleOpenMessage(s.userId, s.founderName || s.startupName) : undefined}
                onCompare={!isAdmin ? () => router.push('/compare') : undefined}
                onViewDeck={handleViewStartupDeck}
                onToggleVerify={isAdmin ? handleAdminToggleVerify : undefined}
                onToggleFeature={isAdmin ? handleAdminToggleFeature : undefined}
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {paginatedList.map((investor) => (
              <InvestorCard
                key={investor._id}
                investor={investor}
                matchData={matchesMap[investor._id]}
                isFavorite={favorites.includes(investor._id.toString())}
                onToggleFavorite={(id) => handleToggleFavorite(id, 'investor')}
                onBookMeeting={handleOpenBooking}
                onMessage={(inv) => handleOpenMessage(inv.userId, inv.fullName)}
              />
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="pt-6 border-t border-sage/60 flex items-center justify-between">
            <span className="text-xs text-charcoal-muted">
              Page {currentPage} of {totalPages}
            </span>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                disabled={currentPage === 1}
              >
                <ChevronLeft className="w-4 h-4 mr-1" />
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                disabled={currentPage === totalPages}
              >
                Next
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        )}

        {!isInvestorView && (
          <BookingModal
            isOpen={bookingModalOpen}
            onClose={() => setBookingModalOpen(false)}
            investor={selectedInvestorForBooking}
            onBookingSuccess={() => {
              router.push('/meetings');
            }}
          />
        )}

        {isAdmin && (
          <StartupOversightModal
            isOpen={oversightModalOpen}
            onClose={() => setOversightModalOpen(false)}
            startup={oversightStartup}
            onToggleVerify={handleAdminToggleVerify}
            onToggleFeature={handleAdminToggleFeature}
            onMessageFounder={(s) => handleOpenMessage(s.userId, s.founderName || s.startupName)}
            onDeckDeleted={loadData}
          />
        )}
      </div>
    </DashboardLayout>
  );
}
