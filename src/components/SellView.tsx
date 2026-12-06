import { useEffect, useRef, useState } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  ImagePlus,
  Pause,
  Pencil,
  Play,
  Plus,
  Repeat,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import {
  I18N,
  translateCategory,
  translateCondition,
  translateDeliveryMethod,
  translateStatus,
} from '../i18n';
import {
  compressProductImageToDataUrl,
  createFirestoreProduct,
  deleteFirestoreProduct,
  formatProductActionError,
  subscribeSellerProducts,
  updateFirestoreProduct,
  validateProductImageFile,
} from '../services/products';
import {
  Category,
  formatVND,
  getEffectivePrice,
  LanguageCode,
  Product,
  User,
  VINSCHOOL_CAMPUSES,
} from '../types';
import { ProductImage } from './BrandMark';

interface SellViewProps {
  currentUser: User | null;
  firebaseUser: FirebaseUser | null;
  token: string | null;
  categories: Category[];
  language: LanguageCode;
  onRequireAuth: () => void;
  onGoToVerify: () => void;
  onCatalogChanged: () => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function SellView({
  currentUser,
  firebaseUser,
  categories,
  language,
  onRequireAuth,
  onGoToVerify,
  onCatalogChanged,
  onNotify,
}: SellViewProps) {
  const t = I18N[language];
  const [myListings, setMyListings] = useState<Product[]>([]);
  const [loadingListings, setLoadingListings] = useState(false);
  const [listingsError, setListingsError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState<number>(categories[0]?.id ?? 1);
  const [condition, setCondition] = useState<Product['condition']>('Like New');
  const [price, setPrice] = useState('');
  const [originalCost, setOriginalCost] = useState('');
  const [discountPercent, setDiscountPercent] = useState('0');
  const [quantity, setQuantity] = useState('1');
  const [deliveryMethod, setDeliveryMethod] = useState<Product['delivery_method']>('Campus Pickup');
  const [campus, setCampus] = useState(currentUser?.campus ?? 'Times City');
  const [allowTrade, setAllowTrade] = useState(true);
  const [tradePreferences, setTradePreferences] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [compressingImage, setCompressingImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (categories.length > 0 && !categories.some((c) => c.id === categoryId)) {
      setCategoryId(categories[0].id);
    }
  }, [categories, categoryId]);

  useEffect(() => {
    if (currentUser?.campus) setCampus(currentUser.campus);
  }, [currentUser?.campus]);

  useEffect(() => {
    if (!currentUser || !firebaseUser?.uid) {
      setMyListings([]);
      setListingsError(null);
      setLoadingListings(false);
      return;
    }

    setLoadingListings(true);
    setListingsError(null);
    const unsubscribe = subscribeSellerProducts(
      firebaseUser.uid,
      (items) => {
        setMyListings(items);
        setListingsError(null);
        setLoadingListings(false);
      },
      (errMessage) => {
        setListingsError(errMessage);
        setLoadingListings(false);
      }
    );

    return () => unsubscribe();
  }, [currentUser, firebaseUser?.uid]);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setCategoryId(categories[0]?.id ?? 1);
    setCondition('Like New');
    setPrice('');
    setOriginalCost('');
    setDiscountPercent('0');
    setQuantity('1');
    setDeliveryMethod('Campus Pickup');
    setCampus(currentUser?.campus ?? 'Times City');
    setAllowTrade(true);
    setTradePreferences('');
    setImageUrl('');
    setSubmitError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const issue = validateProductImageFile(file);
    if (issue === 'type') {
      setSubmitError(t.imageFormatError);
      onNotify(t.imageFormatError, 'error');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    if (issue === 'size') {
      setSubmitError(t.imageSizeError);
      onNotify(t.imageSizeError, 'error');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setSubmitError(null);
    setCompressingImage(true);
    try {
      const compressedDataUrl = await compressProductImageToDataUrl(file);
      setImageUrl(compressedDataUrl);
    } catch (err) {
      const msg = formatProductActionError(err, language);
      setSubmitError(msg);
      onNotify(msg, 'error');
    } finally {
      setCompressingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!currentUser || !firebaseUser) {
      onRequireAuth();
      return;
    }
    if (!currentUser.is_verified && !firebaseUser.emailVerified) {
      onGoToVerify();
      return;
    }

    if (!imageUrl) {
      setSubmitError(t.imageRequiredError);
      onNotify(t.imageRequiredError, 'error');
      return;
    }

    const parsedPrice = Number(price);
    const parsedQty = Number(quantity);
    if (title.trim().length < 3 || description.trim().length < 10) {
      const msg =
        language === 'vi'
          ? 'Vui lòng nhập tên sản phẩm (tối thiểu 3 ký tự) và mô tả chi tiết (tối thiểu 10 ký tự).'
          : 'Please enter a product title (3+ chars) and detailed description (10+ chars).';
      setSubmitError(msg);
      onNotify(msg, 'error');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice < 5000 || parsedPrice > 50000000) {
      const msg =
        language === 'vi' ? 'Giá bán phải từ 5.000 ₫ đến 50.000.000 ₫.' : 'Price must be between 5,000 ₫ and 50,000,000 ₫.';
      setSubmitError(msg);
      onNotify(msg, 'error');
      return;
    }
    if (!Number.isFinite(parsedQty) || parsedQty < (editingId ? 0 : 1) || parsedQty > 500) {
      const msg =
        language === 'vi' ? 'Số lượng phải hợp lệ (từ 1 đến 500).' : 'Please enter a valid quantity (1 to 500).';
      setSubmitError(msg);
      onNotify(msg, 'error');
      return;
    }

    const selectedCategory = categories.find((c) => c.id === categoryId) ?? categories[0];
    if (!selectedCategory) {
      const msg = language === 'vi' ? 'Vui lòng chọn danh mục sản phẩm.' : 'Category is required.';
      setSubmitError(msg);
      onNotify(msg, 'error');
      return;
    }

    setSubmitting(true);
    try {
      if (editingId) {
        await updateFirestoreProduct(editingId, {
          title,
          description,
          categoryId: selectedCategory.id,
          categoryName: selectedCategory.name,
          categorySlug: selectedCategory.slug,
          condition,
          price: parsedPrice,
          discountPercent: Number(discountPercent || 0),
          originalCost: originalCost ? Number(originalCost) : null,
          quantity: parsedQty,
          deliveryMethod,
          campus,
          allowTrade,
          tradePreferences,
          imageUrl,
        });
        onNotify(language === 'vi' ? 'Đã cập nhật tin đăng!' : 'Listing updated!', 'success');
      } else {
        await createFirestoreProduct(
          {
            title,
            description,
            category: selectedCategory,
            condition,
            price: parsedPrice,
            discountPercent: Number(discountPercent || 0),
            originalCost: originalCost ? Number(originalCost) : null,
            quantity: parsedQty,
            deliveryMethod,
            campus,
            imageUrl,
            allowTrade,
            tradePreferences,
          },
          currentUser
        );
        onNotify(
          language === 'vi'
            ? 'Sản phẩm của bạn đã hiển thị trên Chợ Học Sinh!'
            : 'Your item is now live on the VinSchool Marketplace!',
          'success'
        );
      }

      resetForm();
      onCatalogChanged();
    } catch (err) {
      const msg = formatProductActionError(err, language);
      setSubmitError(msg);
      onNotify(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (item: Product) => {
    setSubmitError(null);
    setEditingId(String(item.id));
    setTitle(item.title);
    setDescription(item.description);
    setCategoryId(item.category_id);
    setCondition(item.condition);
    setPrice(String(item.price));
    setOriginalCost(item.original_cost !== null && item.original_cost !== undefined ? String(item.original_cost) : '');
    setDiscountPercent(String(item.discount_percent));
    setQuantity(String(item.quantity));
    setDeliveryMethod(item.delivery_method);
    setCampus(item.campus);
    setAllowTrade(item.allow_trade !== 0);
    setTradePreferences(item.trade_preferences ?? '');
    setImageUrl(item.imageUrl || item.images[0] || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const updateListingQuick = async (
    item: Product,
    patch: { quantity?: number; status?: 'available' | 'paused' | 'sold' },
    successText: string
  ) => {
    if (!firebaseUser) return;
    try {
      await updateFirestoreProduct(String(item.id), patch);
      onNotify(successText, 'success');
      onCatalogChanged();
    } catch (err) {
      onNotify(formatProductActionError(err, language), 'error');
    }
  };

  const deleteListing = async (item: Product) => {
    if (!firebaseUser) return;
    try {
      const id = String(item.id);
      await deleteFirestoreProduct(id);
      onNotify(language === 'vi' ? 'Đã xóa tin đăng.' : 'Listing deleted.', 'success');
      if (editingId === id) resetForm();
      onCatalogChanged();
    } catch (err) {
      onNotify(formatProductActionError(err, language), 'error');
    }
  };

  if (!currentUser || !firebaseUser) {
    return (
      <div className="max-w-xl mx-auto my-12 p-8 rounded-2xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#0B1933] dark:text-white">{t.sellSignInTitle}</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">{t.sellSignInSub}</p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="min-h-[44px] px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#060E1C] text-sm font-semibold cursor-pointer"
        >
          {t.sellSignInBtn}
        </button>
      </div>
    );
  }

  const isVerifiedUser = Boolean(currentUser.is_verified || firebaseUser.emailVerified);

  return (
    <div className="space-y-10 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-[#1E3557] pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0B1933] dark:text-white">
            {editingId ? t.sellHeaderEdit : t.sellHeaderNew}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{t.sellHeaderSub}</p>
        </div>
        {editingId && (
          <button
            type="button"
            onClick={resetForm}
            className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 dark:border-[#1E3557] text-xs font-semibold cursor-pointer"
          >
            {t.cancelEditBtn}
          </button>
        )}
      </div>

      {!isVerifiedUser && (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">{t.verifyReqTitle}</p>
              <p className="text-xs text-amber-800 dark:text-amber-300 mt-0.5">{t.verifyReqSub}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onGoToVerify}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#060E1C] text-xs font-semibold shrink-0 cursor-pointer"
          >
            {t.verifyNowBtn}
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 p-6 rounded-2xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] space-y-5"
        >
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              {t.productNameLabel}
            </label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.productNamePlaceholder}
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              {t.descriptionLabel}
            </label>
            <textarea
              required
              minLength={10}
              maxLength={2000}
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.descriptionPlaceholder}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-sm"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">{t.imagesLabel}</label>
            <div className="flex flex-wrap items-center gap-3">
              {imageUrl && (
                <div className="relative w-28 h-20 rounded-xl overflow-hidden border border-slate-200 dark:border-[#1E3557] bg-slate-100 dark:bg-[#071021]">
                  <ProductImage src={imageUrl} alt={title || 'Product preview'} />
                  <button
                    type="button"
                    onClick={() => setImageUrl('')}
                    aria-label="Remove product image"
                    className="absolute top-1 right-1 w-6 h-6 rounded-full bg-[#060E1C]/80 text-white flex items-center justify-center hover:bg-rose-600 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
              <button
                type="button"
                disabled={compressingImage || submitting}
                onClick={() => fileInputRef.current?.click()}
                className="w-28 h-20 rounded-xl border border-dashed border-slate-300 dark:border-[#2A4875] hover:border-amber-400 flex flex-col items-center justify-center gap-1 text-xs text-slate-500 dark:text-slate-300 hover:text-amber-400 transition-colors cursor-pointer"
              >
                <ImagePlus className="w-5 h-5" />
                <span>{compressingImage ? t.uploadingText : t.addPhotoText}</span>
              </button>
              {imageUrl && (
                <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  {Math.max(1, Math.round(imageUrl.length / 1024))} KB
                </span>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleImageUpload}
                className="hidden"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                {t.categoryLabel}
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(Number(e.target.value))}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {translateCategory(c.name, c.slug, language)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                {t.conditionLabel}
              </label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as Product['condition'])}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-sm"
              >
                <option value="Brand New">{translateCondition('Brand New', language)}</option>
                <option value="Like New">{translateCondition('Like New', language)}</option>
                <option value="Good">{translateCondition('Good', language)}</option>
                <option value="Fair">{translateCondition('Fair', language)}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                {t.sellingPriceLabel}
              </label>
              <input
                type="number"
                required
                min={5000}
                step={1000}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="150000"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                {t.discountLabel}
              </label>
              <input
                type="number"
                min={0}
                max={90}
                value={discountPercent}
                onChange={(e) => setDiscountPercent(e.target.value)}
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                {t.availableQtyLabel}
              </label>
              <input
                type="number"
                required
                min={editingId ? 0 : 1}
                max={500}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-sm font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                {t.originalCostLabel}
              </label>
              <input
                type="number"
                min={0}
                step={1000}
                value={originalCost}
                onChange={(e) => setOriginalCost(e.target.value)}
                placeholder={t.originalCostPlaceholder}
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                {t.meetupMethodLabel}
              </label>
              <select
                value={deliveryMethod}
                onChange={(e) => setDeliveryMethod(e.target.value as Product['delivery_method'])}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-sm"
              >
                <option value="Campus Pickup">{translateDeliveryMethod('Campus Pickup', language)}</option>
                <option value="Classroom Drop-off">{translateDeliveryMethod('Classroom Drop-off', language)}</option>
                <option value="Both">{translateDeliveryMethod('Both', language)}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                {t.campusLabel}
              </label>
              <select
                value={campus}
                onChange={(e) => setCampus(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-sm"
              >
                {VINSCHOOL_CAMPUSES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Item Trading Option */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-start gap-2.5">
                <Repeat className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-[#0B1933] dark:text-white">{t.allowTradeToggleLabel}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">{t.allowTradeToggleDesc}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAllowTrade((v) => !v)}
                className={`min-h-[34px] px-3.5 py-1 rounded-xl text-xs font-semibold shrink-0 cursor-pointer ${
                  allowTrade
                    ? 'bg-amber-500 text-[#060E1C]'
                    : 'bg-slate-200 dark:bg-[#173059] text-slate-600 dark:text-slate-300'
                }`}
              >
                {allowTrade ? t.enabledText : t.disabledText}
              </button>
            </div>

            {allowTrade && (
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  {t.tradePrefLabel}
                </label>
                <input
                  type="text"
                  maxLength={240}
                  value={tradePreferences}
                  onChange={(e) => setTradePreferences(e.target.value)}
                  placeholder={t.tradePrefPlaceholder}
                  className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] text-xs"
                />
              </div>
            )}
          </div>

          {submitError && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/70 flex items-start gap-2.5 text-xs text-rose-800 dark:text-rose-200"
            >
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <span className="leading-relaxed break-words">{submitError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || compressingImage || !isVerifiedUser}
            className="w-full min-h-[46px] px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>
              {compressingImage
                ? t.uploadingText
                : submitting
                ? t.publishingText
                : editingId
                ? t.saveChangesBtn
                : t.publishBtn}
            </span>
          </button>
        </form>

        <section className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#0B1933] dark:text-white">{t.yourListingsTitle}</h2>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {myListings.length} {t.totalCountSuffix}
            </span>
          </div>

          {listingsError && (
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/70 flex items-start gap-3 text-xs text-rose-800 dark:text-rose-200">
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <span>{listingsError}</span>
            </div>
          )}

          {loadingListings ? (
            <div className="p-6 rounded-2xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] text-sm text-slate-500 dark:text-slate-400">
              {t.loadingListings}
            </div>
          ) : myListings.length === 0 ? (
            <div className="p-8 rounded-2xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] text-center space-y-2">
              <p className="text-sm font-semibold text-[#0B1933] dark:text-white">{t.noListingsTitle}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t.noListingsSub}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {myListings.map((item) => {
                const finalPrice = getEffectivePrice(item.price, item.discount_percent);
                const isAvailable = item.status === 'available' || item.status === 'active';
                return (
                  <div
                    key={item.id}
                    className="p-4 rounded-2xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] space-y-3"
                  >
                    <div className="flex gap-3">
                      <div className="w-20 h-16 rounded-xl overflow-hidden shrink-0 bg-slate-100 dark:bg-[#071021]">
                        <ProductImage src={item.images[0]} alt={item.title} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-medium text-slate-700 dark:text-amber-400">
                            {translateStatus(item.status, language)}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                            <Eye className="w-3.5 h-3.5" />
                            {item.views} {t.viewsCount}
                          </span>
                        </div>
                        <h3 className="text-sm font-semibold text-[#0B1933] dark:text-white truncate mt-0.5">
                          {item.title}
                        </h3>
                        <div className="flex items-center gap-3 text-xs font-mono tabular-nums mt-1 text-slate-700 dark:text-slate-300">
                          <span className="font-bold">{formatVND(finalPrice)}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {t.qtyShort}: {item.quantity}
                          </span>
                          {item.allow_trade === 1 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-amber-500 font-sans font-medium">{t.tradeOpenTag}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-[#1E3557]">
                      {item.status !== 'sold' && (
                        <>
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            className="min-h-[34px] px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#173059] hover:bg-slate-200 dark:hover:bg-[#1E3E72] text-xs font-medium flex items-center gap-1 cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>{t.editBtn}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateListingQuick(
                                item,
                                { quantity: item.quantity + 1, status: 'available' },
                                language === 'vi' ? 'Đã tăng số lượng thêm 1.' : 'Quantity increased by 1.'
                              )
                            }
                            className="min-h-[34px] px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#173059] hover:bg-slate-200 dark:hover:bg-[#1E3E72] text-xs font-mono cursor-pointer"
                          >
                            +1 {t.qtyShort}
                          </button>
                        </>
                      )}
                      {isAvailable ? (
                        <button
                          type="button"
                          onClick={() =>
                            updateListingQuick(
                              item,
                              { status: 'paused' },
                              language === 'vi' ? 'Đã tạm ẩn tin.' : 'Listing paused.'
                            )
                          }
                          className="min-h-[34px] px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#173059] hover:bg-slate-200 dark:hover:bg-[#1E3E72] text-xs font-medium flex items-center gap-1 cursor-pointer"
                        >
                          <Pause className="w-3 h-3" />
                          <span>{t.pauseBtn}</span>
                        </button>
                      ) : item.status === 'paused' ? (
                        <button
                          type="button"
                          onClick={() =>
                            updateListingQuick(
                              item,
                              { status: 'available' },
                              language === 'vi' ? 'Đã hiện lại tin.' : 'Listing resumed.'
                            )
                          }
                          className="min-h-[34px] px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-medium flex items-center gap-1 cursor-pointer"
                        >
                          <Play className="w-3 h-3" />
                          <span>{t.resumeBtn}</span>
                        </button>
                      ) : null}
                      {item.status !== 'sold' && (
                        <button
                          type="button"
                          onClick={() =>
                            updateListingQuick(
                              item,
                              { status: 'sold', quantity: 0 },
                              language === 'vi' ? 'Đã đánh dấu đã bán.' : 'Marked as sold.'
                            )
                          }
                          className="min-h-[34px] px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#173059] hover:bg-slate-200 dark:hover:bg-[#1E3E72] text-xs font-medium flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{t.markSoldBtn}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteListing(item)}
                        className="min-h-[34px] px-2.5 py-1 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 text-xs font-medium flex items-center gap-1 ml-auto cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>{t.deleteBtn}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
