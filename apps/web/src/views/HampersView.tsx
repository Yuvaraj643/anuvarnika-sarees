import React, { useState, useEffect, useMemo } from 'react';
import { Gift, Sparkles, ArrowRight, CheckCircle2, Heart } from 'lucide-react';
import { motion } from 'framer-motion';
import { HamperDTO, HamperCollection, formatRupees } from '@anuvarnika/shared';
import { api } from '../lib/api.js';
import { SmartImage } from '../components/SmartImage.js';

interface HampersViewProps {
  initialCollection?: HamperCollection | 'all';
  onSelectHamper: (hamper: HamperDTO) => void;
  onNavigateCollection: (collection: HamperCollection | 'all') => void;
  onCustomize: () => void;
}

const OCCASIONS = ['All', 'Birthday', 'Wedding', 'Anniversary', 'Festival', 'Just Because'];

export const HampersView: React.FC<HampersViewProps> = ({
  initialCollection = 'all',
  onSelectHamper,
  onNavigateCollection,
  onCustomize,
}) => {
  const [hampers, setHampers] = useState<HamperDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCollection, setSelectedCollection] = useState<HamperCollection | 'all'>(
    initialCollection
  );
  const [selectedOccasion, setSelectedOccasion] = useState<string>('All');

  useEffect(() => {
    setSelectedCollection(initialCollection);
  }, [initialCollection]);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    api
      .getHampers()
      .then((res) => {
        if (active) setHampers(res.hampers || []);
      })
      .catch((err) => console.error('Failed to load hampers:', err))
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredHampers = useMemo(() => {
    return hampers.filter((h) => {
      if (selectedCollection !== 'all' && h.collection !== selectedCollection) return false;
      if (
        selectedOccasion !== 'All' &&
        !h.occasions.some((o) => o.toLowerCase() === selectedOccasion.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [hampers, selectedCollection, selectedOccasion]);

  const collections = [
    {
      id: 'classic' as const,
      title: 'Classic',
      price: '₹2,000 onwards',
      desc: 'Saree, bangles, earrings, standard gift box and thank-you card.',
      cta: 'Shop Classic',
      image:
        'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80',
      onClick: () => {
        setSelectedCollection('classic');
        onNavigateCollection('classic');
      },
    },
    {
      id: 'royal' as const,
      title: 'Royal',
      price: '₹2,999 onwards',
      desc: 'Premium saree, designer earrings, bangles, extra accessories, greeting card and luxury box.',
      cta: 'Shop Royal',
      image:
        'https://images.unsplash.com/photo-1583391733956-6c78276477e2?auto=format&fit=crop&w=800&q=80',
      onClick: () => {
        setSelectedCollection('royal');
        onNavigateCollection('royal');
      },
    },
    {
      id: 'customized' as const,
      title: 'Customized',
      price: 'Price on request',
      desc: 'Choose saree, accessories, occasion, message and packaging.',
      cta: 'Customize Now',
      image:
        'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=800&q=80',
      onClick: onCustomize,
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-12">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface border border-accent/35 text-accent text-xs font-semibold uppercase tracking-widest">
          <Gift className="w-3.5 h-3.5 text-primary" />
          <span>AnuVarnika Gift Hampers</span>
        </div>
        <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-primary">
          The Art of Gifting
        </h1>
        <p className="text-sm sm:text-base text-ink-muted font-light leading-relaxed">
          AnuVarnika – Celebrate Traditions, Gift Emotions. Curated sarees, coordinated jewellery,
          and heirloom packaging crafted for every cherished milestone.
        </p>
      </div>

      {/* Three Clear Collections (Side by side on desktop, stacked on mobile) */}
      <section aria-label="Gift Hamper Collections" className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {collections.map((col) => {
          const isSelected = selectedCollection === col.id;
          return (
            <motion.div
              key={col.id}
              whileHover={{ y: -4 }}
              className={`rounded-2xl overflow-hidden bg-surface border transition-all flex flex-col justify-between shadow-sm ${
                isSelected ? 'border-primary ring-2 ring-primary/25' : 'border-accent/30'
              }`}
            >
              <div>
                <div className="relative aspect-[16/10] bg-canvas">
                  <SmartImage
                    src={col.image}
                    alt={`${col.title} Gift Hamper Collection`}
                    className="w-full h-full object-cover object-top"
                  />
                  <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-surface/95 text-primary text-xs font-bold shadow-xs border border-accent/30">
                    {col.price}
                  </span>
                </div>
                <div className="p-5 space-y-2">
                  <h2 className="font-serif text-2xl font-semibold text-primary">{col.title}</h2>
                  <p className="text-xs sm:text-sm text-ink-muted font-light leading-relaxed">
                    {col.desc}
                  </p>
                </div>
              </div>
              <div className="px-5 pb-5">
                <button
                  type="button"
                  onClick={col.onClick}
                  className={`w-full py-3 px-4 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition ${
                    col.id === 'customized'
                      ? 'bg-[#5A2838] hover:bg-primary text-canvas shadow'
                      : 'bg-primary hover:bg-primary-hover text-canvas shadow'
                  }`}
                >
                  <span>{col.cta}</span>
                  <ArrowRight className="w-4 h-4 text-accent" />
                </button>
              </div>
            </motion.div>
          );
        })}
      </section>

      {/* Collection Tabs + Occasion Filters */}
      <section className="space-y-5 pt-4 border-t border-accent/20">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'all' as const, label: 'All Hampers' },
              { id: 'classic' as const, label: 'Classic' },
              { id: 'royal' as const, label: 'Royal' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setSelectedCollection(tab.id);
                  onNavigateCollection(tab.id);
                }}
                className={`px-4 py-2 rounded-full text-xs font-semibold border transition ${
                  selectedCollection === tab.id
                    ? 'bg-primary text-canvas border-primary shadow-xs'
                    : 'bg-surface text-ink-primary border-accent/30 hover:border-primary'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Occasion Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-accent mr-1">
              Occasion:
            </span>
            {OCCASIONS.map((occ) => (
              <button
                key={occ}
                type="button"
                onClick={() => setSelectedOccasion(occ)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition ${
                  selectedOccasion === occ
                    ? 'bg-accent text-canvas border-accent font-semibold shadow-xs'
                    : 'bg-surface text-ink-primary border-accent/25 hover:border-accent'
                }`}
              >
                {occ}
              </button>
            ))}
          </div>
        </div>

        {/* Available Hampers Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="rounded-2xl bg-surface border border-accent/20 h-96 animate-pulse"
              />
            ))}
          </div>
        ) : filteredHampers.length === 0 ? (
          <div className="text-center py-16 bg-surface rounded-2xl border border-accent/25 p-8 space-y-4">
            <Sparkles className="w-8 h-8 text-accent mx-auto" />
            <h3 className="font-serif text-2xl font-semibold text-primary">
              Bespoke Gifting Available on Request
            </h3>
            <p className="text-xs sm:text-sm text-ink-muted max-w-md mx-auto">
              No pre-packed hampers match this exact filter right now, or build your own tailored hamper in 5 simple steps.
            </p>
            <button
              type="button"
              onClick={onCustomize}
              className="inline-flex items-center gap-2 bg-primary text-canvas px-6 py-3 rounded-full text-xs font-semibold hover:bg-primary-hover shadow"
            >
              <span>Build Your Own Hamper</span>
              <ArrowRight className="w-4 h-4 text-accent" />
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredHampers.map((hamper) => (
              <motion.div
                key={hamper.id}
                whileHover={{ y: -4 }}
                onClick={() => onSelectHamper(hamper)}
                className="group cursor-pointer rounded-2xl bg-surface border border-accent/25 hover:border-accent/70 overflow-hidden shadow-xs hover:shadow-lg transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="relative aspect-[4/3] bg-canvas">
                    <SmartImage
                      src={hamper.images?.[0]?.imageUrl}
                      alt={hamper.title}
                      className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                    />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-primary text-canvas text-[10px] font-bold uppercase tracking-wider">
                      {hamper.collection}
                    </span>
                    {hamper.availableStock <= 0 && (
                      <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold uppercase">
                        {hamper.stockQty > 0 ? 'On Hold' : 'Sold Out'}
                      </span>
                    )}
                  </div>

                  <div className="p-5 space-y-2.5">
                    <h3 className="font-serif text-xl font-semibold text-primary group-hover:underline">
                      {hamper.title}
                    </h3>
                    <p className="text-xs text-ink-muted line-clamp-2">{hamper.subtitle}</p>
                    <ul className="space-y-1 pt-1">
                      {hamper.contents.slice(0, 3).map((item, idx) => (
                        <li key={idx} className="text-xs text-ink-primary flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                          <span className="truncate">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-accent/15 flex items-center justify-between gap-3">
                  <div>
                    <span className="text-[11px] text-ink-muted block">Starting from</span>
                    <span className="font-serif text-xl font-bold text-primary">
                      {formatRupees(hamper.basePricePaise)}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="px-4 py-2.5 rounded-xl bg-primary text-canvas text-xs font-semibold hover:bg-primary-hover shadow-xs transition"
                  >
                    View Hamper
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {/* Bulk & Wedding Gifting Coming Soon Note */}
      <div className="p-6 rounded-2xl bg-surface border border-accent/25 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
            <Heart className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h3 className="font-serif text-lg font-semibold text-primary">
              Bulk &amp; Wedding Return Gifting
            </h3>
            <p className="text-xs text-ink-muted">
              Planning 10+ hampers for a wedding or family celebration? Use Customize Now for special bulk pricing.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCustomize}
          className="px-5 py-2.5 rounded-full border border-primary text-primary text-xs font-semibold hover:bg-primary hover:text-canvas transition shrink-0"
        >
          Request Custom Quote
        </button>
      </div>
    </div>
  );
};
