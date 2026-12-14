import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Gift,
  ShoppingBag,
  Truck,
  Sparkles,
  Check,
} from 'lucide-react';
import { HamperDTO, HamperVariantDTO, formatRupees } from '@anuvarnika/shared';
import { useCartStore } from '../store/useCartStore.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { SmartImage } from '../components/SmartImage.js';

interface HamperDetailViewProps {
  hamper: HamperDTO;
  onBack: () => void;
  onProceedToCheckout: () => void;
}

export const HamperDetailView: React.FC<HamperDetailViewProps> = ({
  hamper,
  onBack,
  onProceedToCheckout,
}) => {
  const { addHamperItem } = useCartStore();
  const { user, openLoginModal } = useAuthStore();

  const defaultVariant: HamperVariantDTO = hamper.variants?.[0] || {
    id: `${hamper.id}_default`,
    colorName: 'Signature Shade',
    colorHex: '#7A231E',
    sku: `HMP-${hamper.id.slice(-4).toUpperCase()}`,
    pricePaise: hamper.basePricePaise,
    stockQty: hamper.stockQty,
  };

  const [selectedVariant, setSelectedVariant] = useState<HamperVariantDTO>(defaultVariant);
  const [selectedBangleSize, setSelectedBangleSize] = useState<string>(
    hamper.bangleSizes?.[1] || hamper.bangleSizes?.[0] || '2.4'
  );
  const [giftMessage, setGiftMessage] = useState('');
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [addedFeedback, setAddedFeedback] = useState(false);

  useEffect(() => {
    setSelectedVariant(hamper.variants?.[0] || defaultVariant);
    setSelectedBangleSize(hamper.bangleSizes?.[1] || hamper.bangleSizes?.[0] || '2.4');
    setSelectedImageIdx(0);
  }, [hamper.id]);

  const images =
    hamper.images?.length > 0
      ? hamper.images
      : [
          {
            id: 'fallback',
            imageUrl:
              'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=900&q=85',
            label: 'Full Hamper',
            displayOrder: 0,
          },
        ];

  const activeImage = images[selectedImageIdx] || images[0];
  const isAvailable = hamper.availableStock > 0 && (selectedVariant.stockQty ?? hamper.stockQty) > 0;
  const isOnHold = hamper.stockQty > 0 && hamper.availableStock <= 0;

  const handleAddToCart = () => {
    if (!isAvailable) return;
    addHamperItem(hamper, selectedVariant, selectedBangleSize, giftMessage, 1);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 2000);
  };

  const handleBuyNow = () => {
    if (!isAvailable) return;
    addHamperItem(hamper, selectedVariant, selectedBangleSize, giftMessage, 1);
    if (!user) {
      openLoginModal(() => onProceedToCheckout());
    } else {
      onProceedToCheckout();
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-xs font-semibold text-ink-muted hover:text-primary transition"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Gift Hampers</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left: Product Gallery (Full hamper, Close-up of saree, Accessories, Packaging) */}
        <div className="lg:col-span-6 space-y-4">
          <div className="relative aspect-[4/5] rounded-2xl overflow-hidden bg-surface border border-accent/30 shadow-lg">
            <SmartImage
              priority
              src={activeImage.imageUrl}
              alt={`${hamper.title} - ${activeImage.label || 'Photo'}`}
              className="w-full h-full object-cover object-top"
            />
            {activeImage.label && (
              <span className="absolute bottom-3 left-3 px-3 py-1 rounded-full bg-surface/95 text-primary text-xs font-semibold border border-accent/30 shadow">
                {activeImage.label}
              </span>
            )}
          </div>

          <div className="grid grid-cols-4 gap-2.5">
            {images.map((img, idx) => (
              <button
                key={img.id || idx}
                type="button"
                onClick={() => setSelectedImageIdx(idx)}
                className={`group rounded-xl overflow-hidden border-2 transition text-left ${
                  selectedImageIdx === idx
                    ? 'border-primary ring-2 ring-primary/25'
                    : 'border-accent/25 hover:border-accent'
                }`}
              >
                <div className="aspect-square bg-canvas">
                  <SmartImage
                    src={img.imageUrl}
                    alt={img.label || `Hamper view ${idx + 1}`}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                {img.label && (
                  <span className="block px-1.5 py-1 text-[10px] font-medium text-ink-primary truncate bg-surface text-center">
                    {img.label}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Right: Purchase Information */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-[11px] font-bold uppercase tracking-wider">
              <Gift className="w-3.5 h-3.5 text-accent" />
              <span>{hamper.collection} Collection</span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-primary">
              {hamper.title}
            </h1>
            <p className="text-sm text-ink-muted font-light leading-relaxed">
              {hamper.description}
            </p>
          </div>

          {/* Pricing */}
          <div className="p-4 rounded-xl bg-surface border border-accent/25 space-y-1">
            <div className="flex items-baseline gap-3">
              <span className="font-serif text-3xl font-bold text-primary">
                {formatRupees(selectedVariant.pricePaise)}
              </span>
              {hamper.mrpPaise > selectedVariant.pricePaise && (
                <span className="text-base text-ink-muted line-through">
                  {formatRupees(hamper.mrpPaise)}
                </span>
              )}
              <span className="text-xs text-accent font-semibold">
                ({formatRupees(hamper.basePricePaise)} onwards)
              </span>
            </div>
            <p className="text-[11px] text-emerald-800 font-medium">
              Inclusive of all taxes &amp; gift packaging.
            </p>
          </div>

          {/* Exact Contents */}
          <div className="p-4 rounded-xl bg-surface border border-accent/20 space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-accent flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-primary" />
              <span>What&apos;s Inside This Hamper</span>
            </h2>
            <ul className="space-y-1.5">
              {hamper.contents.map((item, idx) => (
                <li key={idx} className="text-xs sm:text-sm text-ink-primary flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            {hamper.packagingDetails && (
              <p className="text-xs text-ink-muted pt-2 border-t border-accent/15">
                <strong>Packaging:</strong> {hamper.packagingDetails}
              </p>
            )}
          </div>

          {/* Saree Colour / Variant Selector */}
          {hamper.variants && hamper.variants.length > 0 && (
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="font-bold text-ink-primary">Saree Colour / Variant:</span>
                <span className="text-accent font-semibold">{selectedVariant.colorName}</span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {hamper.variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVariant(v)}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-full border text-xs font-medium transition ${
                      selectedVariant.id === v.id
                        ? 'border-primary bg-primary/10 text-primary font-bold shadow-xs'
                        : 'border-accent/30 hover:border-accent text-ink-primary bg-surface'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-black/20"
                      style={{ backgroundColor: v.colorHex }}
                    />
                    <span>{v.colorName}</span>
                    <span className="text-[11px] text-ink-muted">
                      ({formatRupees(v.pricePaise)})
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Bangle Size Selector */}
          <div className="space-y-2">
            <span className="text-xs font-bold text-ink-primary block">Bangle Size:</span>
            <div className="flex flex-wrap gap-2">
              {(hamper.bangleSizes?.length ? hamper.bangleSizes : ['2.2', '2.4', '2.6', '2.8']).map(
                (size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedBangleSize(size)}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold border transition ${
                      selectedBangleSize === size
                        ? 'bg-primary text-canvas border-primary shadow-xs'
                        : 'bg-surface text-ink-primary border-accent/30 hover:border-primary'
                    }`}
                  >
                    Size {size}
                  </button>
                )
              )}
            </div>
          </div>

          {/* Optional Gift Message */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-ink-primary block">
              Gift Message <span className="font-normal text-ink-muted">(Optional — handwritten on card)</span>
            </label>
            <textarea
              rows={2}
              maxLength={250}
              placeholder="Write your heartfelt message for the recipient..."
              value={giftMessage}
              onChange={(e) => setGiftMessage(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-surface border border-accent/30 focus:outline-none focus:border-primary"
            />
          </div>

          {/* Delivery Estimate & Availability */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-primary/5 border border-primary/15 text-xs">
            <span className="flex items-center gap-2 text-ink-primary font-medium">
              <Truck className="w-4 h-4 text-primary shrink-0" />
              <span>Estimated Dispatch: <strong>{hamper.dispatchDays}</strong></span>
            </span>
            {isAvailable ? (
              <span className="text-emerald-800 font-semibold">In Stock ({hamper.availableStock} left)</span>
            ) : isOnHold ? (
              <span className="text-amber-800 font-semibold">On Hold (Checkout Pending)</span>
            ) : (
              <span className="text-red-700 font-semibold">Currently Sold Out</span>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <button
              type="button"
              disabled={!isAvailable}
              onClick={handleAddToCart}
              className="flex-1 bg-surface border-2 border-primary text-primary hover:bg-primary/5 py-3.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition disabled:opacity-50"
            >
              {addedFeedback ? <Check className="w-4 h-4 text-emerald-700" /> : <ShoppingBag className="w-4 h-4" />}
              <span>{addedFeedback ? 'Added to Bag!' : 'Add to Cart'}</span>
            </button>
            <button
              type="button"
              disabled={!isAvailable}
              onClick={handleBuyNow}
              className="flex-1 bg-primary hover:bg-primary-hover text-canvas py-3.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-md transition disabled:opacity-50"
            >
              <span>Buy Now</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
