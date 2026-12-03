import React, { useState, useMemo, useEffect } from 'react';
import { ProductDTO, CategoryDTO, FilterGroupDTO } from '@anuvarnika/shared';
import { ProductCard } from '../components/ProductCard.js';
import { RotateCcw, Sparkles, Tag, LayoutGrid, List, SlidersHorizontal, X, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface PriceBracket {
  id: string;
  label: string;
  minPaise: number;
  maxPaise: number | null;
}

const PRICE_BRACKETS: PriceBracket[] = [
  { id: 'all', label: 'All Prices', minPaise: 0, maxPaise: null },
  { id: '0-1k', label: '₹0 – ₹1,000', minPaise: 0, maxPaise: 100000 },
  { id: '1k-2k', label: '₹1,000 – ₹2,000', minPaise: 100000, maxPaise: 200000 },
  { id: '2k-5k', label: '₹2,000 – ₹5,000', minPaise: 200000, maxPaise: 500000 },
  { id: '5k-10k', label: '₹5,000 – ₹10,000', minPaise: 500000, maxPaise: 1000000 },
  { id: '10k+', label: '₹10,000+', minPaise: 1000000, maxPaise: null },
];

interface ShopViewProps {
  products: ProductDTO[];
  categories?: CategoryDTO[];
  filterGroups?: FilterGroupDTO[];
  initialCategory?: string;
  initialSearch?: string;
  initialLayoutMode?: 'grid' | 'row';
  onSelectProduct: (product: ProductDTO) => void;
}

export const ShopView: React.FC<ShopViewProps> = ({
  products,
  categories = [],
  filterGroups = [],
  initialCategory,
  initialSearch,
  initialLayoutMode = 'grid',
  onSelectProduct,
}) => {
  const [selectedPriceId, setSelectedPriceId] = useState<string>('all');
  const [newArrivalsOnly, setNewArrivalsOnly] = useState<boolean>(false);
  const [selectedFilters, setSelectedFilters] = useState<Record<string, string[]>>({});
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);
  const [sortBy, setSortBy] = useState<string>('newest');
  const [search, setSearch] = useState<string>(initialSearch || '');
  const [layoutMode, setLayoutMode] = useState<'grid' | 'row'>(initialLayoutMode);
  const categorySlugById = useMemo(() => new Map(categories.map((category) => [category.id, category.slug])), [categories]);

  useEffect(() => {
    setLayoutMode(initialLayoutMode);
  }, [initialLayoutMode]);

  useEffect(() => {
    setSearch(initialSearch || '');
  }, [initialSearch]);

  const activeBracket = useMemo(
    () => PRICE_BRACKETS.find((b) => b.id === selectedPriceId) || PRICE_BRACKETS[0],
    [selectedPriceId]
  );

  const toggleFilterOption = (groupSlug: string, optionLabel: string) => {
    setSelectedFilters((prev) => {
      const current = prev[groupSlug] || [];
      const exists = current.includes(optionLabel);
      const next = exists
        ? current.filter((v) => v !== optionLabel)
        : [...current, optionLabel];
      if (next.length === 0) {
        const { [groupSlug]: _removed, ...rest } = prev;
        return rest;
      }
      return { ...prev, [groupSlug]: next };
    });
  };

  // Client filtering & sorting (Price bracket + New Arrivals + Dynamic Multi-Select CMS Filters)
  const filteredProducts = useMemo(() => {
    const activeFilterEntries = Object.entries(selectedFilters).filter(
      ([, vals]) => vals.length > 0
    );

    return products
      .filter((p) => {
        if (initialCategory && p.categorySlug !== initialCategory && p.categoryId !== initialCategory && categorySlugById.get(p.categoryId) !== initialCategory) return false;
        if (newArrivalsOnly && !p.isNewArrival) {
          return false;
        }
        if (p.basePricePaise < activeBracket.minPaise) {
          return false;
        }
        if (activeBracket.maxPaise !== null && p.basePricePaise > activeBracket.maxPaise) {
          return false;
        }
        if (search) {
          const q = search.toLowerCase();
          const matchTitle = p.title.toLowerCase().includes(q);
          const matchDesc = p.description.toLowerCase().includes(q);
          if (!matchTitle && !matchDesc) return false;
        }
        for (const [groupSlug, selectedVals] of activeFilterEntries) {
          const productVals = (p.filterValues?.[groupSlug] || []).map((v) =>
            v.toLowerCase()
          );
          const hasMatch = selectedVals.some((val) =>
            productVals.includes(val.toLowerCase())
          );
          if (!hasMatch) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'priority') {
          if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
          return a.displayOrder - b.displayOrder;
        }
        if (sortBy === 'price_asc') return a.basePricePaise - b.basePricePaise;
        if (sortBy === 'price_desc') return b.basePricePaise - a.basePricePaise;
        if (sortBy === 'newest') return b.createdAt - a.createdAt;
        return 0;
      });
  }, [products, categorySlugById, initialCategory, newArrivalsOnly, activeBracket, sortBy, search, selectedFilters]);

  const handleResetFilters = () => {
    setSelectedPriceId('all');
    setNewArrivalsOnly(false);
    setSelectedFilters({});
    setSearch('');
    setSortBy('newest');
  };

  const activeDynamicFilterCount = Object.values(selectedFilters).reduce(
    (sum, vals) => sum + vals.length,
    0
  );

  const hasActiveFilters = Boolean(
    selectedPriceId !== 'all' || newArrivalsOnly || search || activeDynamicFilterCount > 0
  );

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 sm:space-y-8">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-accent/20">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-primary">
            {layoutMode === 'row' ? 'Saree Catalogue' : 'Sarees'}
          </h1>
          <p className="text-xs sm:text-sm text-ink-muted font-light mt-1">
            {products.length === 0
              ? 'New saree collections are arriving soon.'
              : `Showing ${filteredProducts.length} sarees`}
          </p>
        </div>

        {/* Layout Switcher (Grid vs List Row) & Sort */}
        <div className="flex items-center justify-between sm:justify-end gap-3 text-xs">
          {/* Grid / Row Switcher */}
          <div
            className="inline-flex items-center p-1 rounded-xl bg-surface border border-accent/25 shadow-xs"
            role="group"
            aria-label="Catalogue view layout"
          >
            <button
              type="button"
              onClick={() => setLayoutMode('grid')}
              className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                layoutMode === 'grid' ? 'text-canvas' : 'text-ink-muted hover:text-primary'
              }`}
              title="Grid View"
            >
              {layoutMode === 'grid' && (
                <motion.span
                  layoutId="catalogue-view-pill"
                  className="absolute inset-0 bg-primary rounded-lg shadow-xs"
                  transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                />
              )}
              <LayoutGrid className="w-3.5 h-3.5 relative z-10" />
              <span className="relative z-10">Grid</span>
            </button>
            <button
              type="button"
              onClick={() => setLayoutMode('row')}
              className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                layoutMode === 'row' ? 'text-canvas' : 'text-ink-muted hover:text-primary'
              }`}
              title="List Row View"
            >
              {layoutMode === 'row' && (
                <motion.span
                  layoutId="catalogue-view-pill"
                  className="absolute inset-0 bg-primary rounded-lg shadow-xs"
                  transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                />
              )}
              <List className="w-3.5 h-3.5 relative z-10" />
              <span className="relative z-10">List</span>
            </button>
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-2 rounded-xl bg-surface border border-accent/30 text-ink-primary text-xs font-medium focus:outline-none focus:border-primary"
          >
            <option value="newest">New Arrivals</option>
            <option value="priority">Featured First</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Mobile Quick-Tap Filter Pills (Horizontal Scroll) */}
      <div className="md:hidden -mx-3 px-3 flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
        <button
          type="button"
          onClick={() => setIsMobileFiltersOpen(true)}
          className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border transition-all active:scale-95 ${
            activeDynamicFilterCount > 0
              ? 'bg-primary text-canvas border-primary shadow-sm'
              : 'bg-surface text-ink-primary border-accent/35'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-accent" />
          <span>Filters{activeDynamicFilterCount > 0 ? ` (${activeDynamicFilterCount})` : ''}</span>
        </button>

        <button
          onClick={() => setNewArrivalsOnly(!newArrivalsOnly)}
          className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border transition-all active:scale-95 ${
            newArrivalsOnly
              ? 'bg-primary text-canvas border-primary shadow-sm'
              : 'bg-surface text-ink-primary border-accent/30'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-accent" />
          <span>New Arrivals</span>
        </button>

        <button
          onClick={() => setSortBy(sortBy === 'price_asc' ? 'newest' : 'price_asc')}
          className={`shrink-0 px-3.5 py-2 rounded-full text-xs font-semibold border transition-all active:scale-95 ${
            sortBy === 'price_asc'
              ? 'bg-primary text-canvas border-primary shadow-sm'
              : 'bg-surface text-ink-primary border-accent/30'
          }`}
        >
          Price: Low → High
        </button>

        <button
          onClick={() => setSortBy(sortBy === 'price_desc' ? 'newest' : 'price_desc')}
          className={`shrink-0 px-3.5 py-2 rounded-full text-xs font-semibold border transition-all active:scale-95 ${
            sortBy === 'price_desc'
              ? 'bg-primary text-canvas border-primary shadow-sm'
              : 'bg-surface text-ink-primary border-accent/30'
          }`}
        >
          Price: High → Low
        </button>

        {PRICE_BRACKETS.map((bracket) => {
          const active = selectedPriceId === bracket.id;
          return (
            <button
              key={bracket.id}
              onClick={() => setSelectedPriceId(bracket.id)}
              className={`shrink-0 px-3.5 py-2 rounded-full text-xs font-medium border transition-all active:scale-95 ${
                active
                  ? 'bg-accent text-canvas border-accent shadow-sm font-semibold'
                  : 'bg-surface text-ink-primary border-accent/30'
              }`}
            >
              {bracket.label}
            </button>
          );
        })}

        {hasActiveFilters && (
          <button
            onClick={handleResetFilters}
            className="shrink-0 inline-flex items-center gap-1 px-3 py-2 rounded-full text-xs font-semibold text-primary bg-primary/10"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        {/* Desktop Sidebar Filters */}
        <aside className="hidden md:block md:col-span-3 space-y-5 sticky top-24">
          {hasActiveFilters && (
            <button
              onClick={handleResetFilters}
              className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl bg-accent/10 hover:bg-accent/20 text-accent text-xs font-semibold transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Filters</span>
            </button>
          )}

          {/* New Arrivals Filter */}
          <div className="p-4 rounded-xl bg-surface border border-accent/20 shadow-xs">
            <label className="flex items-center justify-between text-xs cursor-pointer select-none">
              <span className="flex items-center gap-2 font-semibold text-ink-primary">
                <Sparkles className="w-4 h-4 text-accent" />
                <span>New Arrivals Only</span>
              </span>
              <input
                type="checkbox"
                checked={newArrivalsOnly}
                onChange={(e) => setNewArrivalsOnly(e.target.checked)}
                className="w-4 h-4 accent-primary rounded"
              />
            </label>
          </div>

          {/* Price Sort Quick Options */}
          <div className="p-4 rounded-xl bg-surface border border-accent/20 shadow-xs space-y-2.5">
            <span className="block text-xs font-bold uppercase tracking-wider text-accent">
              Sort by Price
            </span>
            <div className="flex flex-col gap-1.5">
              <button
                onClick={() => setSortBy(sortBy === 'price_asc' ? 'newest' : 'price_asc')}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                  sortBy === 'price_asc'
                    ? 'bg-primary text-canvas font-semibold shadow-xs'
                    : 'bg-canvas/60 text-ink-primary hover:bg-canvas border border-transparent hover:border-accent/20'
                }`}
              >
                Price: Low to High
              </button>
              <button
                onClick={() => setSortBy(sortBy === 'price_desc' ? 'newest' : 'price_desc')}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                  sortBy === 'price_desc'
                    ? 'bg-primary text-canvas font-semibold shadow-xs'
                    : 'bg-canvas/60 text-ink-primary hover:bg-canvas border border-transparent hover:border-accent/20'
                }`}
              >
                Price: High to Low
              </button>
            </div>
          </div>

          {/* Dynamic Admin CMS Filter Groups (Multi-Select) */}
          {filterGroups
            .filter((fg) => fg.isActive && fg.options.length > 0)
            .map((fg) => {
              const activeVals = selectedFilters[fg.slug] || [];
              return (
                <div
                  key={fg.id}
                  className="p-4 rounded-xl bg-surface border border-accent/20 shadow-xs space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-accent">
                      {fg.name}
                    </span>
                    {activeVals.length > 0 && (
                      <span className="text-[10px] font-bold bg-primary text-canvas px-1.5 py-0.5 rounded-full">
                        {activeVals.length}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-col gap-1.5 max-h-52 overflow-y-auto pr-1">
                    {fg.options
                      .filter((opt) => opt.isActive)
                      .map((opt) => {
                        const checked = activeVals.includes(opt.label);
                        return (
                          <label
                            key={opt.id}
                            className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs cursor-pointer transition-colors ${
                              checked
                                ? 'bg-primary/10 text-primary font-semibold'
                                : 'text-ink-primary hover:bg-canvas'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleFilterOption(fg.slug, opt.label)}
                              className="w-3.5 h-3.5 accent-primary rounded"
                            />
                            <span className="truncate">{opt.label}</span>
                          </label>
                        );
                      })}
                  </div>
                </div>
              );
            })}

          {/* Price Bracket Pills */}
          <div className="p-4 rounded-xl bg-surface border border-accent/20 shadow-xs space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-accent">
              <Tag className="w-3.5 h-3.5" />
              <span>Price Range</span>
            </div>
            <div className="flex flex-col gap-1.5">
              {PRICE_BRACKETS.map((bracket) => {
                const active = selectedPriceId === bracket.id;
                return (
                  <button
                    key={bracket.id}
                    onClick={() => setSelectedPriceId(bracket.id)}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                      active
                        ? 'bg-primary text-canvas font-semibold shadow-xs'
                        : 'bg-canvas/60 text-ink-primary hover:bg-canvas border border-transparent hover:border-accent/20'
                    }`}
                  >
                    {bracket.label}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Product Grid or List Row */}
        <main className="md:col-span-9">
          {filteredProducts.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center py-16 sm:py-20 bg-surface rounded-2xl border border-accent/20 p-6 sm:p-8 space-y-4"
            >
              <p className="font-serif text-2xl font-semibold text-ink-primary">
                {products.length === 0
                  ? 'Saree Collection Arriving Soon'
                  : 'No Sarees Match Your Filter'}
              </p>
              <p className="text-xs sm:text-sm text-ink-muted max-w-sm mx-auto">
                {products.length === 0
                  ? 'We are curating our saree collection. Please check back shortly!'
                  : 'Try selecting different filters or clearing your active selections.'}
              </p>
              {hasActiveFilters && (
                <button
                  onClick={handleResetFilters}
                  className="bg-primary text-canvas px-6 py-2.5 rounded-full text-xs font-semibold hover:bg-primary-hover shadow transition active:scale-95"
                >
                  Clear Filters
                </button>
              )}
            </motion.div>
          ) : (
            <motion.div
              key={layoutMode}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className={
                layoutMode === 'row'
                  ? 'flex flex-col gap-4'
                  : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6'
              }
            >
              {filteredProducts.map((product) => (
                <div key={product.id}>
                  <ProductCard
                    product={product}
                    onSelect={onSelectProduct}
                    layoutMode={layoutMode}
                  />
                </div>
              ))}
            </motion.div>
          )}
        </main>
      </div>

      {/* Mobile Dynamic Multi-Select Filters Drawer */}
      <AnimatePresence>
        {isMobileFiltersOpen && (
          <div className="fixed inset-0 z-50 md:hidden flex items-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileFiltersOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="relative w-full max-h-[82vh] bg-surface rounded-t-3xl border-t border-accent/25 shadow-2xl flex flex-col z-10 overflow-hidden"
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-accent/20 bg-canvas/50">
                <div>
                  <h3 className="font-serif text-lg font-bold text-primary">Filter Sarees</h3>
                  <p className="text-[11px] text-ink-muted">
                    Select one or more options across categories
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsMobileFiltersOpen(false)}
                  className="p-2 rounded-full text-ink-muted hover:text-primary"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-5 overscroll-contain">
                {filterGroups
                  .filter((fg) => fg.isActive && fg.options.length > 0)
                  .map((fg) => {
                    const activeVals = selectedFilters[fg.slug] || [];
                    return (
                      <div key={fg.id} className="space-y-2.5">
                        <span className="text-xs font-bold uppercase tracking-wider text-accent block">
                          {fg.name}
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {fg.options
                            .filter((opt) => opt.isActive)
                            .map((opt) => {
                              const checked = activeVals.includes(opt.label);
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() => toggleFilterOption(fg.slug, opt.label)}
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs border transition ${
                                    checked
                                      ? 'bg-primary text-canvas border-primary font-semibold'
                                      : 'bg-canvas text-ink-primary border-accent/30'
                                  }`}
                                >
                                  {checked && <Check className="w-3 h-3" />}
                                  <span>{opt.label}</span>
                                </button>
                              );
                            })}
                        </div>
                      </div>
                    );
                  })}

                <div className="space-y-2.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-accent block">
                    Price Range
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {PRICE_BRACKETS.map((bracket) => {
                      const active = selectedPriceId === bracket.id;
                      return (
                        <button
                          key={bracket.id}
                          type="button"
                          onClick={() => setSelectedPriceId(bracket.id)}
                          className={`px-3 py-1.5 rounded-full text-xs border transition ${
                            active
                              ? 'bg-primary text-canvas border-primary font-semibold'
                              : 'bg-canvas text-ink-primary border-accent/30'
                          }`}
                        >
                          {bracket.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="p-4 border-t border-accent/20 bg-surface flex gap-3">
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="px-4 py-3 rounded-xl border border-accent/35 text-xs font-semibold text-ink-primary"
                  >
                    Reset All
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsMobileFiltersOpen(false)}
                  className="flex-1 py-3 rounded-xl bg-primary text-canvas text-xs font-bold shadow-md"
                >
                  Show {filteredProducts.length} Sarees
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
