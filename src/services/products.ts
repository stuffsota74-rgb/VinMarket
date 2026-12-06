import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  Timestamp,
  Unsubscribe,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  buildFirestoreErrorInfo,
  db,
  firebaseAuth,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import { Category, LanguageCode, Product, User } from '../types';

export const ALLOWED_PRODUCT_IMAGE_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
] as const;

export const MAX_IMAGE_WIDTH = 800;
export const DEFAULT_JPEG_QUALITY = 0.7;
export const MAX_IMAGE_DATA_URL_BYTES = 700 * 1024; // ~700 KB so whole Firestore doc stays well below 1 MB
export const MAX_RAW_INPUT_BYTES = 25 * 1024 * 1024; // 25 MB raw browser file guard

export function validateProductImageFile(file: File): 'type' | 'size' | null {
  if (!ALLOWED_PRODUCT_IMAGE_TYPES.includes(file.type as (typeof ALLOWED_PRODUCT_IMAGE_TYPES)[number])) {
    return 'type';
  }
  if (file.size <= 0 || file.size > MAX_RAW_INPUT_BYTES) {
    return 'size';
  }
  return null;
}

function isSafeImageSrc(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  if (value.startsWith('https://') && value.length >= 10 && value.length <= 1000) return true;
  if (
    value.length >= 25 &&
    value.length <= 720000 &&
    /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(value)
  ) {
    return true;
  }
  return false;
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not decode the selected image file. Please try a different JPEG, PNG, or WebP photo.'));
    };
    img.src = objectUrl;
  });
}

function renderCompressedJpeg(img: HTMLImageElement, targetWidth: number, targetHeight: number, quality: number): string {
  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Your browser does not support canvas image compression.');
  }
  // White fill ensures transparent PNG/WebP images convert cleanly to JPEG
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
  return canvas.toDataURL('image/jpeg', quality);
}

/**
 * Resizes and compresses a browser File to max 800px wide, JPEG quality 0.7,
 * converting to a base64 data URL kept strictly under 700 KB for Firestore storage.
 */
export async function compressProductImageToDataUrl(file: File): Promise<string> {
  const issue = validateProductImageFile(file);
  if (issue === 'type') {
    throw new Error('Only PNG, JPEG, WebP, or GIF image files are supported.');
  }
  if (issue === 'size') {
    throw new Error('Selected file is empty or larger than 25 MB.');
  }

  const img = await loadImageElement(file);
  const naturalWidth = Math.max(1, img.naturalWidth || img.width || 1);
  const naturalHeight = Math.max(1, img.naturalHeight || img.height || 1);

  const baseScale = naturalWidth > MAX_IMAGE_WIDTH ? MAX_IMAGE_WIDTH / naturalWidth : 1;
  const baseWidth = Math.max(1, Math.round(naturalWidth * baseScale));
  const baseHeight = Math.max(1, Math.round(naturalHeight * baseScale));

  const attempts: Array<{ scale: number; quality: number }> = [
    { scale: 1, quality: DEFAULT_JPEG_QUALITY },
    { scale: 1, quality: 0.55 },
    { scale: 1, quality: 0.4 },
    { scale: 0.75, quality: 0.55 },
    { scale: 0.55, quality: 0.45 },
  ];

  let lastDataUrl = '';
  for (const attempt of attempts) {
    const w = Math.max(1, Math.round(baseWidth * attempt.scale));
    const h = Math.max(1, Math.round(baseHeight * attempt.scale));
    lastDataUrl = renderCompressedJpeg(img, w, h, attempt.quality);
    if (lastDataUrl.length <= MAX_IMAGE_DATA_URL_BYTES) {
      return lastDataUrl;
    }
  }

  throw new Error(
    `Compressed image is ${Math.round(lastDataUrl.length / 1024)} KB, which exceeds the 700 KB Firestore limit. Please choose a smaller or simpler photo.`
  );
}

export function formatProductActionError(err: unknown, language: LanguageCode): string {
  const rawMessage = err instanceof Error ? err.message : String(err ?? '');
  let message = rawMessage;

  if (rawMessage.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(rawMessage) as { error?: string; operationType?: string; path?: string };
      if (typeof parsed.error === 'string' && parsed.error.trim().length > 0) {
        message = parsed.error;
      }
    } catch {
      // Keep original message if JSON parsing fails
    }
  }

  const lower = message.toLowerCase();
  if (lower.includes('permission-denied') || lower.includes('missing or insufficient permissions')) {
    return language === 'vi'
      ? 'Không có quyền lưu tin đăng lên Firestore. Vui lòng đảm bảo bạn đã đăng nhập bằng tài khoản Google @stu.vinschool.edu.vn đã xác thực và thử lại.'
      : 'Firestore rejected this listing (permission denied). Please make sure you are signed in with a verified @stu.vinschool.edu.vn Google account and all required fields are valid.';
  }
  if (lower.includes('exceeds the maximum allowed size') || lower.includes('invalid-argument') || lower.includes('700 kb')) {
    return language === 'vi'
      ? 'Dữ liệu sản phẩm hoặc ảnh vượt quá giới hạn 1 MB của Firestore. Vui lòng chọn ảnh nhỏ hơn.'
      : 'Listing or image exceeds Firestore size limit (1 MB max). Please choose a smaller image.';
  }
  if (lower.includes('resource-exhausted') || lower.includes('quota')) {
    return language === 'vi'
      ? 'Hệ thống đang chạm giới hạn lưu trữ miễn phí hôm nay. Vui lòng thử lại sau.'
      : 'Firestore quota exceeded. Please try again after the daily reset.';
  }
  if (lower.includes('unavailable') || lower.includes('offline') || lower.includes('network')) {
    return language === 'vi'
      ? 'Không thể kết nối tới cơ sở dữ liệu Firestore. Vui lòng kiểm tra kết nối mạng và thử lại.'
      : 'Could not reach Firestore. Please check your internet connection and try again.';
  }

  return message || (language === 'vi' ? 'Không thể lưu tin đăng. Vui lòng thử lại.' : 'Could not save listing. Please try again.');
}

function timestampToIsoAndMs(value: unknown): { iso: string; ms: number } {
  if (value instanceof Timestamp) {
    const ms = value.toMillis();
    return { iso: new Date(ms).toISOString(), ms };
  }
  if (
    value &&
    typeof value === 'object' &&
    'toMillis' in value &&
    typeof (value as { toMillis: () => number }).toMillis === 'function'
  ) {
    const ms = (value as { toMillis: () => number }).toMillis();
    return { iso: new Date(ms).toISOString(), ms };
  }
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return { iso: value, ms: Number.isNaN(parsed) ? Date.now() : parsed };
  }
  return { iso: new Date().toISOString(), ms: Date.now() };
}

export function mapFirestoreProductDoc(id: string, data: Record<string, unknown>): Product {
  const created = timestampToIsoAndMs(data.createdAt);
  const updated = timestampToIsoAndMs(data.updatedAt);
  const sellerUid = typeof data.sellerId === 'string' ? data.sellerId : '';

  const primaryImageUrl = isSafeImageSrc(data.imageUrl) ? data.imageUrl : '';
  const rawImages = Array.isArray(data.images) ? data.images.filter(isSafeImageSrc) : [];
  const combinedImages = primaryImageUrl
    ? [primaryImageUrl, ...rawImages.filter((u) => u !== primaryImageUrl)]
    : rawImages;

  return {
    id,
    seller_id: sellerUid,
    seller_uid: sellerUid,
    title: String(data.title ?? ''),
    description: String(data.description ?? ''),
    category_id: Number(data.categoryId ?? 1),
    category_name: String(data.categoryName ?? 'Other Approved Items'),
    category_slug: String(data.categorySlug ?? 'other'),
    condition: (data.condition as Product['condition']) ?? 'Like New',
    price: Number(data.price ?? 0),
    discount_percent: Number(data.discountPercent ?? 0),
    original_cost:
      data.originalCost !== null && data.originalCost !== undefined ? Number(data.originalCost) : null,
    quantity: Number(data.quantity ?? 0),
    delivery_method: (data.deliveryMethod as Product['delivery_method']) ?? 'Campus Pickup',
    campus: String(data.campus ?? 'Times City'),
    imageUrl: combinedImages[0] ?? '',
    images: combinedImages,
    status: (data.status as Product['status']) ?? 'available',
    is_featured: data.isFeatured ? 1 : 0,
    allow_trade: data.allowTrade ? 1 : 0,
    trade_preferences: String(data.tradePreferences ?? ''),
    views: Number(data.views ?? 0),
    seller_name: String(data.sellerName ?? 'VinSchool Student'),
    seller_campus: String(data.sellerCampus ?? data.campus ?? 'Times City'),
    seller_grade: String(data.sellerGrade ?? 'Student'),
    seller_verified: data.sellerVerified ? 1 : 0,
    seller_rating: Number(data.sellerRating ?? 5),
    seller_rating_count: Number(data.sellerRatingCount ?? 0),
    created_at: created.iso,
    updated_at: updated.iso,
    createdAtMs: created.ms,
  };
}

export function subscribeAvailableProducts(
  onData: (products: Product[]) => void,
  onError: (message: string) => void
): Unsubscribe {
  const path = 'products';
  const q = query(collection(db, path), where('status', '==', 'available'));

  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((docSnap) => mapFirestoreProductDoc(docSnap.id, docSnap.data() as Record<string, unknown>))
        .filter((item) => item.quantity > 0)
        .sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));
      onData(list);
    },
    (error) => {
      const info = buildFirestoreErrorInfo(error, OperationType.LIST, path);
      console.error('Firestore Error: ', JSON.stringify(info));
      onError(error instanceof Error ? error.message : 'Could not load marketplace listings.');
    }
  );
}

export function subscribeSellerProducts(
  sellerUid: string,
  onData: (products: Product[]) => void,
  onError: (message: string) => void
): Unsubscribe {
  const path = 'products';
  const q = query(collection(db, path), where('sellerId', '==', sellerUid));

  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((docSnap) => mapFirestoreProductDoc(docSnap.id, docSnap.data() as Record<string, unknown>))
        .sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));
      onData(list);
    },
    (error) => {
      const info = buildFirestoreErrorInfo(error, OperationType.LIST, path);
      console.error('Firestore Error: ', JSON.stringify(info));
      onError(error instanceof Error ? error.message : 'Could not load your listings.');
    }
  );
}

export function subscribeProductById(
  productId: string,
  onData: (product: Product | null) => void,
  onError?: (message: string) => void
): Unsubscribe {
  const path = `products/${productId}`;
  return onSnapshot(
    doc(db, 'products', productId),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(mapFirestoreProductDoc(snap.id, snap.data() as Record<string, unknown>));
    },
    (error) => {
      const info = buildFirestoreErrorInfo(error, OperationType.GET, path);
      console.error('Firestore Error: ', JSON.stringify(info));
      onError?.(error instanceof Error ? error.message : 'Could not load product.');
    }
  );
}

export interface CreateFirestoreProductInput {
  title: string;
  description: string;
  category: Category;
  condition: Product['condition'];
  price: number;
  discountPercent: number;
  originalCost: number | null;
  quantity: number;
  deliveryMethod: Product['delivery_method'];
  campus: string;
  imageUrl: string;
  allowTrade: boolean;
  tradePreferences: string;
}

function clampString(value: string, max: number): string {
  return value.trim().slice(0, max);
}

export async function createFirestoreProduct(
  input: CreateFirestoreProductInput,
  sellerProfile: User
): Promise<string> {
  const authUser = firebaseAuth.currentUser;
  if (!authUser) {
    throw new Error('Please sign in with Google before publishing a product.');
  }
  if (!authUser.emailVerified) {
    throw new Error('Your Google account email must be verified to publish.');
  }

  const title = clampString(input.title, 120);
  const description = clampString(input.description, 2000);
  const price = Math.round(Number(input.price));
  const discountPercent = Math.max(0, Math.min(90, Math.round(Number(input.discountPercent || 0))));
  const quantity = Math.round(Number(input.quantity));
  const originalCost =
    input.originalCost !== null && input.originalCost !== undefined && !Number.isNaN(input.originalCost)
      ? Math.max(0, Math.min(100000000, Math.round(Number(input.originalCost))))
      : null;
  const imageUrl = input.imageUrl.trim();
  const tradePreferences = clampString(input.tradePreferences || '', 240);
  const campus = clampString(input.campus || sellerProfile.campus || 'Times City', 60);

  if (title.length < 3) {
    throw new Error('Product name must be at least 3 characters.');
  }
  if (description.length < 10) {
    throw new Error('Description must be at least 10 characters.');
  }
  if (!Number.isInteger(price) || price < 5000 || price > 50000000) {
    throw new Error('Price must be between 5,000 ₫ and 50,000,000 ₫.');
  }
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 500) {
    throw new Error('Quantity must be between 1 and 500.');
  }
  if (!isSafeImageSrc(imageUrl)) {
    throw new Error('Please select a valid product image under 700 KB.');
  }

  // Always derive sellerId from authenticated Firebase UID, never from frontend form state
  const payload = {
    sellerId: authUser.uid,
    sellerName: clampString(sellerProfile.full_name || authUser.displayName || 'VinSchool Student', 80),
    sellerCampus: clampString(sellerProfile.campus || campus || 'Times City', 60),
    sellerGrade: clampString(sellerProfile.grade || 'Grade 10', 40),
    sellerVerified: Boolean(sellerProfile.is_verified || authUser.emailVerified),
    sellerRating: Math.max(0, Math.min(5, Number(sellerProfile.rating_avg ?? 5))),
    sellerRatingCount: Math.max(0, Math.round(Number(sellerProfile.rating_count ?? 0))),
    title,
    description,
    categoryId: Math.max(1, Math.round(Number(input.category.id || 1))),
    categoryName: clampString(input.category.name || 'Other Approved Items', 80),
    categorySlug: clampString(input.category.slug || 'other', 60),
    condition: input.condition,
    price,
    discountPercent,
    originalCost,
    quantity,
    deliveryMethod: input.deliveryMethod,
    campus,
    imageUrl,
    images: [] as string[],
    allowTrade: Boolean(input.allowTrade),
    tradePreferences,
    status: 'available' as const,
    isFeatured: false,
    views: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const docRef = await addDoc(collection(db, 'products'), payload);
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'products');
  }
}

export interface UpdateFirestoreProductPatch {
  title?: string;
  description?: string;
  categoryId?: number;
  categoryName?: string;
  categorySlug?: string;
  condition?: Product['condition'];
  price?: number;
  discountPercent?: number;
  originalCost?: number | null;
  quantity?: number;
  deliveryMethod?: Product['delivery_method'];
  campus?: string;
  imageUrl?: string;
  allowTrade?: boolean;
  tradePreferences?: string;
  status?: 'available' | 'paused' | 'sold';
}

export async function updateFirestoreProduct(
  productId: string,
  patch: UpdateFirestoreProductPatch
): Promise<void> {
  const authUser = firebaseAuth.currentUser;
  if (!authUser) {
    throw new Error('Please sign in with Google to update your listing.');
  }

  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (patch.title !== undefined) cleanPatch.title = clampString(patch.title, 120);
  if (patch.description !== undefined) cleanPatch.description = clampString(patch.description, 2000);
  if (patch.categoryId !== undefined) cleanPatch.categoryId = Math.max(1, Math.round(patch.categoryId));
  if (patch.categoryName !== undefined) cleanPatch.categoryName = clampString(patch.categoryName, 80);
  if (patch.categorySlug !== undefined) cleanPatch.categorySlug = clampString(patch.categorySlug, 60);
  if (patch.condition !== undefined) cleanPatch.condition = patch.condition;
  if (patch.price !== undefined) cleanPatch.price = Math.round(Number(patch.price));
  if (patch.discountPercent !== undefined) {
    cleanPatch.discountPercent = Math.max(0, Math.min(90, Math.round(Number(patch.discountPercent))));
  }
  if (patch.originalCost !== undefined) {
    cleanPatch.originalCost =
      patch.originalCost === null ? null : Math.max(0, Math.min(100000000, Math.round(Number(patch.originalCost))));
  }
  if (patch.quantity !== undefined) cleanPatch.quantity = Math.max(0, Math.min(500, Math.round(Number(patch.quantity))));
  if (patch.deliveryMethod !== undefined) cleanPatch.deliveryMethod = patch.deliveryMethod;
  if (patch.campus !== undefined) cleanPatch.campus = clampString(patch.campus, 60);
  if (patch.imageUrl !== undefined) {
    const trimmed = patch.imageUrl.trim();
    if (!isSafeImageSrc(trimmed)) {
      throw new Error('Selected product image is invalid or exceeds 700 KB.');
    }
    cleanPatch.imageUrl = trimmed;
    cleanPatch.images = [];
  }
  if (patch.allowTrade !== undefined) cleanPatch.allowTrade = Boolean(patch.allowTrade);
  if (patch.tradePreferences !== undefined) cleanPatch.tradePreferences = clampString(patch.tradePreferences, 240);
  if (patch.status !== undefined) cleanPatch.status = patch.status;

  const path = `products/${productId}`;
  try {
    await updateDoc(doc(db, 'products', productId), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteFirestoreProduct(productId: string): Promise<void> {
  const authUser = firebaseAuth.currentUser;
  if (!authUser) {
    throw new Error('Please sign in with Google to delete your listing.');
  }

  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
