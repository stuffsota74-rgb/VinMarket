import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { BarChart3, Home, PlusSquare, Search, User as UserIcon } from 'lucide-react';
import { apiRequest } from './api';
import { AdminDashboardView } from './components/AdminDashboardView';
import { AuthModal } from './components/AuthModal';
import { BrandCrest } from './components/BrandMark';
import { DashboardOrdersView } from './components/DashboardOrdersView';
import { MarketplaceView } from './components/MarketplaceView';
import { ProductDetailModal } from './components/ProductDetailModal';
import { ProfileSettingsView } from './components/ProfileSettingsView';
import { SellView } from './components/SellView';
import { firebaseAuth, signOutFirebase } from './firebase';
import { I18N } from './i18n';
import { subscribeAvailableProducts } from './services/products';
import {
  AccountSessionSlot,
  Category,
  DEFAULT_CATEGORIES,
  LanguageCode,
  Product,
  User,
  UserPreferences,
} from './types';

type ActiveView = 'home' | 'sell' | 'orders' | 'dashboard' | 'profile' | 'admin';

const DEFAULT_PREFS: UserPreferences = {
  user_id: 0,
  notify_orders: 1,
  notify_messages: 1,
  notify_security: 1,
  privacy_show_grade: 1,
  privacy_show_campus: 1,
  language: 'en',
  dark_mode: 1,
};

export default function App() {
  const [view, setView] = useState<ActiveView>('home');
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [catalogRefreshKey, setCatalogRefreshKey] = useState(0);

  // Firebase Auth + Express session state
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(firebaseAuth.currentUser);
  const [token, setToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_PREFS);
  const [savedAccounts, setSavedAccounts] = useState<AccountSessionSlot[]>([]);

  // Navy Blue Dark theme active by default
  const [darkMode, setDarkMode] = useState(true);
  const [language, setLanguage] = useState<LanguageCode>('en');
  const [langExplicitlySet, setLangExplicitlySet] = useState(false);

  // Modals & notifications
  const [selectedProduct, setSelectedProduct] = useState<{ product: Product; checkout: boolean } | null>(null);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'verify' | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const currentUserRef = useRef<User | null>(null);
  const t = I18N[language];

  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(timer);
  }, [toast]);

  const handleLanguageChange = (nextLang: LanguageCode) => {
    setLanguage(nextLang);
    setLangExplicitlySet(true);
  };

  const handleAuthenticated = useCallback(
    (nextToken: string, user: User, prefs: UserPreferences) => {
      setToken(nextToken);
      setCurrentUser(user);
      setPreferences(prefs);
      setDarkMode(prefs.dark_mode === 1);
      if (!langExplicitlySet) {
        setLanguage(prefs.language === 'vi' ? 'vi' : 'en');
      } else if (prefs.language !== language) {
        apiRequest('/api/account/preferences', {
          method: 'PATCH',
          token: nextToken,
          body: { language },
        }).catch(() => {});
      }

      setSavedAccounts((prev) => {
        const filtered = prev.filter((slot) => slot.user.id !== user.id);
        return [{ token: nextToken, user, preferences: prefs }, ...filtered];
      });
    },
    [langExplicitlySet, language]
  );

  // Keep Firebase Auth state synced across refreshes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(firebaseAuth, async (fbUser) => {
      setFirebaseUser(fbUser);

      if (fbUser && fbUser.email?.toLowerCase().endsWith('@stu.vinschool.edu.vn')) {
        const emailLower = fbUser.email.toLowerCase();
        if (!currentUserRef.current || currentUserRef.current.email.toLowerCase() !== emailLower) {
          try {
            const idToken = await fbUser.getIdToken();
            const res = await apiRequest<{ token: string; user: User; preferences: UserPreferences }>(
              '/api/auth/google',
              {
                method: 'POST',
                body: { idToken },
              }
            );
            handleAuthenticated(res.token, res.user, res.preferences);
          } catch {
            // Leave session unset if backend exchange rejects
          }
        }
      }
    });
    return () => unsubscribe();
  }, [handleAuthenticated]);

  // Load categories from Express backend with resilient fallback
  useEffect(() => {
    apiRequest<{ categories: Category[] }>('/api/categories')
      .then((res) => {
        if (Array.isArray(res.categories) && res.categories.length > 0) {
          setCategories(res.categories);
        }
      })
      .catch(() => {
        setCategories(DEFAULT_CATEGORIES);
      });
  }, []);

  // Real-time Firestore listener for shared available marketplace products
  useEffect(() => {
    setLoadingCatalog(true);
    setCatalogError(null);
    const unsubscribe = subscribeAvailableProducts(
      (liveProducts) => {
        setProducts(liveProducts);
        setCatalogError(null);
        setLoadingCatalog(false);
      },
      (errMessage) => {
        setCatalogError(errMessage);
        setLoadingCatalog(false);
      }
    );
    return () => unsubscribe();
  }, [catalogRefreshKey]);

  const loadCatalog = useCallback(() => {
    setCatalogRefreshKey((k) => k + 1);
  }, []);

  const handleSwitchAccount = (slot: AccountSessionSlot) => {
    setToken(slot.token);
    setCurrentUser(slot.user);
    setPreferences(slot.preferences);
    setDarkMode(slot.preferences.dark_mode === 1);
    if (!langExplicitlySet) {
      setLanguage(slot.preferences.language === 'vi' ? 'vi' : 'en');
    }
    showToast(`${t.switchedAccountMsg} ${slot.user.full_name}`, 'success');
  };

  const handleLogout = async () => {
    if (token) {
      await apiRequest('/api/auth/logout', { method: 'POST', token }).catch(() => {});
    }
    await signOutFirebase().catch(() => {});
    const remaining = savedAccounts.filter((s) => s.user.id !== currentUser?.id);
    setSavedAccounts(remaining);
    setToken(null);
    setCurrentUser(null);
    setFirebaseUser(null);
    setPreferences(DEFAULT_PREFS);
    showToast(t.signedOutMsg, 'success');
    if (view === 'admin') setView('home');
  };

  const handleMobileSearch = () => {
    setView('home');
    setTimeout(() => {
      searchInputRef.current?.focus();
      searchInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F6FB] text-[#0B1933] dark:bg-[#091428] dark:text-slate-100 transition-colors duration-200">
      {/* Desktop & Mobile Top Navigation Bar (Strict 3-Zone Contract, Navy Blue Signature) */}
      <header className="sticky top-0 z-30 h-14 sm:h-16 bg-[#0B1933]/95 dark:bg-[#060E1C]/95 text-white backdrop-blur-md border-b border-[#1E3557]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark + Uploaded Logo */}
          <button
            type="button"
            onClick={() => setView('home')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-lg"
          >
            <BrandCrest className="w-8 h-8 shrink-0" />
            <span className="text-lg font-bold tracking-tight font-display text-white">
              {t.brand}
            </span>
          </button>

          {/* Zone 2: 5 Concise Single-Line Nav Links (Desktop) */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            <TopNavLink active={view === 'home'} onClick={() => setView('home')}>
              {t.navHome}
            </TopNavLink>
            <TopNavLink active={view === 'sell'} onClick={() => setView('sell')}>
              {t.navSell}
            </TopNavLink>
            <TopNavLink active={view === 'orders'} onClick={() => setView('orders')}>
              {t.navOrdersTrades}
            </TopNavLink>
            <TopNavLink active={view === 'dashboard'} onClick={() => setView('dashboard')}>
              {t.navDashboard}
            </TopNavLink>
            <TopNavLink active={view === 'profile'} onClick={() => setView('profile')}>
              {t.navProfile}
            </TopNavLink>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center shrink-0">
            {currentUser ? (
              <button
                type="button"
                onClick={() => setView(currentUser.role === 'admin' ? 'admin' : 'profile')}
                className="min-h-[38px] px-4 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#060E1C] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 max-w-[170px] truncate cursor-pointer"
              >
                {currentUser.full_name}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalMode('login')}
                className="min-h-[38px] px-4 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#060E1C] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.signIn}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 pb-24 md:pb-12">
        {view === 'home' && (
          <MarketplaceView
            products={products}
            categories={categories}
            loading={loadingCatalog}
            error={catalogError}
            language={language}
            searchInputRef={searchInputRef}
            onRetry={loadCatalog}
            onSelectProduct={(product, checkout = false) => setSelectedProduct({ product, checkout })}
            onStartSelling={() => setView('sell')}
          />
        )}

        {view === 'sell' && (
          <SellView
            currentUser={currentUser}
            firebaseUser={firebaseUser}
            token={token}
            categories={categories}
            language={language}
            onRequireAuth={() => setAuthModalMode('login')}
            onGoToVerify={() => setAuthModalMode('verify')}
            onCatalogChanged={loadCatalog}
            onNotify={showToast}
          />
        )}

        {(view === 'dashboard' || view === 'orders') && (
          <DashboardOrdersView
            initialTab={view === 'orders' ? 'orders' : 'overview'}
            currentUser={currentUser}
            token={token}
            language={language}
            onRequireAuth={() => setAuthModalMode('login')}
            onCatalogChanged={loadCatalog}
            onNotify={showToast}
          />
        )}

        {view === 'profile' && (
          <ProfileSettingsView
            currentUser={currentUser}
            token={token}
            preferences={preferences}
            savedAccounts={savedAccounts}
            darkMode={darkMode}
            language={language}
            onToggleDarkMode={setDarkMode}
            onChangeLanguage={handleLanguageChange}
            onUserUpdated={(updated) => {
              setCurrentUser(updated);
              setSavedAccounts((prev) =>
                prev.map((slot) => (slot.user.id === updated.id ? { ...slot, user: updated } : slot))
              );
            }}
            onPreferencesUpdated={(prefs) => {
              setPreferences(prefs);
              setDarkMode(prefs.dark_mode === 1);
              setLanguage(prefs.language === 'vi' ? 'vi' : 'en');
            }}
            onSwitchAccount={handleSwitchAccount}
            onOpenAuth={(mode = 'login') => setAuthModalMode(mode)}
            onOpenAdmin={() => setView('admin')}
            onLogout={handleLogout}
            onNotify={showToast}
          />
        )}

        {view === 'admin' && (
          <AdminDashboardView
            currentUser={currentUser}
            token={token}
            language={language}
            onAuthenticated={handleAuthenticated}
            onCatalogChanged={loadCatalog}
            onNotify={showToast}
          />
        )}
      </main>

      {/* Clean Quiet Footer */}
      <footer className="hidden md:block border-t border-slate-200 dark:border-[#1E3557] bg-white dark:bg-[#060E1C]">
        <div className="max-w-7xl mx-auto px-6 py-6 flex items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <span>{t.footerTagline}</span>
          <div className="flex items-center gap-5 shrink-0">
            <button
              type="button"
              onClick={() => setView('profile')}
              className="hover:text-[#0B1933] dark:hover:text-white cursor-pointer whitespace-nowrap"
            >
              {t.footerSafety}
            </button>
            <button
              type="button"
              onClick={() => setView('admin')}
              className="hover:text-amber-500 dark:hover:text-amber-400 font-medium cursor-pointer whitespace-nowrap"
            >
              {t.navAdmin}
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-[#0B1933]/95 dark:bg-[#060E1C]/95 backdrop-blur-md border-t border-[#1E3557] grid grid-cols-5 items-center"
      >
        <MobileTab
          label={t.mobileHome}
          active={view === 'home'}
          icon={<Home className="w-5 h-5" />}
          onClick={() => setView('home')}
        />
        <MobileTab
          label={t.mobileSearch}
          active={false}
          icon={<Search className="w-5 h-5" />}
          onClick={handleMobileSearch}
        />
        <MobileTab
          label={t.mobileSell}
          active={view === 'sell'}
          icon={<PlusSquare className="w-5 h-5" />}
          onClick={() => setView('sell')}
        />
        <MobileTab
          label={t.mobileActivity}
          active={view === 'dashboard' || view === 'orders'}
          icon={<BarChart3 className="w-5 h-5" />}
          onClick={() => setView('orders')}
        />
        <MobileTab
          label={t.mobileProfile}
          active={view === 'profile' || view === 'admin'}
          icon={<UserIcon className="w-5 h-5" />}
          onClick={() => setView('profile')}
        />
      </nav>

      {/* Product Detail, Cash Meetup & Trade Proposal Modal */}
      {selectedProduct && (
        <ProductDetailModal
          product={selectedProduct.product}
          initialCheckout={selectedProduct.checkout}
          currentUser={currentUser}
          token={token}
          language={language}
          onClose={() => setSelectedProduct(null)}
          onRequireAuth={() => {
            setSelectedProduct(null);
            setAuthModalMode('login');
          }}
          onGoToVerify={() => {
            setSelectedProduct(null);
            setAuthModalMode('verify');
          }}
          onOrderCreated={() => {
            loadCatalog();
          }}
          onNotify={showToast}
        />
      )}

      {/* Google Sign-In & Verification Modal */}
      {authModalMode && (
        <AuthModal
          initialMode={authModalMode}
          currentUser={currentUser}
          token={token}
          language={language}
          onClose={() => setAuthModalMode(null)}
          onAuthenticated={handleAuthenticated}
          onNotify={showToast}
        />
      )}

      {/* Non-blocking Toast Banner */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 max-w-sm px-4 py-3 rounded-xl shadow-lg border text-xs font-medium transition-all ${
            toast.type === 'error'
              ? 'bg-rose-600 text-white border-rose-700'
              : 'bg-[#0F203D] text-white border-[#2B4B80] dark:bg-amber-500 dark:text-[#060E1C] dark:border-amber-400'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

function TopNavLink({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
        active
          ? 'border-amber-400 text-white font-semibold'
          : 'border-transparent text-slate-300 hover:text-white'
      }`}
    >
      {children}
    </button>
  );
}

function MobileTab({
  label,
  active,
  icon,
  onClick,
}: {
  label: string;
  active: boolean;
  icon: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
        active ? 'text-amber-400' : 'text-slate-400 hover:text-slate-200'
      }`}
    >
      {icon}
      <span className="text-[10px] font-medium tracking-tight truncate max-w-[64px]">{label}</span>
    </button>
  );
}
