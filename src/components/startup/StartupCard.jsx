'use client';
import React from 'react';
import {
  Users,
  FileText,
  Bookmark,
  MessageSquare,
  Columns,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { formatINR } from '@/lib/currency';
import { resolveDeckPdfUrl } from '@/lib/pdfStorage';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';

export default function StartupCard({
  startup,
  isSelected = false,
  onToggleSelect,
  onViewDeck,
  isFavorite = false,
  onToggleFavorite,
  onMessage,
  onCompare,
  isAdmin = false,
  onToggleVerify,
  onToggleFeature,
}) {
  const fundingTargetFormatted = formatINR(startup.fundingRequired);
  const raisedFormatted = formatINR(startup.fundingRaised || 0);
  const valuationFormatted = formatINR(startup.currentValuation);
  const showInvestorActions = Boolean(onToggleFavorite || onMessage || onCompare);

  const handleDeckClick = async (e) => {
    e.preventDefault();
    if (onViewDeck) {
      onViewDeck(startup);
      return;
    }
    if (!startup.pitchDeckUrl) return;
    try {
      const { url, revoke } = await resolveDeckPdfUrl(startup.pitchDeckUrl);
      if (!url) return;
      window.open(url, '_blank', 'noopener,noreferrer');
      if (revoke) setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      alert(err.message || 'Unable to open pitch deck PDF.');
    }
  };

  return (
    <Card className="flex flex-col justify-between hover:shadow-card-hover border-sage/60 transition-all duration-300 relative group">
      <div>
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-sage/40">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-forest-dark overflow-hidden border border-emerald/40 shadow-sm shrink-0">
              {startup.logo ? (
                <img
                  src={startup.logo}
                  alt={startup.startupName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center font-bold text-emerald">
                  {startup.startupName?.charAt(0)}
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center gap-1.5">
                <h4 className="text-base font-bold text-charcoal group-hover:text-forest transition-colors">
                  {startup.startupName}
                </h4>
                {startup.isVerified && (
                  <Badge variant="gold" size="sm">
                    Verified
                  </Badge>
                )}
              </div>
              <p className="text-xs text-charcoal-muted mt-0.5">
                by {startup.founderName} • {startup.location}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onToggleFavorite && (
              <button
                onClick={() => onToggleFavorite(startup._id)}
                className={`p-2 rounded-xl transition-colors ${
                  isFavorite
                    ? 'text-gold bg-gold/15'
                    : 'text-charcoal-muted hover:text-gold hover:bg-sage/40'
                }`}
                title="Bookmark Startup"
              >
                <Bookmark className={`w-4 h-4 ${isFavorite ? 'fill-gold' : ''}`} />
              </button>
            )}

            {onToggleSelect && (
              <label className="flex items-center gap-1.5 cursor-pointer text-xs font-semibold text-charcoal bg-ivory px-2.5 py-1.5 rounded-xl border border-sage hover:border-emerald">
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => onToggleSelect(startup)}
                  className="rounded text-forest focus:ring-forest"
                />
                <span className="hidden sm:inline">Compare</span>
              </label>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 mt-3">
          <Badge variant="emerald" size="sm">
            {startup.industry}
          </Badge>
          <Badge variant="forest" size="sm">
            {startup.startupStage}
          </Badge>
          <Badge variant="sage" size="sm">
            {startup.businessModel}
          </Badge>
        </div>

        <p className="text-xs text-charcoal-muted mt-3 line-clamp-3 leading-relaxed">
          {startup.description}
        </p>

        <div className="grid grid-cols-2 gap-2 mt-4 p-3 bg-ivory rounded-2xl border border-sage/60 text-xs">
          <div>
            <span className="text-[10px] text-charcoal-muted uppercase tracking-wider block">Target Round</span>
            <span className="font-extrabold text-forest text-sm">{fundingTargetFormatted}</span>
          </div>
          <div>
            <span className="text-[10px] text-charcoal-muted uppercase tracking-wider block">Raised</span>
            <span className="font-extrabold text-charcoal text-sm">{raisedFormatted}</span>
          </div>
          <div className="col-span-2 pt-2 border-t border-sage/40 flex items-center justify-between text-[11px]">
            <span className="text-charcoal-muted">Valuation:</span>
            <span className="font-bold text-emerald-hover">{valuationFormatted}</span>
          </div>
          {startup.revenueInfo && (
            <div className="col-span-2 pt-2 border-t border-sage/40 flex items-center justify-between text-[11px]">
              <span className="text-charcoal-muted">ARR / Trajectory:</span>
              <span className="font-bold text-emerald-hover">
                {formatINR(startup.revenueInfo.arr)} ({startup.revenueInfo.growthRate})
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="mt-5 pt-3 border-t border-sage/40 flex items-center justify-between gap-2">
        <span className="text-xs text-charcoal-muted flex items-center gap-1">
          <Users className="w-3.5 h-3.5 text-forest" />
          {startup.teamSize} team members
        </span>

        {isAdmin ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {onToggleVerify && (
              <Button
                size="sm"
                variant={startup.isVerified ? 'secondary' : 'emerald'}
                onClick={() => onToggleVerify(startup)}
                title={startup.isVerified ? 'Revoke verification' : 'Verify startup'}
              >
                <ShieldCheck className="w-3.5 h-3.5 mr-1" />
                {startup.isVerified ? 'Verified' : 'Verify'}
              </Button>
            )}
            {onToggleFeature && (
              <Button
                size="sm"
                variant={startup.isFeatured ? 'primary' : 'outline'}
                onClick={() => onToggleFeature(startup)}
                title={startup.isFeatured ? 'Remove from featured' : 'Feature startup'}
              >
                <Star className="w-3.5 h-3.5 mr-1" />
                {startup.isFeatured ? 'Featured' : 'Feature'}
              </Button>
            )}
            {(startup.pitchDeckUrl || onViewDeck) && (
              <button
                type="button"
                onClick={handleDeckClick}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-forest text-white text-xs font-semibold hover:bg-forest-light"
              >
                <FileText className="w-3.5 h-3.5" />
                Deck
              </button>
            )}
          </div>
        ) : showInvestorActions ? (
          <div className="flex items-center gap-2">
            {onCompare && (
              <Button size="sm" variant="secondary" onClick={onCompare}>
                <Columns className="w-3.5 h-3.5" />
              </Button>
            )}
            {onMessage && (
              <Button size="sm" variant="secondary" onClick={() => onMessage(startup)}>
                <MessageSquare className="w-3.5 h-3.5" />
              </Button>
            )}
            {(startup.pitchDeckUrl || onViewDeck) && (
              <button
                type="button"
                onClick={handleDeckClick}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-forest text-white text-xs font-semibold hover:bg-forest-light"
              >
                <FileText className="w-3.5 h-3.5" />
                Deck
              </button>
            )}
          </div>
        ) : (
          startup.pitchDeckUrl && (
            <button
              type="button"
              onClick={handleDeckClick}
              className="inline-flex items-center gap-1 text-xs font-bold text-forest hover:text-emerald transition-colors"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Deck (PDF)</span>
            </button>
          )
        )}
      </div>
    </Card>
  );
}
