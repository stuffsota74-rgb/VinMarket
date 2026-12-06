import Database from 'better-sqlite3';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashPassword } from './security.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_PATH = path.resolve(__dirname, '..', 'vinschool_marketplace.db');

export const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      campus TEXT NOT NULL DEFAULT 'Times City',
      grade TEXT NOT NULL DEFAULT 'Grade 10',
      avatar_url TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
      is_verified INTEGER NOT NULL DEFAULT 0,
      verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('unverified', 'pending', 'verified')),
      penalty_level TEXT NOT NULL DEFAULT 'none' CHECK (penalty_level IN ('none', 'warning', 'listing_restricted', 'temp_suspended', 'long_suspended', 'banned')),
      suspended_until TEXT,
      suspension_reason TEXT NOT NULL DEFAULT '',
      rating_avg REAL NOT NULL DEFAULT 5.0,
      rating_count INTEGER NOT NULL DEFAULT 0,
      is_demo_student INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      token_hash TEXT NOT NULL UNIQUE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS verification_codes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL,
      code_hash TEXT NOT NULL,
      preview_code TEXT NOT NULL,
      purpose TEXT NOT NULL CHECK (purpose IN ('verify_email', 'reset_password')),
      expires_at TEXT NOT NULL,
      used INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      slug TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL DEFAULT '',
      is_active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      seller_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      category_id INTEGER NOT NULL REFERENCES categories(id),
      condition TEXT NOT NULL CHECK (condition IN ('Brand New', 'Like New', 'Good', 'Fair')),
      price INTEGER NOT NULL CHECK (price > 0),
      discount_percent INTEGER NOT NULL DEFAULT 0 CHECK (discount_percent >= 0 AND discount_percent <= 90),
      original_cost INTEGER,
      quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 0),
      delivery_method TEXT NOT NULL DEFAULT 'Campus Pickup' CHECK (delivery_method IN ('Campus Pickup', 'Classroom Drop-off', 'Both')),
      campus TEXT NOT NULL DEFAULT 'Times City',
      images TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'sold', 'removed')),
      is_featured INTEGER NOT NULL DEFAULT 0,
      allow_trade INTEGER NOT NULL DEFAULT 1,
      trade_preferences TEXT NOT NULL DEFAULT '',
      views INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT NOT NULL UNIQUE,
      product_id INTEGER NOT NULL REFERENCES products(id),
      buyer_id INTEGER NOT NULL REFERENCES users(id),
      seller_id INTEGER NOT NULL REFERENCES users(id),
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      unit_price INTEGER NOT NULL,
      total_price INTEGER NOT NULL,
      platform_fee INTEGER NOT NULL DEFAULT 0,
      delivery_method TEXT NOT NULL,
      meetup_location TEXT NOT NULL DEFAULT 'School Main Gate',
      payment_method TEXT NOT NULL DEFAULT 'Physical Cash (Face-to-Face)',
      pickup_note TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS trade_proposals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      trade_number TEXT NOT NULL UNIQUE,
      proposer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      recipient_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      target_product_id INTEGER NOT NULL REFERENCES products(id),
      offered_product_id INTEGER REFERENCES products(id),
      offered_item_title TEXT NOT NULL,
      offered_item_condition TEXT NOT NULL DEFAULT 'Good',
      offered_item_note TEXT NOT NULL DEFAULT '',
      cash_adjustment INTEGER NOT NULL DEFAULT 0,
      meetup_location TEXT NOT NULL DEFAULT 'School Main Gate',
      meetup_note TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'completed', 'declined', 'cancelled')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      type TEXT NOT NULL CHECK (type IN ('sale', 'purchase')),
      gross_amount INTEGER NOT NULL,
      item_cost INTEGER NOT NULL DEFAULT 0,
      fee_amount INTEGER NOT NULL DEFAULT 0,
      net_profit INTEGER NOT NULL DEFAULT 0,
      description TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reporter_id INTEGER NOT NULL REFERENCES users(id),
      target_type TEXT NOT NULL CHECK (target_type IN ('product', 'user')),
      target_id INTEGER NOT NULL,
      reason TEXT NOT NULL,
      details TEXT NOT NULL DEFAULT '',
      severity TEXT NOT NULL DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
      status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'investigating', 'resolved', 'dismissed')),
      admin_notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      resolved_at TEXT
    );

    CREATE TABLE IF NOT EXISTS moderation_actions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      admin_id INTEGER REFERENCES users(id),
      action_type TEXT NOT NULL CHECK (action_type IN ('warning', 'listing_restriction', 'temp_suspension', 'long_suspension', 'permanent_ban', 'reinstated', 'listing_removed')),
      reason TEXT NOT NULL,
      duration_days INTEGER,
      expires_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS appeals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      moderation_action_id INTEGER REFERENCES moderation_actions(id),
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
      admin_response TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      reviewed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS user_preferences (
      user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      notify_orders INTEGER NOT NULL DEFAULT 1,
      notify_messages INTEGER NOT NULL DEFAULT 1,
      notify_security INTEGER NOT NULL DEFAULT 1,
      privacy_show_grade INTEGER NOT NULL DEFAULT 1,
      privacy_show_campus INTEGER NOT NULL DEFAULT 1,
      language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'vi')),
      dark_mode INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS seller_reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
      trade_id INTEGER REFERENCES trade_proposals(id) ON DELETE CASCADE,
      reviewer_id INTEGER NOT NULL REFERENCES users(id),
      seller_id INTEGER NOT NULL REFERENCES users(id),
      rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
      punctuality_rating INTEGER NOT NULL DEFAULT 5 CHECK (punctuality_rating >= 1 AND punctuality_rating <= 5),
      accuracy_rating INTEGER NOT NULL DEFAULT 5 CHECK (accuracy_rating >= 1 AND accuracy_rating <= 5),
      comment TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  runMigrations();
  seedInitialData();
}

function runMigrations(): void {
  const productCols = db.prepare('PRAGMA table_info(products)').all() as Array<{ name: string }>;
  if (!productCols.some((c) => c.name === 'allow_trade')) {
    db.exec('ALTER TABLE products ADD COLUMN allow_trade INTEGER NOT NULL DEFAULT 1');
  }
  if (!productCols.some((c) => c.name === 'trade_preferences')) {
    db.exec("ALTER TABLE products ADD COLUMN trade_preferences TEXT NOT NULL DEFAULT ''");
  }

  const orderCols = db.prepare('PRAGMA table_info(orders)').all() as Array<{ name: string }>;
  if (!orderCols.some((c) => c.name === 'meetup_location')) {
    db.exec("ALTER TABLE orders ADD COLUMN meetup_location TEXT NOT NULL DEFAULT 'School Main Gate'");
  }
  if (!orderCols.some((c) => c.name === 'payment_method')) {
    db.exec("ALTER TABLE orders ADD COLUMN payment_method TEXT NOT NULL DEFAULT 'Physical Cash (Face-to-Face)'");
  }

  const reviewCols = db.prepare('PRAGMA table_info(seller_reviews)').all() as Array<{ name: string }>;
  if (!reviewCols.some((c) => c.name === 'trade_id')) {
    db.exec(`
      CREATE TABLE seller_reviews_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_id INTEGER UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
        trade_id INTEGER REFERENCES trade_proposals(id) ON DELETE CASCADE,
        reviewer_id INTEGER NOT NULL REFERENCES users(id),
        seller_id INTEGER NOT NULL REFERENCES users(id),
        rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
        punctuality_rating INTEGER NOT NULL DEFAULT 5 CHECK (punctuality_rating >= 1 AND punctuality_rating <= 5),
        accuracy_rating INTEGER NOT NULL DEFAULT 5 CHECK (accuracy_rating >= 1 AND accuracy_rating <= 5),
        comment TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      INSERT INTO seller_reviews_new (id, order_id, reviewer_id, seller_id, rating, comment, created_at)
      SELECT id, order_id, reviewer_id, seller_id, rating, comment, created_at FROM seller_reviews;
      DROP TABLE seller_reviews;
      ALTER TABLE seller_reviews_new RENAME TO seller_reviews;
    `);
  }

  db.exec(`
    CREATE UNIQUE INDEX IF NOT EXISTS idx_reviews_trade_reviewer
    ON seller_reviews(trade_id, reviewer_id)
    WHERE trade_id IS NOT NULL;
  `);

  const legacyStudents = db
    .prepare(
      "SELECT id, email FROM users WHERE role = 'student' AND email LIKE '%@vinschool.edu.vn' AND email NOT LIKE '%@stu.vinschool.edu.vn'"
    )
    .all() as Array<{ id: number; email: string }>;
  for (const st of legacyStudents) {
    const nextEmail = st.email.replace(/@vinschool\.edu\.vn$/i, '@stu.vinschool.edu.vn');
    const conflict = db.prepare('SELECT id FROM users WHERE email = ?').get(nextEmail);
    if (!conflict) {
      db.prepare('UPDATE users SET email = ? WHERE id = ?').run(nextEmail, st.id);
      db.prepare('UPDATE verification_codes SET email = ? WHERE email = ?').run(nextEmail, st.email);
    }
  }

  const tradeCount = (db.prepare('SELECT COUNT(*) as c FROM trade_proposals').get() as { c: number }).c;
  if (tradeCount === 0) {
    const linh = db.prepare("SELECT id FROM users WHERE email = 'linh.tran@stu.vinschool.edu.vn'").get() as { id: number } | undefined;
    const nam = db.prepare("SELECT id FROM users WHERE email = 'nam.le@stu.vinschool.edu.vn'").get() as { id: number } | undefined;
    const khanh = db.prepare("SELECT id FROM users WHERE email = 'khanh.pham@stu.vinschool.edu.vn'").get() as { id: number } | undefined;
    const p1 = db.prepare("SELECT id FROM products WHERE title LIKE 'Cambridge IGCSE%' LIMIT 1").get() as { id: number } | undefined;
    const p3 = db.prepare("SELECT id FROM products WHERE title LIKE 'Crimson & Charcoal%' LIMIT 1").get() as { id: number } | undefined;
    const p4 = db.prepare("SELECT id FROM products WHERE title LIKE 'Carbon-Fiber Badminton%' LIMIT 1").get() as { id: number } | undefined;
    const p5 = db.prepare("SELECT id FROM products WHERE title LIKE 'Hand-Stitched Canvas%' LIMIT 1").get() as { id: number } | undefined;

    if (linh && nam && khanh && p1 && p3 && p4 && p5) {
      db.prepare(`
        INSERT INTO trade_proposals (trade_number, proposer_id, recipient_id, target_product_id, offered_product_id, offered_item_title, offered_item_condition, offered_item_note, cash_adjustment, meetup_location, meetup_note, status, created_at, updated_at)
        VALUES
          ('TR-2026-2001', ?, ?, ?, ?, 'Hand-Stitched Canvas Campus Tote + Art Marker Set', 'Brand New', 'Plus 150,000 VND physical cash at meetup', 150000, 'School Main Gate', 'Meet outside main gate at 4:15 PM after dismissal', 'pending', datetime('now', '-5 hours'), datetime('now', '-5 hours')),
          ('TR-2026-2002', ?, ?, ?, ?, 'Crimson & Charcoal Knit Varsity Cardigan (Size M)', 'Good', 'Straight swap near the sports court', 0, 'Campus Courtyard', 'Meet outside PE building after badminton club', 'accepted', datetime('now', '-1 days'), datetime('now', '-12 hours')),
          ('TR-2026-2003', ?, ?, ?, NULL, 'IB Mathematics HL Revision Guide (2025)', 'Like New', 'Clean copy + 50,000 VND cash', 50000, 'Main Library', 'Outside library entrance at lunch break', 'completed', datetime('now', '-3 days'), datetime('now', '-2 days'))
      `).run(
        linh.id, nam.id, p1.id, p5.id,
        khanh.id, nam.id, p4.id, p3.id,
        nam.id, khanh.id, p3.id
      );

      db.prepare(`
        UPDATE products SET trade_preferences = 'Open to Cambridge Biology/Chemistry books or graphing gear' WHERE id = ?
      `).run(p1.id);
      db.prepare(`
        UPDATE products SET trade_preferences = 'Looking for sports gear or Grade 11 study guides' WHERE id = ?
      `).run(p3.id);
    }
  }
}

function seedInitialData(): void {
  const categoryCount = (db.prepare('SELECT COUNT(*) as count FROM categories').get() as { count: number }).count;
  if (categoryCount === 0) {
    const insertCat = db.prepare(
      'INSERT INTO categories (name, slug, description, is_active, sort_order) VALUES (?, ?, ?, 1, ?)'
    );
    const categories = [
      ['Books & School Supplies', 'books-supplies', 'Cambridge textbooks, study guides, lab notebooks, and academic sets.', 1],
      ['Stationery', 'stationery', 'Pens, architectural rulers, planners, art markers, and desk organizers.', 2],
      ['Electronics & Accessories', 'electronics', 'Graphing calculators, USB-C hubs, headphones, and tablet styluses.', 3],
      ['Clothing', 'clothing', 'Clean VinSchool-approved apparel, varsity cardigans, and PE kits.', 4],
      ['Sports Equipment', 'sports', 'Badminton rackets, basketballs, swimming gear, and club equipment.', 5],
      ['Handmade Items', 'handmade', 'Student-crafted canvas totes, club pins, crochet charms, and art prints.', 6],
      ['Other Approved Items', 'other', 'Musical accessories, board games, and campus-approved essentials.', 7],
    ];
    for (const [name, slug, desc, order] of categories) {
      insertCat.run(name, slug, desc, order);
    }
  }

  const userCount = (db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number }).count;
  if (userCount > 0) return;

  const insertUser = db.prepare(`
    INSERT INTO users (email, password_hash, full_name, campus, grade, avatar_url, role, is_verified, verification_status, penalty_level, rating_avg, rating_count, is_demo_student)
    VALUES (?, ?, ?, ?, ?, ?, 'student', ?, ?, 'none', ?, ?, 1)
  `);

  // Note: Demo student accounts use non-admin preview switching via /api/auth/student-switch
  // and can also reset their password via the VinSchool email reset flow.
  const demoPlaceholderHash = hashPassword('vinschool-student-preview');

  const linhId = insertUser.run(
    'linh.tran@stu.vinschool.edu.vn',
    demoPlaceholderHash,
    'Trần Khánh Linh',
    'Times City',
    'Grade 11',
    '',
    1,
    'verified',
    4.9,
    12
  ).lastInsertRowid as number;

  const namId = insertUser.run(
    'nam.le@stu.vinschool.edu.vn',
    demoPlaceholderHash,
    'Lê Hoàng Nam',
    'Harmony',
    'Grade 12',
    '',
    1,
    'verified',
    4.8,
    8
  ).lastInsertRowid as number;

  const khanhId = insertUser.run(
    'khanh.pham@stu.vinschool.edu.vn',
    demoPlaceholderHash,
    'Phạm Gia Khánh',
    'Smart City',
    'Grade 10',
    '',
    1,
    'verified',
    5.0,
    5
  ).lastInsertRowid as number;

  const anId = insertUser.run(
    'an.hoang@stu.vinschool.edu.vn',
    demoPlaceholderHash,
    'Hoàng Minh An',
    'Central Park',
    'Grade 9',
    '',
    0,
    'pending',
    5.0,
    0
  ).lastInsertRowid as number;

  const insertPrefs = db.prepare('INSERT OR IGNORE INTO user_preferences (user_id) VALUES (?)');
  for (const uid of [linhId, namId, khanhId, anId]) {
    insertPrefs.run(uid);
  }

  const getCatId = (slug: string): number =>
    (db.prepare('SELECT id FROM categories WHERE slug = ?').get(slug) as { id: number }).id;

  const insertProduct = db.prepare(`
    INSERT INTO products (seller_id, title, description, category_id, condition, price, discount_percent, original_cost, quantity, delivery_method, campus, images, status, is_featured, views, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', ?))
  `);

  const p1 = insertProduct.run(
    namId,
    'Cambridge IGCSE & A-Level STEM Textbook Bundle',
    'Complete 6-volume hardcover Mathematics, Calculus, Physics, and Chemistry reference set used for Grade 11–12 honors track. Crisp pages with zero highlighting. Includes a linen grid notebook and solid brass ruler.',
    getCatId('books-supplies'),
    'Like New',
    480000,
    15,
    620000,
    2,
    'Campus Pickup',
    'Harmony',
    JSON.stringify(['/src/assets/images/product_cambridge_books_1795316208325.jpg']),
    'active',
    1,
    148,
    '-4 days'
  ).lastInsertRowid as number;

  const p2 = insertProduct.run(
    linhId,
    'Graphing Calculator Pro + Precision Aluminum Stylus',
    'Approved for Cambridge IGCSE, IB, and AP Mathematics examinations. Screen is spotless, battery holds full charge, and comes bundled with a weighted aluminum stylus pen for tablet note-taking.',
    getCatId('electronics'),
    'Like New',
    950000,
    10,
    1250000,
    1,
    'Both',
    'Times City',
    JSON.stringify(['/src/assets/images/product_tech_calculator_1795316207565.jpg']),
    'active',
    1,
    214,
    '-3 days'
  ).lastInsertRowid as number;

  const p3 = insertProduct.run(
    khanhId,
    'Crimson & Charcoal Knit Varsity Cardigan (Size M)',
    'Heavyweight breathable cotton-knit varsity cardigan in school crimson and charcoal stripes. Freshly laundered, wooden buttons intact, ideal for cool morning assemblies and air-conditioned classrooms.',
    getCatId('clothing'),
    'Good',
    320000,
    0,
    450000,
    3,
    'Campus Pickup',
    'Smart City',
    JSON.stringify(['/src/assets/images/product_campus_hoodie_1795316207963.jpg']),
    'active',
    1,
    96,
    '-2 days'
  ).lastInsertRowid as number;

  const p4 = insertProduct.run(
    namId,
    'Carbon-Fiber Badminton Racket + 12 Feather Shuttlecocks',
    'Lightweight 4U carbon-fiber racket strung at 24 lbs with fresh crimson overgrip, paired with an unopened tube of tournament feather shuttlecocks. Great for PE electives and after-school badminton club.',
    getCatId('sports'),
    'Like New',
    540000,
    0,
    700000,
    2,
    'Both',
    'Harmony',
    JSON.stringify(['/src/assets/images/product_badminton_set_1795316207351.jpg']),
    'active',
    0,
    132,
    '-1 days'
  ).lastInsertRowid as number;

  const p5 = insertProduct.run(
    linhId,
    'Hand-Stitched Canvas Campus Tote + Art Marker Set',
    'Handcrafted by VinSchool Art & Craft Club using 14oz unbleached canvas with crimson geometric embroidery and reinforced pockets sized for a 14-inch laptop. Includes 4 dual-tip illustration markers.',
    getCatId('handmade'),
    'Brand New',
    240000,
    0,
    115000,
    5,
    'Classroom Drop-off',
    'Times City',
    JSON.stringify(['/src/assets/images/product_handmade_tote_1795316207487.jpg']),
    'active',
    1,
    179,
    '-12 hours'
  ).lastInsertRowid as number;

  const p6 = insertProduct.run(
    linhId,
    'Architectural Brass Ruler & Linen Study Planner Set',
    'Minimalist dot-grid hardcover planner paired with a laser-etched brass 20cm ruler and fine-liner pens. Unused spare from semester stationery pack.',
    getCatId('stationery'),
    'Brand New',
    145000,
    0,
    90000,
    4,
    'Both',
    'Times City',
    JSON.stringify(['/src/assets/images/product_cambridge_books_1795316208325.jpg']),
    'active',
    0,
    64,
    '-6 hours'
  ).lastInsertRowid as number;

  // Seed realistic completed and active orders + financial transactions for student dashboard visibility
  const insertOrder = db.prepare(`
    INSERT INTO orders (order_number, product_id, buyer_id, seller_id, quantity, unit_price, total_price, platform_fee, delivery_method, pickup_note, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', ?), datetime('now', ?))
  `);

  const insertTx = db.prepare(`
    INSERT INTO transactions (order_id, user_id, type, gross_amount, item_cost, fee_amount, net_profit, description, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now', ?))
  `);

  // Order 1: Completed sale by Linh to Khanh (Profitable handmade tote)
  const o1 = insertOrder.run(
    'VS-2026-1001', p5, khanhId, linhId, 2, 240000, 480000, 9600, 'Classroom Drop-off', 'Building T3 Locker Lobby, 12:15 PM', 'completed', '-6 days', '-5 days'
  ).lastInsertRowid as number;
  insertTx.run(o1, linhId, 'sale', 480000, 230000, 9600, 240400, 'Sold 2 × Hand-Stitched Canvas Campus Tote + Art Marker Set', '-5 days');
  insertTx.run(o1, khanhId, 'purchase', 480000, 0, 0, -480000, 'Purchased 2 × Hand-Stitched Canvas Campus Tote + Art Marker Set', '-5 days');

  // Order 2: Completed sale by Nam to Linh (Textbooks sold below original new cost -> real loss example for student clarity)
  const o2 = insertOrder.run(
    'VS-2026-1002', p1, linhId, namId, 1, 408000, 408000, 8160, 'Campus Pickup', 'Main Library Reading Tables, 3:30 PM', 'completed', '-4 days', '-3 days'
  ).lastInsertRowid as number;
  insertTx.run(o2, namId, 'sale', 408000, 620000, 8160, -220160, 'Sold 1 × Cambridge IGCSE & A-Level STEM Textbook Bundle', '-3 days');
  insertTx.run(o2, linhId, 'purchase', 408000, 0, 0, -408000, 'Purchased 1 × Cambridge IGCSE & A-Level STEM Textbook Bundle', '-3 days');

  // Order 3: Completed sale by Linh to Nam (Stationery pack)
  const o3 = insertOrder.run(
    'VS-2026-1003', p6, namId, linhId, 1, 145000, 145000, 2900, 'Both', 'Student Commons Table 2', 'completed', '-2 days', '-1 days'
  ).lastInsertRowid as number;
  insertTx.run(o3, linhId, 'sale', 145000, 90000, 2900, 52100, 'Sold 1 × Architectural Brass Ruler & Linen Study Planner Set', '-1 days');
  insertTx.run(o3, namId, 'purchase', 145000, 0, 0, -145000, 'Purchased 1 × Architectural Brass Ruler & Linen Study Planner Set', '-1 days');

  // Order 4: Confirmed active order
  insertOrder.run(
    'VS-2026-1004', p3, linhId, khanhId, 1, 320000, 320000, 6400, 'Campus Pickup', 'Smart City Atrium Reception after dismissal', 'confirmed', '-10 hours', '-8 hours'
  );

  // Order 5: Pending order
  insertOrder.run(
    'VS-2026-1005', p4, khanhId, namId, 1, 540000, 540000, 10800, 'Campus Pickup', 'Gymnasium Entrance before Badminton Club', 'pending', '-2 hours', '-2 hours'
  );

  // Seed 1 sample review
  db.prepare(`
    INSERT INTO seller_reviews (order_id, reviewer_id, seller_id, rating, comment)
    VALUES (?, ?, ?, 5, 'Super neat stitching and delivered right between periods!')
  `).run(o1, khanhId, linhId);
}
