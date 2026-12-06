import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Repeat,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react';
import {
  I18N,
  translateCategory,
  translateCondition,
} from '../i18n';
import {
  Category,
  formatVND,
  getEffectivePrice,
  LanguageCode,
  Product,
  VINSCHOOL_CAMPUSES,
} from '../types';
import { ProductImage } from './BrandMark';

const HERO_IMAGE = '/src/assets/images/hero_campus_commons_1795316207400.jpg';
const MAX_PRICE_CEILING = 2000000;

interface MarketplaceViewProps {
  products: Product[];
  categories: Category[];
  loading: boolean;
  error?: string | null;
  language: LanguageCode;
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
  onRetry?: () => void;
  onSelectProduct: (product: Product, startCheckout?: boolean) => void;
  onStartSelling: () => void;
}

export function MarketplaceView({
  products,
  categories,
  loading,
  error = null,
  language,
  searchInputRef,
  onRetry,
  onSelectProduct,
  onStartSelling,
}: MarketplaceViewProps) {
  const t = I18N[language];
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedCondition, setSelectedCondition] = useState('all');
  const [selectedCampus, setSelectedCampus] = useState('all');
  const [tradeableOnly, setTradeableOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState(MAX_PRICE_CEILING);
  const [sortBy, setSortBy] = useState<'newest' | 'popular' | 'price_asc' | 'price_desc'>('newest');
  const [showFilters, setShowFilters] = useState(false);

  const catalogRef = useRef<HTMLElement>(null);
  const categoryTrackRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateCategoryScrollButtons = () => {
    const el = categoryTrackRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };

  useEffect(() => {
    updateCategoryScrollButtons();
    window.addEventListener('resize', updateCategoryScrollButtons);
    return () => window.removeEventListener('resize', updateCategoryScrollButtons);
  }, [categories, language]);

  const scrollCategories = (direction: 'left' | 'right') => {
    const el = categoryTrackRef.current;
    if (!el) return;
    const offset = direction === 'left' ? -240 : 240;
    el.scrollBy({ left: offset, behavior: 'smooth' });
  };

  const hasActiveFilters =
    query.trim() !== '' ||
    selectedCategory !== 'all' ||
    selectedCondition !== 'all' ||
    selectedCampus !== 'all' ||
    tradeableOnly ||
    maxPrice < MAX_PRICE_CEILING;

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory !== 'all' && p.category_slug !== selectedCategory) return false;
      if (selectedCondition !== 'all' && p.condition !== selectedCondition) return false;
      if (selectedCampus !== 'all' && p.campus !== selectedCampus) return false;
      if (tradeableOnly && p.allow_trade !== 1) return false;
      const effective = getEffectivePrice(p.price, p.discount_percent);
      if (maxPrice < MAX_PRICE_CEILING && effective > maxPrice) return false;
      if (q) {
        const hay = `${p.title} ${p.description} ${p.seller_name} ${p.category_name} ${p.campus}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'popular') {
      sorted.sort((a, b) => b.views - a.views);
    } else if (sortBy === 'price_asc') {
      sorted.sort(
        (a, b) => getEffectivePrice(a.price, a.discount_percent) - getEffectivePrice(b.price, b.discount_percent)
      );
    } else if (sortBy === 'price_desc') {
      sorted.sort(
        (a, b) => getEffectivePrice(b.price, b.discount_percent) - getEffectivePrice(a.price, a.discount_percent)
      );
    } else {
      sorted.sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));
    }
    return sorted;
  }, [products, query, selectedCategory, selectedCondition, selectedCampus, tradeableOnly, maxPrice, sortBy]);

  const featuredProducts = useMemo(
    () => products.filter((p) => p.is_featured === 1).slice(0, 3),
    [products]
  );

  const popularProducts = useMemo(
    () => [...products].sort((a, b) => b.views - a.views).slice(0, 3),
    [products]
  );

  const clearFilters = () => {
    setQuery('');
    setSelectedCategory('all');
    setSelectedCondition('all');
    setSelectedCampus('all');
    setTradeableOnly(false);
    setMaxPrice(MAX_PRICE_CEILING);
    setSortBy('newest');
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-[#1E3557] bg-[#0B1933]">
        <div className="relative min-h-[260px] sm:min-h-[320px] flex items-end">
          <img
            src={HERO_IMAGE}
            alt="VinSchool student commons and study atrium"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#060E1C]/95 via-[#091428]/70 to-[#091428]/30" />

          <div className="relative z-10 w-full p-6 sm:p-10 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-medium tracking-wide text-amber-300">
                {t.verifiedBannerKicker}
              </p>
              <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-white text-balance">
                {t.welcomeTitle}
              </h1>
              <p className="text-sm sm:text-base text-slate-200 max-w-xl leading-relaxed">
                {t.welcomeSub}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => catalogRef.current?.scrollIntoView({ behavior: 'smooth' })}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#060E1C] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.browseListings}
              </button>
              <button
                type="button"
                onClick={onStartSelling}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0F203D]/80 hover:bg-[#18315C] backdrop-blur-md text-white border border-white/25 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.listAnItem}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Prominent Anti-Scam & Face-to-Face Cash Disclaimer Sign */}
      <section
        aria-label={t.scamDisclaimerTitle}
        className="p-4 sm:p-5 rounded-2xl bg-amber-50 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-500/45 flex items-start gap-3.5"
      >
        <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0 mt-0.5">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div className="space-y-1 text-xs sm:text-sm">
          <h2 className="font-bold text-amber-950 dark:text-amber-200">
            {t.scamDisclaimerTitle}
          </h2>
          <p className="text-amber-900/90 dark:text-amber-100/85 leading-relaxed">
            {t.scamDisclaimerBody}
          </p>
        </div>
      </section>

      {/* Search, Filter & Fixed Category Slide Bar */}
      <section aria-label="Search and filter marketplace" className="space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full min-h-[44px] pl-10 pr-10 py-2.5 rounded-xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] text-sm text-[#0B1933] dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="relative flex items-center">
              <ArrowUpDown className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
              <select
                aria-label="Sort products"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="min-h-[44px] pl-9 pr-4 py-2 rounded-xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] text-sm font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/40 cursor-pointer"
              >
                <option value="newest">{t.sortNewest}</option>
                <option value="popular">{t.sortPopular}</option>
                <option value="price_asc">{t.sortPriceAsc}</option>
                <option value="price_desc">{t.sortPriceDesc}</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              className={`min-h-[44px] px-4 py-2 rounded-xl border text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showFilters || selectedCondition !== 'all' || selectedCampus !== 'all' || tradeableOnly || maxPrice < MAX_PRICE_CEILING
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white dark:bg-[#0F203D] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-[#1E3557] hover:border-blue-500'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>{t.filters}</span>
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                {t.conditionLabel}
              </label>
              <select
                value={selectedCondition}
                onChange={(e) => setSelectedCondition(e.target.value)}
                className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-sm text-[#0B1933] dark:text-slate-100"
              >
                <option value="all">{t.allConditions}</option>
                <option value="Brand New">{translateCondition('Brand New', language)}</option>
                <option value="Like New">{translateCondition('Like New', language)}</option>
                <option value="Good">{translateCondition('Good', language)}</option>
                <option value="Fair">{translateCondition('Fair', language)}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                {t.campusLabel}
              </label>
              <select
                value={selectedCampus}
                onChange={(e) => setSelectedCampus(e.target.value)}
                className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-sm text-[#0B1933] dark:text-slate-100"
              >
                <option value="all">{t.allCampuses}</option>
                {VINSCHOOL_CAMPUSES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                <span>{t.maxPriceLabel}</span>
                <span className="font-mono tabular-nums text-[#0B1933] dark:text-amber-300 font-semibold">
                  {maxPrice >= MAX_PRICE_CEILING ? t.anyPrice : formatVND(maxPrice)}
                </span>
              </div>
              <input
                type="range"
                min={100000}
                max={MAX_PRICE_CEILING}
                step={50000}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full h-2 rounded-lg bg-slate-200 dark:bg-[#1E3557] accent-amber-500 cursor-pointer"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTradeableOnly((v) => !v)}
                className={`flex-1 min-h-[40px] px-3 py-2 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  tradeableOnly
                    ? 'bg-amber-500 text-[#060E1C] border-amber-500'
                    : 'bg-slate-50 dark:bg-[#071021] border-slate-200 dark:border-[#1E3557] text-slate-700 dark:text-slate-200'
                }`}
              >
                <Repeat className="w-3.5 h-3.5" />
                <span className="truncate">{tradeableOnly ? t.tradeableOption : t.allItemsOption}</span>
              </button>
              <button
                type="button"
                onClick={clearFilters}
                className="min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-200 dark:border-[#1E3557] text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#173059] transition-colors whitespace-nowrap cursor-pointer"
              >
                {t.resetFilters}
              </button>
            </div>
          </div>
        )}

        {/* Fixed Horizontal Category Slide Bar with Smooth Chevron Controls & No Raw Scrollbar */}
        <div className="relative flex items-center gap-2">
          {canScrollLeft && (
            <button
              type="button"
              onClick={() => scrollCategories('left')}
              aria-label={t.scrollLeft}
              className="shrink-0 w-9 h-9 rounded-xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] flex items-center justify-center text-slate-700 dark:text-slate-200 hover:border-amber-400 shadow-sm cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}

          <div
            ref={categoryTrackRef}
            onScroll={updateCategoryScrollButtons}
            className="flex-1 flex items-center gap-2 overflow-x-auto no-scrollbar scroll-smooth py-0.5"
          >
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-white dark:bg-[#0F203D] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-[#1E3557] hover:text-[#0B1933] dark:hover:text-white'
              }`}
            >
              {t.allCategories}
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.slug)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedCategory === cat.slug
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-white dark:bg-[#0F203D] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-[#1E3557] hover:text-[#0B1933] dark:hover:text-white'
                }`}
              >
                {translateCategory(cat.name, cat.slug, language)}
              </button>
            ))}
          </div>

          {canScrollRight && (
            <button
              type="button"
              onClick={() => scrollCategories('right')}
              aria-label={t.scrollRight}
              className="shrink-0 w-9 h-9 rounded-xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] flex items-center justify-center text-slate-700 dark:text-slate-200 hover:border-amber-400 shadow-sm cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </section>

      {/* Featured & Popular sections when browsing default view */}
      {!hasActiveFilters && !loading && featuredProducts.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-baseline justify-between border-b border-slate-200 dark:border-[#1E3557] pb-3">
            <h2 className="text-xl font-bold tracking-tight text-[#0B1933] dark:text-white">{t.featuredTitle}</h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">{t.featuredSub}</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredProducts.map((product) => (
              <ProductCard
                key={`featured-${product.id}`}
                product={product}
                language={language}
                onSelect={onSelectProduct}
              />
            ))}
          </div>
        </section>
      )}

      {!hasActiveFilters && !loading && popularProducts.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-baseline justify-between border-b border-slate-200 dark:border-[#1E3557] pb-3">
            <h2 className="text-xl font-bold tracking-tight text-[#0B1933] dark:text-white">{t.popularTitle}</h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">{t.popularSub}</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {popularProducts.map((product) => (
              <ProductCard
                key={`popular-${product.id}`}
                product={product}
                language={language}
                onSelect={onSelectProduct}
              />
            ))}
          </div>
        </section>
      )}

      {/* Main Catalog / Recently Listed */}
      <section ref={catalogRef} className="space-y-4">
        <div className="flex items-baseline justify-between border-b border-slate-200 dark:border-[#1E3557] pb-3">
          <h2 className="text-xl font-bold tracking-tight text-[#0B1933] dark:text-white">
            {hasActiveFilters ? t.filteredResults : t.recentTitle}
          </h2>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {filteredProducts.length} {filteredProducts.length === 1 ? t.itemSingular : t.itemPlural}
          </span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="rounded-2xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/3] bg-slate-200 dark:bg-[#173059]" />
                <div className="p-4 space-y-3">
                  <div className="h-3 w-2/3 bg-slate-200 dark:bg-[#173059] rounded" />
                  <div className="h-5 w-4/5 bg-slate-200 dark:bg-[#173059] rounded" />
                  <div className="h-9 w-full bg-slate-200 dark:bg-[#173059] rounded-xl" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl bg-white dark:bg-[#0F203D] border border-rose-200 dark:border-rose-800/70 p-10 text-center space-y-3">
            <p className="text-base font-semibold text-rose-700 dark:text-rose-300">{t.catalogErrorTitle}</p>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto break-words">{error}</p>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="mt-2 min-h-[40px] px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-500 transition-colors cursor-pointer"
              >
                {t.catalogErrorRetryBtn}
              </button>
            )}
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] p-10 text-center space-y-3">
            <p className="text-base font-semibold text-[#0B1933] dark:text-white">{t.emptyMarketplaceTitle}</p>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {t.emptyMarketplaceDesc}
            </p>
            <button
              type="button"
              onClick={onStartSelling}
              className="mt-2 min-h-[40px] px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#060E1C] text-sm font-semibold transition-colors cursor-pointer"
            >
              {t.listAnItem}
            </button>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] p-10 text-center space-y-3">
            <p className="text-base font-semibold text-[#0B1933] dark:text-white">{t.noMatchesTitle}</p>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {t.noMatchesDesc}
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-2 min-h-[40px] px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-500 transition-colors cursor-pointer"
            >
              {t.showAllListings}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                language={language}
                onSelect={onSelectProduct}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function ProductCard({
  product,
  language,
  onSelect,
}: {
  product: Product;
  language: LanguageCode;
  onSelect: (product: Product, startCheckout?: boolean) => void;
}) {
  const t = I18N[language];
  const finalPrice = getEffectivePrice(product.price, product.discount_percent);

  return (
    <article className="group rounded-2xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5">
      <button
        type="button"
        onClick={() => onSelect(product, false)}
        className="relative aspect-[4/3] w-full bg-slate-100 dark:bg-[#071021] overflow-hidden text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      >
        <ProductImage
          src={product.images[0]}
          alt={product.title}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </button>

      <div className="p-4 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-1.5">
          {/* Zero-pill clean unboxed metadata */}
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">
            <span className="truncate">{translateCategory(product.category_name, product.category_slug, language)}</span>
            <span aria-hidden="true">·</span>
            <span className="shrink-0">{translateCondition(product.condition, language)}</span>
            <span aria-hidden="true">·</span>
            <span className="shrink-0">{product.campus}</span>
          </div>

          <button
            type="button"
            onClick={() => onSelect(product, false)}
            className="block text-left w-full cursor-pointer"
          >
            <h3 className="text-base font-semibold text-[#0B1933] dark:text-white line-clamp-1 group-hover:text-blue-600 dark:group-hover:text-amber-400 transition-colors">
              {product.title}
            </h3>
          </button>

          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 min-h-[2rem]">
            {product.description}
          </p>

          <div className="flex items-baseline justify-between pt-0.5">
            <div className="flex items-baseline gap-2">
              <span className="text-base font-bold font-mono tabular-nums text-[#0B1933] dark:text-white">
                {formatVND(finalPrice)}
              </span>
              {product.discount_percent > 0 && (
                <span className="text-xs font-mono tabular-nums line-through text-slate-400">
                  {formatVND(product.price)}
                </span>
              )}
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {product.quantity} {t.availableShort}
            </span>
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            <span>{t.cashMeetupTag}</span>
            {product.allow_trade === 1 && (
              <>
                <span aria-hidden="true"> · </span>
                <span className="text-amber-600 dark:text-amber-400 font-medium">{t.tradeOpenTag}</span>
              </>
            )}
          </p>
        </div>

        <div className="pt-3 border-t border-slate-100 dark:border-[#1E3557] space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
            <div className="flex items-center gap-1.5 truncate">
              <span className="font-medium text-[#0B1933] dark:text-slate-100 truncate">{product.seller_name}</span>
              {product.seller_verified === 1 && (
                <ShieldCheck className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400 shrink-0" aria-label="Verified student" />
              )}
              <span aria-hidden="true">·</span>
              <span className="shrink-0">{product.seller_grade}</span>
            </div>
            <div className="flex items-center gap-1 shrink-0 font-mono tabular-nums" title={t.overallHandoffScore}>
              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
              <span>{product.seller_rating.toFixed(1)}</span>
              <span className="text-slate-400 text-[11px]">({product.seller_rating_count})</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSelect(product, true)}
            className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            {t.buyNow}
          </button>
        </div>
      </div>
    </article>
  );
}
