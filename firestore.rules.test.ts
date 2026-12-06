import assert from 'node:assert/strict';

interface AuthContext {
  uid: string;
  emailVerified: boolean;
}

const SERVER_TIME = '__SERVER_TIMESTAMP__';

const REQUIRED_BASE_KEYS = [
  'sellerId',
  'sellerName',
  'sellerCampus',
  'sellerGrade',
  'sellerVerified',
  'sellerRating',
  'sellerRatingCount',
  'title',
  'description',
  'categoryId',
  'categoryName',
  'categorySlug',
  'condition',
  'price',
  'discountPercent',
  'originalCost',
  'quantity',
  'deliveryMethod',
  'campus',
  'images',
  'allowTrade',
  'tradePreferences',
  'status',
  'isFeatured',
  'views',
  'createdAt',
  'updatedAt',
] as const;

const ALLOWED_PRODUCT_KEYS = [...REQUIRED_BASE_KEYS, 'imageUrl'] as const;

function isValidId(id: string): boolean {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && /^[a-zA-Z0-9_\-]+$/.test(id);
}

function isValidImageUrlField(url: unknown): boolean {
  if (typeof url !== 'string') return false;
  if (url.length >= 10 && url.length <= 1000 && url.startsWith('https://')) return true;
  if (
    url.length >= 25 &&
    url.length <= 720000 &&
    /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(url)
  ) {
    return true;
  }
  return false;
}

function validateCreateProduct(
  auth: AuthContext | null,
  productId: string,
  payload: Record<string, unknown>
): boolean {
  if (!auth || !auth.emailVerified) return false;
  if (!isValidId(productId)) return false;

  const keys = Object.keys(payload);
  if (!REQUIRED_BASE_KEYS.every((k) => keys.includes(k))) return false;
  if (!keys.every((k) => (ALLOWED_PRODUCT_KEYS as readonly string[]).includes(k))) return false;
  if (!('imageUrl' in payload) || !isValidImageUrlField(payload.imageUrl)) return false;

  if (payload.sellerId !== auth.uid) return false;
  if (payload.status !== 'available') return false;
  if (
    typeof payload.quantity !== 'number' ||
    !Number.isInteger(payload.quantity) ||
    payload.quantity < 1 ||
    payload.quantity > 500
  ) {
    return false;
  }
  if (payload.views !== 0 || payload.isFeatured !== false) return false;
  if (payload.createdAt !== SERVER_TIME || payload.updatedAt !== SERVER_TIME) return false;

  if (typeof payload.title !== 'string' || payload.title.length < 3 || payload.title.length > 120) return false;
  if (typeof payload.description !== 'string' || payload.description.length < 10 || payload.description.length > 2000) {
    return false;
  }
  if (typeof payload.price !== 'number' || payload.price < 5000 || payload.price > 50000000) return false;
  if (
    !Array.isArray(payload.images) ||
    payload.images.length > 5 ||
    !payload.images.every((u) => typeof u === 'string' && u.startsWith('https://') && u.length >= 10 && u.length <= 1000)
  ) {
    return false;
  }
  return true;
}

function validateUpdateProduct(
  auth: AuthContext | null,
  productId: string,
  existing: Record<string, unknown>,
  incoming: Record<string, unknown>
): boolean {
  if (!auth || !auth.emailVerified) return false;
  if (!isValidId(productId)) return false;
  if (existing.sellerId !== auth.uid) return false;
  if (existing.status === 'sold') return false;
  if (incoming.sellerId !== existing.sellerId) return false;
  if (incoming.createdAt !== existing.createdAt) return false;
  if (incoming.updatedAt !== SERVER_TIME) return false;
  if ('imageUrl' in incoming && !isValidImageUrlField(incoming.imageUrl)) return false;
  return true;
}

function validateDeleteProduct(
  auth: AuthContext | null,
  productId: string,
  existing: Record<string, unknown>
): boolean {
  if (!auth || !auth.emailVerified) return false;
  if (!isValidId(productId)) return false;
  return existing.sellerId === auth.uid;
}

function makeValidPayload(uid: string): Record<string, unknown> {
  return {
    sellerId: uid,
    sellerName: 'Tran Gia Linh',
    sellerCampus: 'Times City',
    sellerGrade: 'Grade 11',
    sellerVerified: true,
    sellerRating: 5,
    sellerRatingCount: 0,
    title: 'Cambridge Physics IGCSE Book',
    description: 'Clean fourth edition textbook with zero highlighted pages.',
    categoryId: 1,
    categoryName: 'Books and School Supplies',
    categorySlug: 'books-supplies',
    condition: 'Like New',
    price: 180000,
    discountPercent: 0,
    originalCost: null,
    quantity: 1,
    deliveryMethod: 'Campus Pickup',
    campus: 'Times City',
    imageUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA==',
    images: [],
    allowTrade: true,
    tradePreferences: 'Math HL workbook',
    status: 'available',
    isFeatured: false,
    views: 0,
    createdAt: SERVER_TIME,
    updatedAt: SERVER_TIME,
  };
}

const studentA: AuthContext = { uid: 'stu_uid_alpha', emailVerified: true };
const studentB: AuthContext = { uid: 'stu_uid_beta', emailVerified: true };
const unverifiedStudent: AuthContext = { uid: 'stu_uid_unverified', emailVerified: false };

// Valid two-student posting & retrieval baseline
const validA = makeValidPayload(studentA.uid);
const validB = makeValidPayload(studentB.uid);
assert.equal(validateCreateProduct(studentA, 'prod_alpha_1', validA), true);
assert.equal(validateCreateProduct(studentB, 'prod_beta_1', validB), true);

// Dirty Dozen checks -> must return false (PERMISSION_DENIED)
assert.equal(validateCreateProduct(null, 'prod_1', validA), false, '1. Unauthenticated create rejected');
assert.equal(
  validateCreateProduct(unverifiedStudent, 'prod_2', makeValidPayload(unverifiedStudent.uid)),
  false,
  '2. Unverified email rejected'
);
assert.equal(
  validateCreateProduct(studentA, 'prod_3', makeValidPayload(studentB.uid)),
  false,
  '3. Seller UID spoofing rejected'
);
assert.equal(
  validateCreateProduct(studentA, 'prod_4', { ...validA, adminApproved: true }),
  false,
  '4. Ghost field injection rejected'
);
assert.equal(
  validateCreateProduct(studentA, 'prod_5', { ...validA, createdAt: '2020-01-01T00:00:00Z' }),
  false,
  '5. Client timestamp forgery rejected'
);
assert.equal(
  validateCreateProduct(studentA, 'prod_6', { ...validA, status: 'sold', isFeatured: true }),
  false,
  '6. Status shortcutting rejected'
);
assert.equal(
  validateCreateProduct(studentA, 'prod_7', {
    ...validA,
    imageUrl: 'data:image/jpeg;base64,' + 'A'.repeat(730000),
  }),
  false,
  '7. Oversized imageUrl (> 720 KB) rejected'
);
assert.equal(
  validateCreateProduct(studentA, 'prod_8', { ...validA, imageUrl: 'javascript:alert(1)' }),
  false,
  '8. Malicious imageUrl rejected'
);
assert.equal(
  validateUpdateProduct(studentB, 'prod_alpha_1', validA, { ...validA, title: 'Hacked' }),
  false,
  '9. Cross-student update rejected'
);
assert.equal(validateDeleteProduct(studentB, 'prod_alpha_1', validA), false, '10. Cross-student delete rejected');
assert.equal(
  validateUpdateProduct(studentA, 'prod_alpha_1', validA, { ...validA, sellerId: studentB.uid }),
  false,
  '11. Seller reassignment rejected'
);
assert.equal(
  validateUpdateProduct(studentA, 'prod_alpha_1', { ...validA, status: 'sold' }, validA),
  false,
  '12. Terminal sold lock enforced'
);

console.log('All Dirty Dozen and two-student ownership invariants passed.');
