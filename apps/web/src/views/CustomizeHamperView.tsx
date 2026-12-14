import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Gift,
  Sparkles,
  Check,
} from 'lucide-react';
import { api } from '../lib/api.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { WhatsAppIcon } from '../components/WhatsAppFloat.js';

interface CustomizeHamperViewProps {
  onBack: () => void;
}

const SAREE_TYPES = [
  'Pure Mulberry Silk',
  'Kanjeevaram Zari Silk',
  'Banarasi Georgette',
  'Chanderi Silk Cotton',
  'Festive Organza / Soft Silk',
];

const SAREE_COLORS = [
  { name: 'Dusty Rose', hex: '#C48B8E' },
  { name: 'Deep Plum', hex: '#5A2838' },
  { name: 'Royal Crimson', hex: '#7A231E' },
  { name: 'Ivory & Antique Gold', hex: '#D4AF37' },
  { name: 'Emerald Green', hex: '#1E5631' },
  { name: 'Peacock Blue', hex: '#1B4965' },
];

const BANGLE_OPTIONS = [
  'Gold-Plated Kundan Bangles',
  'Silk-Thread Matching Bangles',
  'Stone-Studded Festive Bangles',
  'Classic Glass & Zari Kada Set',
];

const BANGLE_SIZES = ['2.2', '2.4', '2.6', '2.8'];

const EARRING_OPTIONS = [
  'Traditional Temple Jhumkas',
  'Kundan Chandbalis',
  'Minimal Pearl Drops',
  'Antique Gold Studs',
];

const EXTRA_ACCESSORIES = [
  'Embroidered Potli Bag',
  'Bindi & Kumkum Box',
  'Scented Floral Sachets',
  'Brass Hair Brooch / Gajra Clip',
];

const OCCASIONS = ['Birthday', 'Wedding', 'Anniversary', 'Festival', 'Just Because'];

const PACKAGING_OPTIONS = [
  {
    name: 'Standard Signature Gift Box',
    desc: 'Ivory & antique gold rigid box with satin ribbon and thank-you card.',
  },
  {
    name: 'Luxury Velvet Keepsake Box',
    desc: 'Deep plum velvet-lined box with gold-foiled greeting card.',
  },
  {
    name: 'Handcrafted Heritage Trunk',
    desc: 'Reusable keepsake trunk with wax seal and personalised ribbon.',
  },
];

export const CustomizeHamperView: React.FC<CustomizeHamperViewProps> = ({ onBack }) => {
  const { user } = useAuthStore();
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedRequestNumber, setSubmittedRequestNumber] = useState<string | null>(null);

  const [form, setForm] = useState({
    sareeType: SAREE_TYPES[0],
    sareeColor: SAREE_COLORS[0].name,
    sareeDesign: 'Traditional Zari Border',
    banglesSelection: BANGLE_OPTIONS[0],
    bangleSize: '2.4',
    earringsSelection: EARRING_OPTIONS[0],
    accessories: [] as string[],
    occasion: 'Wedding',
    packaging: PACKAGING_OPTIONS[1].name,
    giftMessage: '',
    preferredDeliveryDate: '',
    customerName: user?.name || '',
    customerPhone: user?.phone || '',
    customerEmail: user?.email || '',
  });

  const toggleAccessory = (acc: string) => {
    setForm((prev) => ({
      ...prev,
      accessories: prev.accessories.includes(acc)
        ? prev.accessories.filter((a) => a !== acc)
        : [...prev.accessories, acc],
    }));
  };

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!form.customerName.trim() || !/^[6-9]\d{9}$/.test(form.customerPhone.trim()) || !form.customerEmail.includes('@')) {
      setErrorMsg('Please enter your name, a valid 10-digit mobile number, and email address.');
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await api.submitCustomHamperRequest({
        ...form,
        customerName: form.customerName.trim(),
        customerPhone: form.customerPhone.trim(),
        customerEmail: form.customerEmail.trim(),
      });
      setSubmittedRequestNumber(res.requestNumber);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to submit customization request.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const whatsappText = encodeURIComponent(
    [
      'Hi AnuVarnika Sarees! I would like to request a quote for a Customized Gift Hamper:',
      `• Saree: ${form.sareeType} (${form.sareeColor}${form.sareeDesign ? `, ${form.sareeDesign}` : ''})`,
      `• Bangles: ${form.banglesSelection} (Size ${form.bangleSize})`,
      `• Earrings: ${form.earringsSelection}`,
      form.accessories.length > 0 ? `• Extra Accessories: ${form.accessories.join(', ')}` : '',
      `• Occasion: ${form.occasion}`,
      `• Packaging: ${form.packaging}`,
      form.giftMessage ? `• Gift Message: "${form.giftMessage}"` : '',
      form.preferredDeliveryDate ? `• Preferred Delivery Date: ${form.preferredDeliveryDate}` : '',
      form.customerName ? `• Name: ${form.customerName} (${form.customerPhone})` : '',
    ]
      .filter(Boolean)
      .join('\n')
  );

  if (submittedRequestNumber) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-6">
        <div className="bg-surface p-8 sm:p-10 rounded-3xl border border-accent/30 shadow-lg space-y-5">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <span className="inline-block px-3.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold uppercase tracking-wider">
            Request #{submittedRequestNumber}
          </span>
          <h1 className="font-serif text-3xl font-semibold text-primary">
            Customization Request Received!
          </h1>
          <p className="text-sm text-ink-muted leading-relaxed">
            Thank you, <strong>{form.customerName}</strong>! Our curation team will confirm saree &amp; accessory availability, final pricing, and delivery timeline before payment.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <a
              href={`https://wa.me/917013622760?text=${whatsappText}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1EBE5D] text-white px-6 py-3 rounded-full text-xs font-bold shadow"
            >
              <WhatsAppIcon className="w-4 h-4" />
              <span>Chat on WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center justify-center gap-2 bg-primary text-canvas px-6 py-3 rounded-full text-xs font-semibold hover:bg-primary-hover shadow"
            >
              <span>Explore Gift Hampers</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-xs font-semibold text-ink-muted hover:text-primary transition"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Gift Hampers</span>
      </button>

      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface border border-accent/30 text-accent text-xs font-semibold uppercase tracking-widest">
          <Gift className="w-3.5 h-3.5 text-primary" />
          <span>Bespoke Gifting Studio</span>
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-primary">
          Build Your Own Gift Hamper
        </h1>
        <p className="text-xs sm:text-sm text-ink-muted max-w-xl mx-auto">
          Price on request — submit your preferences and we will confirm availability, final price, and delivery timeline before payment.
        </p>
      </div>

      {/* 5-Step Progress Bar */}
      <div className="grid grid-cols-5 gap-1.5 sm:gap-2 text-[10px] sm:text-xs font-semibold">
        {[
          { num: 1, label: '1. Saree' },
          { num: 2, label: '2. Accessories' },
          { num: 3, label: '3. Packaging' },
          { num: 4, label: '4. Message' },
          { num: 5, label: '5. Review' },
        ].map((s) => (
          <button
            key={s.num}
            type="button"
            onClick={() => setStep(s.num as any)}
            className={`py-2.5 px-1 sm:px-2 rounded-xl border text-center transition ${
              step === s.num
                ? 'bg-primary text-canvas border-primary shadow-xs'
                : step > s.num
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-surface text-ink-muted border-accent/25'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      <form
        onSubmit={handleSubmitRequest}
        className="bg-surface p-6 sm:p-8 rounded-3xl border border-accent/30 shadow-md space-y-6"
      >
        {/* STEP 1: Saree Type, Colour, Design */}
        {step === 1 && (
          <div className="space-y-5">
            <h2 className="font-serif text-2xl font-semibold text-primary">
              Step 1: Select Saree Type, Colour &amp; Design
            </h2>
            <div className="space-y-2">
              <label className="text-xs font-bold text-ink-primary block">Saree Type</label>
              <div className="flex flex-wrap gap-2">
                {SAREE_TYPES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setForm({ ...form, sareeType: t })}
                    className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition ${
                      form.sareeType === t
                        ? 'bg-primary text-canvas border-primary font-semibold'
                        : 'bg-canvas text-ink-primary border-accent/30 hover:border-primary'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-ink-primary block">Saree Colour Shade</label>
              <div className="flex flex-wrap gap-2.5">
                {SAREE_COLORS.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setForm({ ...form, sareeColor: c.name })}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-full text-xs border transition ${
                      form.sareeColor === c.name
                        ? 'border-primary bg-primary/10 text-primary font-bold'
                        : 'border-accent/30 bg-canvas text-ink-primary'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-black/20"
                      style={{ backgroundColor: c.hex }}
                    />
                    <span>{c.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-ink-primary block">
                Preferred Design / Border Note
              </label>
              <input
                type="text"
                placeholder="e.g. Traditional Zari Border, Floral Buttis, Temple Pallu"
                value={form.sareeDesign}
                onChange={(e) => setForm({ ...form, sareeDesign: e.target.value })}
                className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-canvas border border-accent/30 focus:outline-none focus:border-primary"
              />
            </div>
          </div>
        )}

        {/* STEP 2: Bangles, Size, Earrings, Optional Accessories */}
        {step === 2 && (
          <div className="space-y-5">
            <h2 className="font-serif text-2xl font-semibold text-primary">
              Step 2: Choose Bangles, Size, Earrings &amp; Accessories
            </h2>

            <div className="space-y-2">
              <label className="text-xs font-bold text-ink-primary block">Bangles Style</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {BANGLE_OPTIONS.map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setForm({ ...form, banglesSelection: b })}
                    className={`p-3 rounded-xl text-xs text-left border transition ${
                      form.banglesSelection === b
                        ? 'bg-primary text-canvas border-primary font-semibold'
                        : 'bg-canvas text-ink-primary border-accent/30'
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-ink-primary block">Bangle Size</label>
              <div className="flex flex-wrap gap-2">
                {BANGLE_SIZES.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setForm({ ...form, bangleSize: sz })}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold border transition ${
                      form.bangleSize === sz
                        ? 'bg-primary text-canvas border-primary'
                        : 'bg-canvas text-ink-primary border-accent/30'
                    }`}
                  >
                    Size {sz}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-ink-primary block">Earrings Selection</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {EARRING_OPTIONS.map((er) => (
                  <button
                    key={er}
                    type="button"
                    onClick={() => setForm({ ...form, earringsSelection: er })}
                    className={`p-3 rounded-xl text-xs text-left border transition ${
                      form.earringsSelection === er
                        ? 'bg-primary text-canvas border-primary font-semibold'
                        : 'bg-canvas text-ink-primary border-accent/30'
                    }`}
                  >
                    {er}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-ink-primary block">
                Optional Extra Accessories <span className="font-normal text-ink-muted">(Multi-select)</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {EXTRA_ACCESSORIES.map((acc) => {
                  const active = form.accessories.includes(acc);
                  return (
                    <button
                      key={acc}
                      type="button"
                      onClick={() => toggleAccessory(acc)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs border transition ${
                        active
                          ? 'bg-accent text-canvas border-accent font-semibold'
                          : 'bg-canvas text-ink-primary border-accent/30'
                      }`}
                    >
                      {active && <Check className="w-3 h-3" />}
                      <span>{acc}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: Occasion & Gift Packaging */}
        {step === 3 && (
          <div className="space-y-5">
            <h2 className="font-serif text-2xl font-semibold text-primary">
              Step 3: Choose Occasion &amp; Gift Packaging
            </h2>

            <div className="space-y-2">
              <label className="text-xs font-bold text-ink-primary block">Occasion</label>
              <div className="flex flex-wrap gap-2">
                {OCCASIONS.map((occ) => (
                  <button
                    key={occ}
                    type="button"
                    onClick={() => setForm({ ...form, occasion: occ })}
                    className={`px-4 py-2 rounded-full text-xs font-semibold border transition ${
                      form.occasion === occ
                        ? 'bg-primary text-canvas border-primary'
                        : 'bg-canvas text-ink-primary border-accent/30'
                    }`}
                  >
                    {occ}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              <label className="text-xs font-bold text-ink-primary block">Gift Packaging Box</label>
              <div className="grid grid-cols-1 gap-3">
                {PACKAGING_OPTIONS.map((pkg) => (
                  <button
                    key={pkg.name}
                    type="button"
                    onClick={() => setForm({ ...form, packaging: pkg.name })}
                    className={`p-4 rounded-xl text-left border transition ${
                      form.packaging === pkg.name
                        ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                        : 'border-accent/25 bg-canvas hover:border-accent'
                    }`}
                  >
                    <strong className="font-serif text-base text-primary block">{pkg.name}</strong>
                    <span className="text-xs text-ink-muted">{pkg.desc}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: Personalized Message, Delivery Date & Contact */}
        {step === 4 && (
          <div className="space-y-4">
            <h2 className="font-serif text-2xl font-semibold text-primary">
              Step 4: Personalized Message &amp; Delivery Preference
            </h2>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-ink-primary block">
                Personalized Gift Message <span className="font-normal text-ink-muted">(Optional)</span>
              </label>
              <textarea
                rows={3}
                maxLength={400}
                placeholder="Write the message you'd like printed or handwritten inside the greeting card..."
                value={form.giftMessage}
                onChange={(e) => setForm({ ...form, giftMessage: e.target.value })}
                className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-canvas border border-accent/30 focus:outline-none focus:border-primary"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="font-bold text-ink-primary block mb-1">
                  Preferred Delivery Date <span className="font-normal text-ink-muted">(Optional)</span>
                </label>
                <input
                  type="date"
                  value={form.preferredDeliveryDate}
                  onChange={(e) => setForm({ ...form, preferredDeliveryDate: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-canvas border border-accent/30"
                />
              </div>
              <div>
                <label className="font-bold text-ink-primary block mb-1">Your Name *</label>
                <input
                  type="text"
                  required
                  placeholder="Priya Sharma"
                  value={form.customerName}
                  onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-canvas border border-accent/30"
                />
              </div>
              <div>
                <label className="font-bold text-ink-primary block mb-1">10-Digit Mobile *</label>
                <input
                  type="tel"
                  required
                  placeholder="9876543210"
                  value={form.customerPhone}
                  onChange={(e) =>
                    setForm({ ...form, customerPhone: e.target.value.replace(/\D/g, '').slice(0, 10) })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-canvas border border-accent/30"
                />
              </div>
              <div>
                <label className="font-bold text-ink-primary block mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  placeholder="priya@example.com"
                  value={form.customerEmail}
                  onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-canvas border border-accent/30"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 5: Review & Request Quote */}
        {step === 5 && (
          <div className="space-y-5">
            <h2 className="font-serif text-2xl font-semibold text-primary">
              Step 5: Review Selections &amp; Request Quote
            </h2>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
                {errorMsg}
              </div>
            )}

            <div className="p-4 sm:p-5 rounded-2xl bg-canvas border border-accent/25 space-y-2 text-xs sm:text-sm">
              <p><strong>Saree:</strong> {form.sareeType} — {form.sareeColor} ({form.sareeDesign || 'Classic'})</p>
              <p><strong>Bangles:</strong> {form.banglesSelection} (Size {form.bangleSize})</p>
              <p><strong>Earrings:</strong> {form.earringsSelection}</p>
              {form.accessories.length > 0 && (
                <p><strong>Extra Accessories:</strong> {form.accessories.join(', ')}</p>
              )}
              <p><strong>Occasion &amp; Packaging:</strong> {form.occasion} • {form.packaging}</p>
              {form.giftMessage && <p><strong>Message:</strong> &ldquo;{form.giftMessage}&rdquo;</p>}
              {form.preferredDeliveryDate && (
                <p><strong>Target Date:</strong> {form.preferredDeliveryDate}</p>
              )}
              <p className="pt-2 border-t border-accent/15 text-ink-muted">
                <strong>Contact:</strong> {form.customerName || '—'} • {form.customerPhone || '—'} • {form.customerEmail || '—'}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-primary/5 border border-primary/20 text-xs text-ink-primary flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-accent shrink-0 mt-0.5" />
              <span>
                No payment is collected now. Our team will confirm item availability, final bespoke price, and delivery timeline before sending your UPI payment link.
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 py-3.5 px-5 rounded-xl bg-primary hover:bg-primary-hover text-canvas text-xs font-bold uppercase tracking-wider shadow-md transition disabled:opacity-50"
              >
                {isSubmitting ? 'Submitting Request...' : 'Request Customization'}
              </button>
              <a
                href={`https://wa.me/917013622760?text=${whatsappText}`}
                target="_blank"
                rel="noreferrer"
                className="flex-1 py-3.5 px-5 rounded-xl bg-[#25D366] hover:bg-[#1EBE5D] text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-sm transition"
              >
                <WhatsAppIcon className="w-4 h-4" />
                <span>Request Quote on WhatsApp</span>
              </a>
            </div>
          </div>
        )}

        {/* Step Navigation Buttons */}
        <div className="flex items-center justify-between pt-4 border-t border-accent/20">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s - 1) as any)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-accent/30 text-xs font-semibold text-ink-primary hover:border-primary"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Previous</span>
            </button>
          ) : (
            <div />
          )}

          {step < 5 && (
            <button
              type="button"
              onClick={() => setStep((s) => (s + 1) as any)}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-primary text-canvas text-xs font-semibold hover:bg-primary-hover shadow-xs"
            >
              <span>Next Step</span>
              <ArrowRight className="w-3.5 h-3.5 text-accent" />
            </button>
          )}
        </div>
      </form>
    </div>
  );
};
