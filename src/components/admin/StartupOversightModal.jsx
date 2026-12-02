'use client';
import React, { useState, useEffect } from 'react';
import {
  FileText,
  Download,
  ExternalLink,
  ShieldCheck,
  Star,
  MessageSquare,
  Trash2,
  Building2,
  Users,
  MapPin,
  AlertCircle,
} from 'lucide-react';
import Modal from '@/components/ui/Modal';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { formatINR } from '@/lib/currency';
import { resolveDeckPdfUrl } from '@/lib/pdfStorage';

export default function StartupOversightModal({
  isOpen,
  onClose,
  startup,
  onToggleVerify,
  onToggleFeature,
  onMessageFounder,
  onDeckDeleted,
}) {
  const [decks, setDecks] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [selectedDeck, setSelectedDeck] = useState(null);
  const [resolvedPdfUrl, setResolvedPdfUrl] = useState('');
  const [pdfError, setPdfError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen || !startup?._id) {
      setDecks([]);
      setReviews([]);
      setSelectedDeck(null);
      setResolvedPdfUrl('');
      setPdfError('');
      return;
    }

    let cancelled = false;
    async function loadDetails() {
      setLoading(true);
      setPdfError('');
      try {
        const [deckRes, stpRes] = await Promise.all([
          fetch(`/api/pitch-decks?startupId=${startup._id}`),
          fetch(`/api/startups/${startup._id}`),
        ]);
        const deckData = deckRes.ok ? await deckRes.json() : { decks: [] };
        const stpData = stpRes.ok ? await stpRes.json() : { reviews: [] };

        if (cancelled) return;
        const loadedDecks = deckData.decks || [];
        setDecks(loadedDecks);
        setReviews(stpData.reviews || []);

        if (loadedDecks.length > 0) {
          setSelectedDeck(loadedDecks[0]);
        } else if (startup.pitchDeckUrl) {
          setSelectedDeck({
            _id: 'fallback',
            title: `${startup.startupName} - Pitch Deck`,
            fileName: `${startup.startupName.replace(/\s+/g, '_')}_PitchDeck.pdf`,
            fileUrl: startup.pitchDeckUrl,
            version: 1,
          });
        } else {
          setSelectedDeck(null);
        }
      } catch (err) {
        if (!cancelled) setPdfError('Failed to load startup diligence details.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadDetails();
    return () => {
      cancelled = true;
    };
  }, [isOpen, startup]);

  useEffect(() => {
    let activeUrl = '';
    let shouldRevoke = false;
    let cancelled = false;

    async function resolvePdf() {
      if (!selectedDeck?.fileUrl) {
        setResolvedPdfUrl('');
        return;
      }
      setPdfError('');
      try {
        const { url, revoke } = await resolveDeckPdfUrl(selectedDeck.fileUrl);
        if (cancelled) {
          if (revoke && url) URL.revokeObjectURL(url);
          return;
        }
        activeUrl = url;
        shouldRevoke = revoke;
        setResolvedPdfUrl(url);
      } catch (err) {
        if (!cancelled) {
          setResolvedPdfUrl('');
          setPdfError(err.message || 'Unable to load PDF preview.');
        }
      }
    }

    resolvePdf();
    return () => {
      cancelled = true;
      if (shouldRevoke && activeUrl) {
        URL.revokeObjectURL(activeUrl);
      }
    };
  }, [selectedDeck]);

  const handleDeleteDeck = async (deckId) => {
    if (!deckId || deckId === 'fallback') return;
    try {
      const res = await fetch(`/api/pitch-decks/${deckId}`, { method: 'DELETE' });
      if (res.ok) {
        const remaining = decks.filter((d) => d._id !== deckId);
        setDecks(remaining);
        setSelectedDeck(remaining[0] || null);
        if (onDeckDeleted) onDeckDeleted();
      }
    } catch (err) {
      setPdfError('Failed to remove pitch deck.');
    }
  };

  if (!startup) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`${startup.startupName} — Startup Oversight`}
      subtitle={`Founded by ${startup.founderName} • ${startup.industry} • ${startup.startupStage}`}
      maxWidth="max-w-4xl"
    >
      <div className="space-y-6">
        {/* Status & Admin Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-ivory border border-sage/60">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={startup.isVerified ? 'emerald' : 'amber'}>
              {startup.isVerified ? 'Verified Startup' : 'Pending Verification'}
            </Badge>
            {startup.isFeatured && <Badge variant="gold">Featured</Badge>}
            <Badge variant="forest">{startup.businessModel || 'B2B'}</Badge>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onToggleVerify && (
              <Button
                size="sm"
                variant={startup.isVerified ? 'secondary' : 'emerald'}
                onClick={() => onToggleVerify(startup)}
              >
                <ShieldCheck className="w-3.5 h-3.5 mr-1" />
                {startup.isVerified ? 'Unverify' : 'Verify Startup'}
              </Button>
            )}
            {onToggleFeature && (
              <Button
                size="sm"
                variant={startup.isFeatured ? 'primary' : 'outline'}
                onClick={() => onToggleFeature(startup)}
              >
                <Star className="w-3.5 h-3.5 mr-1" />
                {startup.isFeatured ? 'Unfeature' : 'Feature'}
              </Button>
            )}
            {onMessageFounder && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => onMessageFounder(startup)}
              >
                <MessageSquare className="w-3.5 h-3.5 mr-1" />
                Message Founder
              </Button>
            )}
          </div>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-2xl bg-white border border-sage/60">
            <span className="text-[10px] text-charcoal-muted uppercase block">Target Ask</span>
            <span className="font-extrabold text-forest text-sm mt-0.5 block">
              {formatINR(startup.fundingRequired || 0)}
            </span>
          </div>
          <div className="p-3 rounded-2xl bg-white border border-sage/60">
            <span className="text-[10px] text-charcoal-muted uppercase block">Capital Raised</span>
            <span className="font-extrabold text-charcoal text-sm mt-0.5 block">
              {formatINR(startup.fundingRaised || 0)}
            </span>
          </div>
          <div className="p-3 rounded-2xl bg-white border border-sage/60">
            <span className="text-[10px] text-charcoal-muted uppercase block">Valuation</span>
            <span className="font-extrabold text-emerald-hover text-sm mt-0.5 block">
              {formatINR(startup.currentValuation || 0)}
            </span>
          </div>
          <div className="p-3 rounded-2xl bg-white border border-sage/60">
            <span className="text-[10px] text-charcoal-muted uppercase block">Team & Location</span>
            <span className="font-bold text-charcoal mt-0.5 flex items-center gap-1 truncate">
              <Users className="w-3 h-3 text-forest shrink-0" />
              {startup.teamSize || 'N/A'} • <MapPin className="w-3 h-3 text-forest shrink-0" />
              {startup.location || 'India'}
            </span>
          </div>
        </div>

        {/* Pitch Deck Section */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-bold text-charcoal flex items-center gap-2">
              <FileText className="w-4 h-4 text-forest" />
              <span>Pitch Deck Preview & Audit</span>
            </h4>

            {decks.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {decks.map((d) => (
                  <button
                    key={d._id}
                    type="button"
                    onClick={() => setSelectedDeck(d)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors ${
                      selectedDeck?._id === d._id
                        ? 'bg-forest text-white border-forest'
                        : 'bg-white text-charcoal border-sage hover:border-emerald'
                    }`}
                  >
                    v{d.version || 1}
                  </button>
                ))}
              </div>
            )}
          </div>

          {loading ? (
            <div className="py-10">
              <LoadingSpinner label="Loading pitch deck..." />
            </div>
          ) : !selectedDeck ? (
            <div className="p-8 text-center rounded-2xl bg-ivory/60 border border-dashed border-sage">
              <Building2 className="w-8 h-8 text-forest mx-auto mb-2 opacity-40" />
              <p className="text-sm font-semibold text-charcoal">No Pitch Deck Uploaded Yet</p>
              <p className="text-xs text-charcoal-muted mt-1">
                {startup.startupName} has not uploaded a PDF pitch deck.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-ivory border border-sage/60 text-xs">
                <div>
                  <p className="font-bold text-charcoal">{selectedDeck.title}</p>
                  <p className="text-charcoal-muted">
                    {selectedDeck.fileName}
                    {selectedDeck.fileSize ? ` • ${(selectedDeck.fileSize / 1000000).toFixed(2)} MB` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {resolvedPdfUrl && (
                    <>
                      <a
                        href={resolvedPdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-forest text-white font-semibold hover:bg-forest-light"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Open Tab
                      </a>
                      <a
                        href={resolvedPdfUrl}
                        download={selectedDeck.fileName || 'pitch-deck.pdf'}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-sage text-charcoal font-semibold hover:border-emerald"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download
                      </a>
                    </>
                  )}
                  {selectedDeck._id !== 'fallback' && (
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => handleDeleteDeck(selectedDeck._id)}
                      title="Remove Pitch Deck"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>
              </div>

              {pdfError ? (
                <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{pdfError}</span>
                </div>
              ) : resolvedPdfUrl ? (
                <iframe
                  src={resolvedPdfUrl}
                  title={selectedDeck.title || 'Pitch Deck Preview'}
                  className="w-full h-[420px] rounded-2xl border border-sage/60 bg-ivory"
                />
              ) : null}
            </div>
          )}
        </div>

        {/* Investor Reviews Snapshot */}
        {reviews.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-sage/40">
            <h4 className="text-xs font-bold text-charcoal uppercase tracking-wider">
              Investor Diligence Reviews ({reviews.length})
            </h4>
            <div className="space-y-2">
              {reviews.slice(0, 3).map((r) => (
                <div key={r._id} className="p-3 rounded-xl bg-ivory border border-sage/60 text-xs">
                  <div className="flex items-center justify-between font-bold text-charcoal">
                    <span>Rating: {r.overallRating}/5</span>
                    <Badge variant="gold" size="sm">Interest: {r.interestLevel}</Badge>
                  </div>
                  <p className="text-charcoal-muted italic mt-1">"{r.writtenFeedback}"</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
