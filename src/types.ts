export type LanguageCode = 'en' | 'vi';

export interface User {
  id: number;
  email: string;
  full_name: string;
  campus: string;
  grade: string;
  avatar_url: string;
  role: 'student' | 'admin';
  is_verified: number;
  verification_status: 'unverified' | 'pending' | 'verified';
  penalty_level: 'none' | 'warning' | 'listing_restricted' | 'temp_suspended' | 'long_suspended' | 'banned';
  suspended_until: string | null;
  suspension_reason: string;
  rating_avg: number;
  rating_count: number;
  created_at: string;
}

export interface UserPreferences {
  user_id: number;
  notify_orders: number;
  notify_messages: number;
  notify_security: number;
  privacy_show_grade: number;
  privacy_show_campus: number;
  language: LanguageCode;
  dark_mode: number;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  is_active: number;
  sort_order: number;
}

export interface Product {
  id: string | number;
  seller_id: string | number;
  seller_uid?: string;
  title: string;
  description: string;
  category_id: number;
  category_name: string;
  category_slug: string;
  condition: 'Brand New' | 'Like New' | 'Good' | 'Fair';
  price: number;
  discount_percent: number;
  original_cost: number | null;
  quantity: number;
  delivery_method: 'Campus Pickup' | 'Classroom Drop-off' | 'Both';
  campus: string;
  imageUrl?: string;
  images: string[];
  status: 'available' | 'active' | 'paused' | 'sold' | 'removed';
  is_featured: number;
  allow_trade?: number;
  trade_preferences?: string;
  views: number;
  seller_name: string;
  seller_campus: string;
  seller_grade: string;
  seller_verified: number;
  seller_rating: number;
  seller_rating_count: number;
  punctuality_avg?: number;
  accuracy_avg?: number;
  created_at: string;
  updated_at: string;
  createdAtMs?: number;
}

export interface SellerReview {
  id: number;
  rating: number;
  punctuality_rating?: number;
  accuracy_rating?: number;
  trade_id?: number | null;
  order_id?: number | null;
  comment: string;
  created_at: string;
  reviewer_name: string;
  reviewer_grade: string;
}

export interface Order {
  id: number;
  order_number: string;
  product_id: number;
  buyer_id: number;
  seller_id: number;
  quantity: number;
  unit_price: number;
  total_price: number;
  platform_fee: number;
  delivery_method: string;
  meetup_location?: string;
  payment_method?: string;
  pickup_note: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  created_at: string;
  updated_at: string;
  product_title: string;
  product_images: string[];
  product_condition: string;
  buyer_name: string;
  buyer_email: string;
  buyer_campus: string;
  buyer_grade: string;
  seller_name: string;
  seller_email: string;
  seller_campus: string;
  seller_grade: string;
  review_rating: number | null;
}

export interface TradeProposal {
  id: number;
  trade_number: string;
  proposer_id: number;
  recipient_id: number;
  target_product_id: number;
  offered_product_id: number | null;
  offered_item_title: string;
  offered_item_condition: string;
  offered_item_note: string;
  cash_adjustment: number;
  meetup_location: string;
  meetup_note: string;
  status: 'pending' | 'accepted' | 'completed' | 'declined' | 'cancelled';
  created_at: string;
  updated_at: string;
  target_product_title: string;
  target_product_images: string[];
  target_product_price: number;
  target_product_discount: number;
  target_product_condition: string;
  offered_product_images: string[];
  offered_product_price: number | null;
  proposer_name: string;
  proposer_campus: string;
  proposer_grade: string;
  proposer_rating: number;
  recipient_name: string;
  recipient_campus: string;
  recipient_grade: string;
  recipient_rating: number;
  my_review_rating: number | null;
}

export const CAMPUS_MEETUP_SPOTS = [
  'School Main Gate',
  'Campus Courtyard',
  'Main Library Entrance',
  'Cafeteria Outdoor Tables',
  'After-School Pickup Zone',
] as const;

export interface TransactionRecord {
  id: number;
  order_id: number;
  order_number: string;
  type: 'sale' | 'purchase';
  gross_amount: number;
  item_cost: number;
  fee_amount: number;
  net_profit: number;
  description: string;
  created_at: string;
}

export interface DashboardSummary {
  stats: {
    totalSales: number;
    totalPurchases: number;
    totalRevenue: number;
    totalSpending: number;
    estimatedProfit: number;
    estimatedLoss: number;
    netBalance: number;
    completedOrders: number;
    activeListings: number;
    pendingOrders: number;
  };
  chartSeries: Array<{
    label: string;
    revenue: number;
    spending: number;
    profit: number;
  }>;
  transactions: TransactionRecord[];
}

export interface ModerationAction {
  id: number;
  user_id: number;
  admin_id: number | null;
  action_type: string;
  reason: string;
  duration_days: number | null;
  expires_at: string | null;
  created_at: string;
  user_name?: string;
  user_email?: string;
  admin_name?: string;
}

export interface Appeal {
  id: number;
  user_id: number;
  moderation_action_id: number | null;
  message: string;
  status: 'pending' | 'approved' | 'rejected';
  admin_response: string;
  created_at: string;
  reviewed_at: string | null;
  student_name?: string;
  student_email?: string;
  penalty_level?: string;
  suspension_reason?: string;
}

export interface AdminReport {
  id: number;
  reporter_id: number;
  reporter_name: string;
  reporter_email: string;
  target_type: 'product' | 'user';
  target_id: number;
  target_label: string | null;
  reason: string;
  details: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'open' | 'investigating' | 'resolved' | 'dismissed';
  admin_notes: string;
  created_at: string;
  resolved_at: string | null;
}

export interface AccountSessionSlot {
  token: string;
  user: User;
  preferences: UserPreferences;
}

export const VINSCHOOL_CAMPUSES = [
  'Times City',
  'Harmony',
  'Central Park',
  'Smart City',
  'Ocean Park',
  'Imperia',
  'Grand Park',
];

export const VINSCHOOL_GRADES = [
  'Grade 6',
  'Grade 7',
  'Grade 8',
  'Grade 9',
  'Grade 10',
  'Grade 11',
  'Grade 12',
];

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 1, name: 'Books and School Supplies', slug: 'books-supplies', description: 'Textbooks & study materials', is_active: 1, sort_order: 1 },
  { id: 2, name: 'Stationery', slug: 'stationery', description: 'Pens, notebooks & supplies', is_active: 1, sort_order: 2 },
  { id: 3, name: 'Electronics and Accessories', slug: 'electronics', description: 'Calculators, chargers & tech', is_active: 1, sort_order: 3 },
  { id: 4, name: 'Clothing', slug: 'clothing', description: 'Uniforms & school apparel', is_active: 1, sort_order: 4 },
  { id: 5, name: 'Sports Equipment', slug: 'sports', description: 'Rackets, balls & PE gear', is_active: 1, sort_order: 5 },
  { id: 6, name: 'Handmade Items', slug: 'handmade', description: 'Student crafts & art', is_active: 1, sort_order: 6 },
  { id: 7, name: 'Other Approved Items', slug: 'other', description: 'Other campus essentials', is_active: 1, sort_order: 7 },
];

export function formatVND(amount: number): string {
  const formatted = Math.round(amount).toLocaleString('en-US');
  return `${formatted} ₫`;
}

export function getEffectivePrice(price: number, discountPercent: number): number {
  if (!discountPercent || discountPercent <= 0) return price;
  return Math.round(price * (1 - discountPercent / 100));
}

export function formatShortDate(iso: string): string {
  const normalized = iso.includes('T') ? iso : iso.replace(' ', 'T') + 'Z';
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function calculateFeePreview(gross: number): number {
  if (gross < 100000) return 0;
  return Math.min(15000, Math.round(gross * 0.02));
}

export const COPY = {
  en: {
    brand: 'VinMarket',
    navHome: 'Marketplace',
    navSell: 'Sell Item',
    navOrders: 'Orders',
    navDashboard: 'Dashboard',
    navAdmin: 'Staff Admin',
    navProfile: 'Account',
    welcomeTitle: 'Welcome to the VinSchool Marketplace',
    welcomeSub: 'A trusted student-to-student exchange exclusively for verified VinSchool campuses.',
    searchPlaceholder: 'Search textbooks, calculators, sports gear, or sellers...',
    buyNow: 'Buy Now',
    featuredTitle: 'Featured Listings',
    popularTitle: 'Popular on Campus',
    recentTitle: 'Recently Listed',
  },
  vi: {
    brand: 'VinMarket',
    navHome: 'Chợ Học Sinh',
    navSell: 'Đăng Bán',
    navOrders: 'Đơn Hàng',
    navDashboard: 'Tài Chính',
    navAdmin: 'Quản Trị',
    navProfile: 'Tài Khoản',
    welcomeTitle: 'Chào mừng đến với VinSchool Marketplace',
    welcomeSub: 'Không gian trao đổi và mua bán an toàn dành riêng cho học sinh VinSchool đã xác thực.',
    searchPlaceholder: 'Tìm sách giáo khoa, máy tính, đồ thể thao hoặc người bán...',
    buyNow: 'Mua Ngay',
    featuredTitle: 'Sản Phẩm Nổi Bật',
    popularTitle: 'Được Quan Tâm Nhiều',
    recentTitle: 'Mới Đăng Gần Đây',
  },
} as const;
