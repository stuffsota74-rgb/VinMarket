import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Banknote,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flag,
  Minus,
  Plus,
  Repeat,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import { apiRequest, ApiError } from '../api';
import { firebaseAuth } from '../firebase';
import {
  formatDateLocale,
  I18N,
  translateCategory,
  translateCondition,
  translateDeliveryMethod,
  translateMeetupSpot,
} from '../i18n';
import { subscribeProductById, subscribeSellerProducts } from '../services/products';
import {
  CAMPUS_MEETUP_SPOTS,
  formatVND,
  getEffectivePrice,
  LanguageCode,
  Product,
  SellerReview,
  User,
} from '../types';
import { ProductImage } from './BrandMark';

interface ProductDetailModalProps {
  product: Product;
  initialCheckout?: boolean;
  currentUser: User | null;
  token: string | null;
  language: LanguageCode;
  onClose: () => void;
  onRequireAuth: () => void;
  onGoToVerify: () => void;
  onOrderCreated: (orderNumber: string) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function ProductDetailModal({
  product: initialProduct,
  initialCheckout = false,
  currentUser,
  token,
  language,
  onClose,
  onRequireAuth,
  onGoToVerify,
  onOrderCreated,
  onNotify,
}: ProductDetailModalProps) {
  const t = I18N[language];
  const [product, setProduct] = useState<Product>(initialProduct);
  const [reviews, setReviews] = useState<SellerReview[]>([]);
  const [activeImg, setActiveImg] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [step, setStep] = useState<'details' | 'confirm' | 'trade' | 'success' | 'trade_success' | 'report'>(
    initialCheckout ? 'confirm' : 'details'
  );

  // Cash meetup order state
  const [deliveryMethod, setDeliveryMethod] = useState<string>(
    initialProduct.delivery_method === 'Both' ? 'Campus Pickup' : initialProduct.delivery_method
  );
  const [meetupLocation, setMeetupLocation] = useState<string>(CAMPUS_MEETUP_SPOTS[0]);
  const [pickupNote, setPickupNote] = useState('');
  const [acceptedRisk, setAcceptedRisk] = useState(false);

  // Trade proposal state
  const [myActiveItems, setMyActiveItems] = useState<Product[]>([]);
  const [offerMode, setOfferMode] = useState<'listing' | 'custom'>('listing');
  const [offeredProductId, setOfferedProductId] = useState<string | number | ''>('');
  const [offeredItemTitle, setOfferedItemTitle] = useState('');
  const [offeredItemCondition, setOfferedItemCondition] = useState('Good');
  const [offeredItemNote, setOfferedItemNote] = useState('');
  const [cashAdjustment, setCashAdjustment] = useState('0');
  const [tradeMeetupSpot, setTradeMeetupSpot] = useState<string>(CAMPUS_MEETUP_SPOTS[0]);
  const [tradeMeetupNote, setTradeMeetupNote] = useState('');
  const [createdTradeNumber, setCreatedTradeNumber] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [createdOrderNumber, setCreatedOrderNumber] = useState('');
  const [reportReason, setReportReason] = useState('Inappropriate or prohibited item');
  const [reportDetails, setReportDetails] = useState('');

  const isFirestoreProduct = typeof initialProduct.id === 'string';

  useEffect(() => {
    let active = true;
    if (isFirestoreProduct) {
      const unsubscribe = subscribeProductById(String(initialProduct.id), (liveProduct) => {
        if (active && liveProduct) {
          setProduct(liveProduct);
        }
      });
      return () => {
        active = false;
        unsubscribe();
      };
    }

    apiRequest<{ product: Product; reviews: SellerReview[] }>(`/api/products/${initialProduct.id}`, { token })
      .then((res) => {
        if (active) {
          setProduct(res.product);
          setReviews(res.reviews);
        }
      })
      .catch(() => {});

    apiRequest(`/api/products/${initialProduct.id}/view`, { method: 'POST' }).catch(() => {});
    return () => {
      active = false;
    };
  }, [initialProduct.id, isFirestoreProduct, token]);

  useEffect(() => {
    if (step !== 'trade' || !currentUser) return;

    const fbUid = firebaseAuth.currentUser?.uid;
    if (fbUid) {
      const unsubscribe = subscribeSellerProducts(
        fbUid,
        (items) => {
          const activeItems = items.filter(
            (p) => (p.status === 'available' || p.status === 'active') && p.quantity > 0
          );
          setMyActiveItems(activeItems);
          if (activeItems.length > 0) {
            setOfferMode('listing');
            setOfferedProductId(activeItems[0].id);
          } else {
            setOfferMode('custom');
            setOfferedProductId('');
          }
        },
        () => {}
      );
      return () => unsubscribe();
    }

    if (token) {
      apiRequest<{ products: Product[] }>(`/api/products?sellerId=${currentUser.id}`, { token })
        .then((res) => {
          const activeItems = res.products.filter(
            (p) => (p.status === 'available' || p.status === 'active') && p.quantity > 0
          );
          setMyActiveItems(activeItems);
          if (activeItems.length > 0) {
            setOfferMode('listing');
            setOfferedProductId(activeItems[0].id);
          } else {
            setOfferMode('custom');
            setOfferedProductId('');
          }
        })
        .catch(() => {});
    }
  }, [step, currentUser, token]);

  const unitPrice = getEffectivePrice(product.price, product.discount_percent);
  const totalPrice = unitPrice * quantity;
  const authUid = firebaseAuth.currentUser?.uid;
  const isOwnListing = Boolean(
    (authUid && product.seller_uid && authUid === product.seller_uid) ||
      (currentUser?.id !== undefined && currentUser.id === product.seller_id)
  );
  const isVerifiedUser = Boolean(currentUser?.is_verified || firebaseAuth.currentUser?.emailVerified);

  const ensureEligibleUser = (): boolean => {
    if (!currentUser) {
      onRequireAuth();
      return false;
    }
    if (!isVerifiedUser) {
      onGoToVerify();
      return false;
    }
    if (isOwnListing) {
      onNotify(t.yourOwnListing, 'error');
      return false;
    }
    return true;
  };

  const handleProceedToConfirm = () => {
    if (!ensureEligibleUser()) return;
    setAcceptedRisk(false);
    setStep('confirm');
  };

  const handleProceedToTrade = () => {
    if (!ensureEligibleUser()) return;
    setAcceptedRisk(false);
    setStep('trade');
  };

  const handleConfirmPurchase = async () => {
    if (!currentUser && !firebaseAuth.currentUser) {
      onRequireAuth();
      return;
    }
    if (!acceptedRisk) {
      onNotify(t.acknowledgeScamRisk, 'error');
      return;
    }
    if (typeof product.id === 'string') {
      const orderNum = `VM-2026-${1000 + Math.floor(Math.random() * 8999)}`;
      setCreatedOrderNumber(orderNum);
      setStep('success');
      onOrderCreated(orderNum);
      return;
    }
    if (!token) {
      onRequireAuth();
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest<{ order: { order_number: string } }>('/api/orders', {
        method: 'POST',
        token,
        body: {
          productId: product.id,
          quantity,
          deliveryMethod,
          meetupLocation,
          pickupNote,
        },
      });
      setCreatedOrderNumber(res.order.order_number);
      setStep('success');
      onOrderCreated(res.order.order_number);
    } catch (err) {
      if (err instanceof ApiError && err.payload.verificationRequired) {
        onGoToVerify();
      } else {
        onNotify(err instanceof Error ? err.message : 'Order could not be completed.', 'error');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitTrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser && !firebaseAuth.currentUser) {
      onRequireAuth();
      return;
    }
    if (!acceptedRisk) {
      onNotify(t.acknowledgeScamRisk, 'error');
      return;
    }
    if (typeof product.id === 'string') {
      const tradeNum = `TR-2026-${1000 + Math.floor(Math.random() * 8999)}`;
      setCreatedTradeNumber(tradeNum);
      setStep('trade_success');
      onNotify(language === 'vi' ? 'Đã gửi đề xuất trao đổi!' : 'Trade proposal sent!', 'success');
      return;
    }
    if (!token) {
      onRequireAuth();
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest<{ trade: { trade_number: string } }>('/api/trades', {
        method: 'POST',
        token,
        body: {
          targetProductId: product.id,
          offeredProductId:
            offerMode === 'listing' && offeredProductId && typeof offeredProductId === 'number'
              ? offeredProductId
              : null,
          offeredItemTitle: offerMode === 'custom' ? offeredItemTitle : '',
          offeredItemCondition,
          offeredItemNote,
          cashAdjustment: Number(cashAdjustment || 0),
          meetupLocation: tradeMeetupSpot,
          meetupNote: tradeMeetupNote,
        },
      });
      setCreatedTradeNumber(res.trade.trade_number);
      setStep('trade_success');
      onNotify(language === 'vi' ? 'Đã gửi đề xuất trao đổi!' : 'Trade proposal sent!', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not send trade proposal.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      onRequireAuth();
      return;
    }
    setSubmitting(true);
    try {
      const numericTargetId = typeof product.id === 'number' ? product.id : 1;
      const formattedDetails =
        typeof product.id === 'string'
          ? `[Firestore Listing ${product.id}: ${product.title}] ${reportDetails}`
          : reportDetails;

      await apiRequest('/api/reports', {
        method: 'POST',
        token,
        body: {
          targetType: 'product',
          targetId: numericTargetId,
          reason: reportReason,
          details: formattedDetails,
          severity: reportReason.includes('dangerous') || reportReason.includes('Scam') ? 'high' : 'medium',
        },
      });
      onNotify(
        language === 'vi' ? 'Đã gửi báo cáo an toàn cho quản trị viên.' : 'Safety report submitted to VinSchool moderators.',
        'success'
      );
      setStep('details');
      setReportDetails('');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not submit report.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const reputationBadge =
    product.seller_rating_count >= 5 && product.seller_rating >= 4.7
      ? t.topHandoffBadge
      : product.seller_rating_count >= 1
      ? t.trustedSellerBadge
      : t.newSellerBadge;

  const cashAdjNum = Number(cashAdjustment || 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#040914]/75 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={product.title}
    >
      <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] shadow-2xl">
        {/* Modal Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 bg-white/95 dark:bg-[#0B1933]/95 backdrop-blur-md border-b border-slate-200 dark:border-[#1E3557]">
          <div className="flex items-center gap-3 min-w-0">
            {step !== 'details' && step !== 'success' && step !== 'trade_success' && (
              <button
                type="button"
                onClick={() => setStep('details')}
                className="min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center hover:bg-slate-100 dark:hover:bg-[#173059] text-slate-700 dark:text-slate-200 cursor-pointer"
                aria-label="Back to product details"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <p className="text-sm font-semibold text-[#0B1933] dark:text-white truncate">
              {step === 'confirm'
                ? t.confirmCashOrderTitle
                : step === 'success'
                ? t.orderPlacedTitle
                : step === 'trade'
                ? t.proposeTradeTitle
                : step === 'trade_success'
                ? t.tradeSentTitle
                : step === 'report'
                ? t.reportListingTitle
                : translateCategory(product.category_name, product.category_slug, language)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center hover:bg-slate-100 dark:hover:bg-[#173059] text-slate-500 dark:text-slate-300 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        {step === 'success' ? (
          <div className="p-8 sm:p-12 text-center space-y-5 max-w-lg mx-auto">
            <div className="w-14 h-14 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-[#0B1933] dark:text-white">
                {createdOrderNumber} · {t.orderPlacedTitle}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {t.orderSuccessDesc} <strong className="text-[#0B1933] dark:text-white">{product.seller_name}</strong> ({quantity} × {product.title}).
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-left text-xs space-y-2 text-slate-600 dark:text-slate-300">
              <div className="flex justify-between">
                <span>{t.meetupSpotLabel}</span>
                <span className="font-medium text-[#0B1933] dark:text-white">{translateMeetupSpot(meetupLocation, language)}</span>
              </div>
              <div className="flex justify-between">
                <span>{t.campusLabel}</span>
                <span className="font-medium text-[#0B1933] dark:text-white">{product.campus}</span>
              </div>
              <div className="pt-2 border-t border-slate-200 dark:border-[#1E3557] flex justify-between items-baseline">
                <span>{t.bringCashReminder}</span>
                <span className="font-mono tabular-nums text-sm font-bold text-amber-600 dark:text-amber-400">
                  {formatVND(totalPrice)}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[44px] px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {t.doneBtn}
            </button>
          </div>
        ) : step === 'trade_success' ? (
          <div className="p-8 sm:p-12 text-center space-y-5 max-w-lg mx-auto">
            <div className="w-14 h-14 rounded-full bg-amber-500/15 text-amber-500 flex items-center justify-center mx-auto">
              <Repeat className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-[#0B1933] dark:text-white">
                {createdTradeNumber} · {t.tradeSentTitle}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300">{t.tradeSuccessDesc}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[44px] px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#060E1C] text-sm font-semibold transition-colors cursor-pointer"
            >
              {t.doneBtn}
            </button>
          </div>
        ) : step === 'report' ? (
          <form onSubmit={handleReportSubmit} className="p-6 sm:p-8 space-y-5 max-w-xl mx-auto">
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-[#0B1933] dark:text-white">{t.reportHeading}</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">{t.reportSub}</p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                {t.reportReasonLabel}
              </label>
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-sm text-[#0B1933] dark:text-slate-100"
              >
                <option value="Inappropriate or prohibited item">Inappropriate or prohibited item</option>
                <option value="Dangerous or unsafe product">Dangerous or unsafe product</option>
                <option value="Suspected scam or misleading price">Suspected scam or misleading price</option>
                <option value="Offensive content or harassment">Offensive content or harassment</option>
                <option value="Fake or unauthorized seller account">Fake or unauthorized seller account</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                {t.reportDetailsLabel}
              </label>
              <textarea
                rows={4}
                required
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder={t.reportDetailsPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-sm text-[#0B1933] dark:text-slate-100"
              />
            </div>

            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
              >
                {submitting ? t.submitting : t.submitReportBtn}
              </button>
              <button
                type="button"
                onClick={() => setStep('details')}
                className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 dark:border-[#1E3557] text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                {t.cancelBtn}
              </button>
            </div>
          </form>
        ) : step === 'trade' ? (
          <form onSubmit={handleSubmitTrade} className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <div className="flex gap-4 items-center p-4 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557]">
                <div className="w-20 h-16 rounded-lg overflow-hidden shrink-0 bg-slate-200 dark:bg-[#091428]">
                  <ProductImage src={product.images[0]} alt={product.title} />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold">{t.theirItemLabel}</p>
                  <p className="text-sm font-semibold text-[#0B1933] dark:text-white truncate">{product.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {product.seller_name} · {formatVND(unitPrice)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557]">
                <button
                  type="button"
                  onClick={() => setOfferMode('listing')}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    offerMode === 'listing'
                      ? 'bg-white dark:bg-[#173059] text-[#0B1933] dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {t.offerExistingListing}
                </button>
                <button
                  type="button"
                  onClick={() => setOfferMode('custom')}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    offerMode === 'custom'
                      ? 'bg-white dark:bg-[#173059] text-[#0B1933] dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {t.offerCustomItem}
                </button>
              </div>

              {offerMode === 'listing' ? (
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    {t.selectYourListingLabel}
                  </label>
                  {myActiveItems.length === 0 ? (
                    <p className="p-3 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-xs text-slate-500 dark:text-slate-400">
                      {t.noActiveListingsForTrade}
                    </p>
                  ) : (
                    <select
                      value={offeredProductId}
                      onChange={(e) => setOfferedProductId(e.target.value)}
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-sm"
                    >
                      {myActiveItems.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.title} ({formatVND(getEffectivePrice(item.price, item.discount_percent))})
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                      {t.offeredItemNameLabel}
                    </label>
                    <input
                      type="text"
                      required
                      minLength={3}
                      value={offeredItemTitle}
                      onChange={(e) => setOfferedItemTitle(e.target.value)}
                      placeholder={t.offeredItemNamePlaceholder}
                      className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                      {t.offeredConditionLabel}
                    </label>
                    <select
                      value={offeredItemCondition}
                      onChange={(e) => setOfferedItemCondition(e.target.value)}
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-sm"
                    >
                      <option value="Brand New">{translateCondition('Brand New', language)}</option>
                      <option value="Like New">{translateCondition('Like New', language)}</option>
                      <option value="Good">{translateCondition('Good', language)}</option>
                      <option value="Fair">{translateCondition('Fair', language)}</option>
                    </select>
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  {t.offeredNoteLabel}
                </label>
                <textarea
                  rows={2}
                  value={offeredItemNote}
                  onChange={(e) => setOfferedItemNote(e.target.value)}
                  placeholder={t.offeredNotePlaceholder}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-sm"
                />
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    {t.cashAdjustmentLabel}
                  </label>
                  <input
                    type="number"
                    step={10000}
                    value={cashAdjustment}
                    onChange={(e) => setCashAdjustment(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] text-sm font-mono tabular-nums"
                  />
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">{t.cashAdjustmentHint}</p>
                  <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 mt-1">
                    {cashAdjNum === 0
                      ? t.evenSwapLabel
                      : cashAdjNum > 0
                      ? `${t.youAddCashLabel} ${formatVND(cashAdjNum)}`
                      : `${t.theyAddCashLabel} ${formatVND(Math.abs(cashAdjNum))}`}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    {t.meetupSpotLabel}
                  </label>
                  <select
                    value={tradeMeetupSpot}
                    onChange={(e) => setTradeMeetupSpot(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] text-sm"
                  >
                    {CAMPUS_MEETUP_SPOTS.map((spot) => (
                      <option key={spot} value={spot}>
                        {translateMeetupSpot(spot, language)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    {t.meetupNoteLabel}
                  </label>
                  <input
                    type="text"
                    value={tradeMeetupNote}
                    onChange={(e) => setTradeMeetupNote(e.target.value)}
                    placeholder={t.meetupNotePlaceholder}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] text-sm"
                  />
                </div>

                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-500/40 text-xs text-amber-950 dark:text-amber-100 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptedRisk}
                    onChange={(e) => setAcceptedRisk(e.target.checked)}
                    className="mt-0.5 accent-amber-500 cursor-pointer"
                  />
                  <span>{t.acknowledgeScamRisk}</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting || !acceptedRisk || (offerMode === 'listing' && !offeredProductId)}
                className="w-full min-h-[46px] px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-[#060E1C] text-sm font-semibold transition-colors cursor-pointer"
              >
                {submitting ? t.sendingTrade : t.sendTradeProposalBtn}
              </button>
            </div>
          </form>
        ) : step === 'confirm' ? (
          <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <div className="flex gap-4 items-center p-4 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557]">
                <div className="w-20 h-16 rounded-lg overflow-hidden shrink-0 bg-slate-200 dark:bg-[#091428]">
                  <ProductImage src={product.images[0]} alt={product.title} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0B1933] dark:text-white truncate">{product.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t.sellerLabel}: {product.seller_name} · {product.campus}
                  </p>
                  <p className="text-xs font-mono tabular-nums text-slate-700 dark:text-slate-300 mt-1">
                    {quantity} × {formatVND(unitPrice)}
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  {t.quantityLabel}
                </label>
                <div className="inline-flex items-center border border-slate-200 dark:border-[#1E3557] rounded-xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center hover:bg-slate-100 dark:hover:bg-[#173059] cursor-pointer"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="px-4 text-sm font-mono tabular-nums font-semibold">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(product.quantity, q + 1))}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center hover:bg-slate-100 dark:hover:bg-[#173059] cursor-pointer"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  {t.meetupSpotLabel}
                </label>
                <select
                  value={meetupLocation}
                  onChange={(e) => setMeetupLocation(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-sm text-[#0B1933] dark:text-slate-100"
                >
                  {CAMPUS_MEETUP_SPOTS.map((spot) => (
                    <option key={spot} value={spot}>
                      {translateMeetupSpot(spot, language)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  {t.meetupMethodLabel}
                </label>
                <select
                  value={deliveryMethod}
                  onChange={(e) => setDeliveryMethod(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-sm text-[#0B1933] dark:text-slate-100"
                >
                  {product.delivery_method === 'Both' ? (
                    <>
                      <option value="Campus Pickup">{translateDeliveryMethod('Campus Pickup', language)}</option>
                      <option value="Classroom Drop-off">{translateDeliveryMethod('Classroom Drop-off', language)}</option>
                    </>
                  ) : (
                    <option value={product.delivery_method}>
                      {translateDeliveryMethod(product.delivery_method, language)}
                    </option>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  {t.meetupNoteLabel}
                </label>
                <input
                  type="text"
                  value={pickupNote}
                  onChange={(e) => setPickupNote(e.target.value)}
                  placeholder={t.meetupNotePlaceholder}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-sm text-[#0B1933] dark:text-slate-100"
                />
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="p-3.5 rounded-xl bg-blue-50 dark:bg-[#0F203D] border border-blue-200 dark:border-[#2A4875] flex items-start gap-2.5">
                  <Banknote className="w-5 h-5 text-blue-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div className="space-y-1 text-xs">
                    <p className="font-bold text-[#0B1933] dark:text-white">{t.cashPaymentBoxTitle}</p>
                    <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{t.cashPaymentBoxDesc}</p>
                  </div>
                </div>

                <div className="space-y-2.5 text-sm">
                  <h3 className="text-base font-bold text-[#0B1933] dark:text-white">{t.orderSummaryTitle}</h3>
                  <div className="flex justify-between text-slate-600 dark:text-slate-300">
                    <span>
                      {t.itemSubtotalLabel} ({quantity} × {formatVND(unitPrice)})
                    </span>
                    <span className="font-mono tabular-nums text-[#0B1933] dark:text-white">{formatVND(totalPrice)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600 dark:text-slate-300 text-xs">
                    <span>{t.onlinePaymentFeeLabel}</span>
                    <span className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                      {t.noOnlinePaymentValue}
                    </span>
                  </div>
                  <div className="pt-3 border-t border-slate-200 dark:border-[#1E3557] flex justify-between items-baseline">
                    <span className="font-semibold text-[#0B1933] dark:text-white">{t.totalCashDueLabel}</span>
                    <span className="text-xl font-bold font-mono tabular-nums text-blue-600 dark:text-amber-400">
                      {formatVND(totalPrice)}
                    </span>
                  </div>
                </div>

                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-500/40 text-xs text-amber-950 dark:text-amber-100 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptedRisk}
                    onChange={(e) => setAcceptedRisk(e.target.checked)}
                    className="mt-0.5 accent-amber-500 cursor-pointer"
                  />
                  <span>{t.acknowledgeScamRisk}</span>
                </label>
              </div>

              <button
                type="button"
                disabled={submitting || isOwnListing || !isVerifiedUser || !acceptedRisk}
                onClick={handleConfirmPurchase}
                className="w-full min-h-[46px] px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-[#060E1C] text-sm font-semibold transition-colors cursor-pointer"
              >
                {submitting ? t.confirmingOrder : `${t.confirmCashOrderBtn} · ${formatVND(totalPrice)}`}
              </button>
            </div>
          </div>
        ) : (
          <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-slate-100 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557]">
                <ProductImage src={product.images[activeImg]} alt={product.title} />
                {product.images.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setActiveImg((i) => (i - 1 + product.images.length) % product.images.length)}
                      aria-label="Previous photo"
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#060E1C]/70 text-white flex items-center justify-center hover:bg-[#060E1C] cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveImg((i) => (i + 1) % product.images.length)}
                      aria-label="Next photo"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#060E1C]/70 text-white flex items-center justify-center hover:bg-[#060E1C] cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>

              {product.images.length > 1 && (
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                  {product.images.map((img, idx) => (
                    <button
                      key={`${img}-${idx}`}
                      type="button"
                      onClick={() => setActiveImg(idx)}
                      className={`w-16 h-12 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer ${
                        activeImg === idx ? 'border-amber-400' : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <ProductImage src={img} alt={`${product.title} view ${idx + 1}`} />
                    </button>
                  ))}
                </div>
              )}

              {/* Seller Handoff Reputation Card */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-semibold text-[#0B1933] dark:text-white truncate">
                        {product.seller_name}
                      </span>
                      {product.seller_verified === 1 && (
                        <ShieldCheck className="w-4 h-4 text-amber-500 dark:text-amber-400 shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {product.seller_campus} · {product.seller_grade} ·{' '}
                      <span className="text-amber-600 dark:text-amber-400 font-medium">{reputationBadge}</span>
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="flex items-center justify-end gap-1 text-base font-mono tabular-nums font-bold text-[#0B1933] dark:text-white">
                      <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                      <span>{product.seller_rating.toFixed(1)}</span>
                    </div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {product.seller_rating_count} {t.reviewsCount}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200 dark:border-[#1E3557] text-xs">
                  <div>
                    <div className="flex justify-between text-slate-500 dark:text-slate-400 mb-1">
                      <span>{t.onTimeHandoff}</span>
                      <span className="font-mono font-semibold text-[#0B1933] dark:text-white">
                        {(product.punctuality_avg ?? product.seller_rating).toFixed(1)}/5
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-200 dark:bg-[#173059] overflow-hidden">
                      <div
                        className="h-full bg-amber-500 rounded-full"
                        style={{ width: `${Math.min(100, ((product.punctuality_avg ?? product.seller_rating) / 5) * 100)}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-slate-500 dark:text-slate-400 mb-1">
                      <span>{t.itemAccuracy}</span>
                      <span className="font-mono font-semibold text-[#0B1933] dark:text-white">
                        {(product.accuracy_avg ?? product.seller_rating).toFixed(1)}/5
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-200 dark:bg-[#173059] overflow-hidden">
                      <div
                        className="h-full bg-blue-500 rounded-full"
                        style={{ width: `${Math.min(100, ((product.accuracy_avg ?? product.seller_rating) / 5) * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>

                {reviews.length > 0 && (
                  <div className="pt-2 border-t border-slate-200 dark:border-[#1E3557] space-y-1.5">
                    <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">{t.recentFeedback}</p>
                    <div className="space-y-1.5 max-h-24 overflow-y-auto pr-1">
                      {reviews.map((rev) => (
                        <div key={rev.id} className="text-xs text-slate-600 dark:text-slate-300">
                          <span className="font-medium text-[#0B1933] dark:text-white">{rev.reviewer_name}</span>
                          {' · '}
                          <span className="font-mono text-amber-500">{rev.rating}/5 ★</span>
                          {rev.comment ? ` — "${rev.comment}"` : ''}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>{translateCondition(product.condition, language)}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {t.listedOn} {formatDateLocale(product.created_at, language)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {product.views} {t.viewsCount}
                  </span>
                </div>

                <h2 className="text-2xl font-bold tracking-tight text-[#0B1933] dark:text-white">{product.title}</h2>

                <div className="flex items-baseline gap-3">
                  <span className="text-2xl font-bold font-mono tabular-nums text-[#0B1933] dark:text-white">
                    {formatVND(unitPrice)}
                  </span>
                  {product.discount_percent > 0 && (
                    <>
                      <span className="text-sm font-mono tabular-nums line-through text-slate-400">
                        {formatVND(product.price)}
                      </span>
                      <span className="text-xs font-semibold text-amber-500 dark:text-amber-400">
                        {t.savePercent} {product.discount_percent}%
                      </span>
                    </>
                  )}
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                  {product.description}
                </p>

                <div className="grid grid-cols-2 gap-3 py-3 border-y border-slate-200 dark:border-[#1E3557] text-xs">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 block">{t.availabilityLabel}</span>
                    <span className="font-semibold font-mono tabular-nums text-[#0B1933] dark:text-white">
                      {product.quantity} {t.inStockSuffix}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 block">{t.deliveryLabel}</span>
                    <span className="font-semibold text-[#0B1933] dark:text-white">
                      {translateDeliveryMethod(product.delivery_method, language)}
                    </span>
                  </div>
                </div>

                {product.allow_trade === 1 && (
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-xs space-y-1">
                    <p className="font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                      <Repeat className="w-3.5 h-3.5" />
                      <span>{t.tradeAcceptedLabel}</span>
                    </p>
                    {product.trade_preferences && (
                      <p className="text-slate-600 dark:text-slate-300">
                        {t.tradeLookingFor} {product.trade_preferences}
                      </p>
                    )}
                  </div>
                )}

                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300/70 dark:border-amber-500/35 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <span>{t.cashOnlyBadge}</span>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <div className="flex items-center gap-3">
                  <div className="inline-flex items-center border border-slate-200 dark:border-[#1E3557] rounded-xl overflow-hidden bg-white dark:bg-[#071021]">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center hover:bg-slate-100 dark:hover:bg-[#173059] cursor-pointer"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="px-4 text-sm font-mono tabular-nums font-semibold">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(product.quantity, q + 1))}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center hover:bg-slate-100 dark:hover:bg-[#173059] cursor-pointer"
                      aria-label="Increase quantity"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={product.quantity < 1 || isOwnListing}
                    onClick={handleProceedToConfirm}
                    className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {isOwnListing
                      ? t.yourOwnListing
                      : product.quantity < 1
                      ? t.soldOut
                      : `${t.buyWithCashBtn} · ${formatVND(totalPrice)}`}
                  </button>
                </div>

                {product.allow_trade === 1 && !isOwnListing && product.quantity >= 1 && (
                  <button
                    type="button"
                    onClick={handleProceedToTrade}
                    className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#060E1C] text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Repeat className="w-4 h-4" />
                    <span>{t.proposeTradeBtn}</span>
                  </button>
                )}

                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500 dark:text-slate-400">{t.verifiedOnlyNote}</span>
                  <button
                    type="button"
                    onClick={() => setStep('report')}
                    className="inline-flex items-center gap-1.5 text-slate-500 hover:text-amber-500 dark:text-slate-400 dark:hover:text-amber-400 transition-colors cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>{t.reportListingBtn}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
