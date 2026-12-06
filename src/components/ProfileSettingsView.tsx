import { useEffect, useRef, useState } from 'react';
import {
  Award,
  Bell,
  Camera,
  CheckCircle2,
  EyeOff,
  HelpCircle,
  KeyRound,
  Languages,
  LogOut,
  MessageSquareWarning,
  Moon,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Star,
  Sun,
  User as UserIcon,
} from 'lucide-react';
import { apiRequest, fileToDataUrl } from '../api';
import { formatDateLocale, I18N, translateStatus } from '../i18n';
import {
  AccountSessionSlot,
  Appeal,
  LanguageCode,
  ModerationAction,
  SellerReview,
  User,
  UserPreferences,
  VINSCHOOL_CAMPUSES,
  VINSCHOOL_GRADES,
} from '../types';

interface ProfileSettingsViewProps {
  currentUser: User | null;
  token: string | null;
  preferences: UserPreferences;
  savedAccounts: AccountSessionSlot[];
  darkMode: boolean;
  language: LanguageCode;
  onToggleDarkMode: (next: boolean) => void;
  onChangeLanguage: (next: LanguageCode) => void;
  onUserUpdated: (user: User) => void;
  onPreferencesUpdated: (prefs: UserPreferences) => void;
  onSwitchAccount: (slot: AccountSessionSlot) => void;
  onOpenAuth: (mode?: 'login' | 'verify') => void;
  onOpenAdmin: () => void;
  onLogout: () => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function ProfileSettingsView({
  currentUser,
  token,
  preferences,
  savedAccounts,
  darkMode,
  language,
  onToggleDarkMode,
  onChangeLanguage,
  onUserUpdated,
  onPreferencesUpdated,
  onSwitchAccount,
  onOpenAuth,
  onOpenAdmin,
  onLogout,
  onNotify,
}: ProfileSettingsViewProps) {
  const t = I18N[language];
  const [section, setSection] = useState<'account' | 'preferences' | 'ratings' | 'security' | 'safety' | 'support'>('account');
  const [fullName, setFullName] = useState(currentUser?.full_name ?? '');
  const [campus, setCampus] = useState(currentUser?.campus ?? 'Times City');
  const [grade, setGrade] = useState(currentUser?.grade ?? 'Grade 10');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [modActions, setModActions] = useState<ModerationAction[]>([]);
  const [appeals, setAppeals] = useState<Appeal[]>([]);
  const [appealMessage, setAppealMessage] = useState('');

  const [myReviewsData, setMyReviewsData] = useState<{
    rating_avg: number;
    rating_count: number;
    punctuality_avg: number;
    accuracy_avg: number;
    reviews: SellerReview[];
  } | null>(null);

  const [problemReason, setProblemReason] = useState('Bug or technical issue');
  const [problemDetails, setProblemDetails] = useState('');
  const avatarInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (currentUser) {
      setFullName(currentUser.full_name);
      setCampus(currentUser.campus);
      setGrade(currentUser.grade);
    }
  }, [currentUser]);

  const loadModerationAndReviews = async () => {
    if (!token || !currentUser) return;
    try {
      const [modRes, revRes] = await Promise.all([
        apiRequest<{ actions: ModerationAction[]; appeals: Appeal[] }>('/api/account/moderation', { token }),
        apiRequest<{
          rating_avg: number;
          rating_count: number;
          punctuality_avg: number;
          accuracy_avg: number;
          reviews: SellerReview[];
        }>('/api/account/reviews', { token }),
      ]);
      setModActions(modRes.actions);
      setAppeals(modRes.appeals);
      setMyReviewsData(revRes);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadModerationAndReviews();
  }, [token, currentUser?.id]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSavingProfile(true);
    try {
      const res = await apiRequest<{ user: User }>('/api/account/profile', {
        method: 'PATCH',
        token,
        body: { full_name: fullName, campus, grade },
      });
      onUserUpdated(res.user);
      onNotify(language === 'vi' ? 'Đã lưu thông tin hồ sơ.' : 'Profile settings saved.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !token) return;
    try {
      const dataUrl = await fileToDataUrl(file);
      const uploadRes = await apiRequest<{ url: string }>('/api/upload', {
        method: 'POST',
        token,
        body: { dataUrl },
      });
      const profRes = await apiRequest<{ user: User }>('/api/account/profile', {
        method: 'PATCH',
        token,
        body: { avatar_url: uploadRes.url },
      });
      onUserUpdated(profRes.user);
      onNotify(language === 'vi' ? 'Đã cập nhật ảnh đại diện.' : 'Profile photo updated.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Photo upload failed.', 'error');
    } finally {
      if (avatarInputRef.current) avatarInputRef.current.value = '';
    }
  };

  const updatePref = async (patch: Partial<UserPreferences>) => {
    if (!token) return;
    try {
      const res = await apiRequest<{ preferences: UserPreferences }>('/api/account/preferences', {
        method: 'PATCH',
        token,
        body: patch,
      });
      onPreferencesUpdated(res.preferences);
      onNotify(language === 'vi' ? 'Đã lưu tùy chọn.' : 'Preference saved.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not save preference.', 'error');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    try {
      const res = await apiRequest<{ message: string }>('/api/account/change-password', {
        method: 'POST',
        token,
        body: { currentPassword, newPassword },
      });
      onNotify(res.message, 'success');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Password change failed.', 'error');
    }
  };

  const handleSubmitAppeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    try {
      const res = await apiRequest<{ message: string }>('/api/appeals', {
        method: 'POST',
        token,
        body: { message: appealMessage },
      });
      onNotify(res.message, 'success');
      setAppealMessage('');
      await loadModerationAndReviews();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Appeal submission failed.', 'error');
    }
  };

  const handleSubmitProblem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !currentUser) return;
    try {
      const res = await apiRequest<{ message: string }>('/api/reports', {
        method: 'POST',
        token,
        body: {
          targetType: 'user',
          targetId: currentUser.id,
          reason: problemReason,
          details: problemDetails,
          severity: 'low',
        },
      });
      onNotify(res.message, 'success');
      setProblemDetails('');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Submission failed.', 'error');
    }
  };

  if (!currentUser) {
    return (
      <div className="max-w-2xl mx-auto my-8 space-y-6">
        <div className="p-8 rounded-2xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] text-center space-y-5">
          <h1 className="text-2xl font-bold text-[#0B1933] dark:text-white">{t.guestSettingsTitle}</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">{t.guestSettingsSub}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="min-h-[44px] px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#060E1C] text-sm font-semibold cursor-pointer"
            >
              {t.signInGoogleBtn}
            </button>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-200 dark:border-[#1E3557] text-sm font-medium cursor-pointer"
            >
              {t.staffAdminConsoleBtn}
            </button>
          </div>
        </div>

        {/* Language & Theme accessible in Settings even before signing in */}
        <div className="p-6 rounded-2xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] space-y-4">
          <h2 className="text-base font-bold text-[#0B1933] dark:text-white">{t.guestDisplayPrefsTitle}</h2>

          <div className="flex flex-wrap items-center justify-between gap-4 py-2 border-t border-slate-100 dark:border-[#1E3557]">
            <div className="flex items-center gap-3">
              <Languages className="w-4 h-4 text-amber-500 shrink-0" />
              <div>
                <p className="text-sm font-medium text-[#0B1933] dark:text-white">{t.languageLabel}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.languageDesc}</p>
              </div>
            </div>
            <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557]">
              <button
                type="button"
                onClick={() => onChangeLanguage('en')}
                className={`min-h-[34px] px-3.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                  language === 'en'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => onChangeLanguage('vi')}
                className={`min-h-[34px] px-3.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                  language === 'vi'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Tiếng Việt
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 py-2 border-t border-slate-100 dark:border-[#1E3557]">
            <div className="flex items-center gap-3">
              {darkMode ? <Moon className="w-4 h-4 text-amber-400 shrink-0" /> : <Sun className="w-4 h-4 text-amber-500 shrink-0" />}
              <div>
                <p className="text-sm font-medium text-[#0B1933] dark:text-white">{t.darkModeLabel}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.darkModeDesc}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onToggleDarkMode(!darkMode)}
              className={`min-h-[36px] px-4 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                darkMode
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 dark:bg-[#173059] text-slate-700 dark:text-slate-200'
              }`}
            >
              {darkMode ? t.navyDarkValue : t.lightModeValue}
            </button>
          </div>
        </div>

        {/* Anti-Scam & Physical Cash Notice */}
        <div className="p-5 rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/40 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-950 dark:text-amber-100/90 space-y-1">
            <p className="font-bold">{t.scamDisclaimerTitle}</p>
            <p className="leading-relaxed opacity-90">{t.scamDisclaimerBody}</p>
          </div>
        </div>
      </div>
    );
  }

  const isRestricted = currentUser.penalty_level !== 'none';

  return (
    <div className="space-y-8 pb-12">
      <section className="p-6 rounded-2xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="relative w-16 h-16 rounded-full bg-slate-100 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] overflow-hidden shrink-0 flex items-center justify-center">
            {currentUser.avatar_url ? (
              <img
                src={currentUser.avatar_url}
                alt={currentUser.full_name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <UserIcon className="w-7 h-7 text-slate-400" />
            )}
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              aria-label="Upload profile picture"
              className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center text-white cursor-pointer"
            >
              <Camera className="w-5 h-5" />
            </button>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleAvatarUpload}
              className="hidden"
            />
          </div>

          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-[#0B1933] dark:text-white truncate">
                {currentUser.full_name}
              </h1>
              {currentUser.is_verified === 1 && (
                <ShieldCheck className="w-4 h-4 text-amber-500 dark:text-amber-400 shrink-0" />
              )}
            </div>
            <p className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate">{currentUser.email}</p>
            <p className="text-xs text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-1.5">
              <span>{currentUser.campus}</span>
              <span aria-hidden="true">·</span>
              <span>{currentUser.grade}</span>
              <span aria-hidden="true">·</span>
              <span className={currentUser.is_verified ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-amber-500 font-medium'}>
                {currentUser.is_verified ? t.verifiedAccountTag : t.pendingVerificationTag}
              </span>
              {currentUser.rating_count > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    {currentUser.rating_avg.toFixed(1)} ({currentUser.rating_count} {t.handoffsLabel})
                  </span>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {!currentUser.is_verified && (
            <button
              type="button"
              onClick={() => onOpenAuth('verify')}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#060E1C] text-xs font-semibold cursor-pointer"
            >
              {t.verifyEmailCodeBtn}
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenAuth('login')}
            className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 dark:border-[#1E3557] text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-[#173059] cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t.switchAccountBtn}</span>
          </button>
          <button
            type="button"
            onClick={onOpenAdmin}
            className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 dark:border-[#1E3557] text-xs font-semibold hover:bg-slate-100 dark:hover:bg-[#173059] cursor-pointer"
          >
            {t.navAdmin}
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="min-h-[40px] px-4 py-2 rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t.logOutBtn}</span>
          </button>
        </div>
      </section>

      {isRestricted && (
        <section className="p-5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 space-y-3">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-rose-900 dark:text-rose-200 capitalize">
                {t.restrictionNoticePrefix}: {currentUser.penalty_level.replace('_', ' ')}
              </h2>
              <p className="text-xs text-rose-800 dark:text-rose-300">
                {currentUser.suspension_reason || 'Safety policy review'}
                {currentUser.suspended_until && ` · ${formatDateLocale(currentUser.suspended_until, language)}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSection('safety')}
            className="min-h-[36px] px-4 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer"
          >
            {t.viewAppealBtn}
          </button>
        </section>
      )}

      {savedAccounts.length > 1 && (
        <section className="p-4 rounded-2xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] space-y-2.5">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">{t.quickSwitchTitle}</p>
          <div className="flex flex-wrap gap-2">
            {savedAccounts.map((slot) => (
              <button
                key={slot.user.id}
                type="button"
                onClick={() => onSwitchAccount(slot)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl border text-xs font-medium flex items-center gap-2 cursor-pointer ${
                  slot.user.id === currentUser.id
                    ? 'border-amber-400 bg-amber-50 dark:bg-[#173059] text-[#0B1933] dark:text-amber-300'
                    : 'border-slate-200 dark:border-[#1E3557] hover:border-blue-500'
                }`}
              >
                <span>{slot.user.full_name}</span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">({slot.user.role})</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <nav className="lg:col-span-4 lg:sticky lg:top-20 p-2 rounded-2xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] flex lg:flex-col gap-1 overflow-x-auto no-scrollbar">
          {[
            { id: 'account', label: t.navAccountInfo, icon: UserIcon },
            { id: 'preferences', label: t.navPreferences, icon: Bell },
            { id: 'ratings', label: t.navMyRatings, icon: Award },
            { id: 'security', label: t.navSecurity, icon: KeyRound },
            { id: 'safety', label: t.navSafety, icon: ShieldAlert },
            { id: 'support', label: t.navSupport, icon: HelpCircle },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id as typeof section)}
                className={`lg:w-full min-h-[44px] px-3.5 py-2.5 rounded-xl text-left text-xs sm:text-sm font-medium flex items-center gap-3 whitespace-nowrap lg:whitespace-normal shrink-0 transition-colors cursor-pointer ${
                  section === item.id
                    ? 'bg-blue-600 text-white font-semibold'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#173059]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="lg:col-span-8 p-6 rounded-2xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557]">
          {section === 'account' && (
            <form onSubmit={handleSaveProfile} className="space-y-5">
              <div>
                <h2 className="text-lg font-bold text-[#0B1933] dark:text-white">{t.profileInfoTitle}</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.profileInfoSub}</p>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  {t.studentNameLabel}
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  {t.verifiedEmailLabel}
                </label>
                <input
                  type="email"
                  disabled
                  value={currentUser.email}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-[#081224] border border-slate-200 dark:border-[#1E3557] text-sm text-slate-500 dark:text-slate-400 font-mono"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    {t.gradeLabel}
                  </label>
                  <select
                    value={grade}
                    onChange={(e) => setGrade(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-sm"
                  >
                    {VINSCHOOL_GRADES.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <button
                type="submit"
                disabled={savingProfile}
                className="min-h-[42px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer"
              >
                {savingProfile ? t.savingText : t.saveProfileBtn}
              </button>
            </form>
          )}

          {section === 'preferences' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-[#0B1933] dark:text-white">{t.prefsTitle}</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.prefsSub}</p>
              </div>

              <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-[#1E3557]">
                <div className="flex items-center justify-between gap-4 py-2">
                  <div className="flex items-center gap-3">
                    <Languages className="w-4 h-4 text-amber-500 shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-[#0B1933] dark:text-white">{t.languageLabel}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{t.languageDesc}</p>
                    </div>
                  </div>
                  <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        onChangeLanguage('en');
                        updatePref({ language: 'en' });
                      }}
                      className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                        language === 'en' ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      English
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onChangeLanguage('vi');
                        updatePref({ language: 'vi' });
                      }}
                      className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                        language === 'vi' ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      Tiếng Việt
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 py-2">
                  <div className="flex items-center gap-3">
                    {darkMode ? <Moon className="w-4 h-4 text-amber-400 shrink-0" /> : <Sun className="w-4 h-4 text-amber-500 shrink-0" />}
                    <div>
                      <p className="text-sm font-medium text-[#0B1933] dark:text-white">{t.darkModeLabel}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{t.darkModeDesc}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !darkMode;
                      onToggleDarkMode(next);
                      updatePref({ dark_mode: next ? 1 : 0 });
                    }}
                    className={`min-h-[36px] px-4 py-1.5 rounded-xl text-xs font-semibold shrink-0 cursor-pointer ${
                      darkMode
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 dark:bg-[#173059] text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {darkMode ? t.navyDarkValue : t.lightModeValue}
                  </button>
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-[#1E3557]">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">{t.notifSectionTitle}</p>
                <ToggleRow
                  label={t.notifOrdersLabel}
                  description={t.notifOrdersDesc}
                  checked={preferences.notify_orders === 1}
                  enabledText={t.enabledText}
                  disabledText={t.disabledText}
                  onToggle={(val) => updatePref({ notify_orders: val ? 1 : 0 })}
                />
                <ToggleRow
                  label={t.notifSecurityLabel}
                  description={t.notifSecurityDesc}
                  checked={preferences.notify_security === 1}
                  enabledText={t.enabledText}
                  disabledText={t.disabledText}
                  onToggle={(val) => updatePref({ notify_security: val ? 1 : 0 })}
                />
              </div>

              <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-[#1E3557]">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>{t.privacySectionTitle}</span>
                </p>
                <ToggleRow
                  label={t.privacyGradeLabel}
                  description={t.privacyGradeDesc}
                  checked={preferences.privacy_show_grade === 1}
                  enabledText={t.enabledText}
                  disabledText={t.disabledText}
                  onToggle={(val) => updatePref({ privacy_show_grade: val ? 1 : 0 })}
                />
                <ToggleRow
                  label={t.privacyCampusLabel}
                  description={t.privacyCampusDesc}
                  checked={preferences.privacy_show_campus === 1}
                  enabledText={t.enabledText}
                  disabledText={t.disabledText}
                  onToggle={(val) => updatePref({ privacy_show_campus: val ? 1 : 0 })}
                />
              </div>
            </div>
          )}

          {section === 'ratings' && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-bold text-[#0B1933] dark:text-white">{t.myHandoffRatingTitle}</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.myHandoffRatingSub}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] space-y-1">
                  <span className="text-xs text-slate-500 dark:text-slate-400">{t.overallHandoffScore}</span>
                  <div className="flex items-center gap-1.5">
                    <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
                    <span className="text-xl font-bold font-mono text-[#0B1933] dark:text-white">
                      {myReviewsData && myReviewsData.rating_count > 0 ? myReviewsData.rating_avg.toFixed(1) : '—'}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">/ 5.0</span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {myReviewsData?.rating_count ?? currentUser.rating_count} {t.reviewsCount}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] space-y-1">
                  <span className="text-xs text-slate-500 dark:text-slate-400">{t.onTimeHandoff}</span>
                  <p className="text-xl font-bold font-mono text-[#0B1933] dark:text-white">
                    {myReviewsData && myReviewsData.rating_count > 0 ? `${myReviewsData.punctuality_avg.toFixed(1)} / 5` : '—'}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] space-y-1">
                  <span className="text-xs text-slate-500 dark:text-slate-400">{t.itemAccuracy}</span>
                  <p className="text-xl font-bold font-mono text-[#0B1933] dark:text-white">
                    {myReviewsData && myReviewsData.rating_count > 0 ? `${myReviewsData.accuracy_avg.toFixed(1)} / 5` : '—'}
                  </p>
                </div>
              </div>

              {!myReviewsData || myReviewsData.reviews.length === 0 ? (
                <div className="p-6 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-xs text-slate-500 dark:text-slate-400 text-center">
                  {t.noReviewsYetText}
                </div>
              ) : (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">{t.recentFeedback}</h3>
                  {myReviewsData.reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#0B1933] dark:text-white">
                          {rev.reviewer_name} ({rev.reviewer_grade})
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono font-bold text-amber-500">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          {rev.rating}/5
                        </span>
                      </div>
                      {rev.comment && <p className="text-slate-600 dark:text-slate-300">{rev.comment}</p>}
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {formatDateLocale(rev.created_at, language)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {section === 'security' && (
            <div className="space-y-6">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  {currentUser.is_verified === 1 ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  ) : (
                    <ShieldAlert className="w-5 h-5 text-amber-500" />
                  )}
                  <div>
                    <p className="text-sm font-semibold text-[#0B1933] dark:text-white">
                      {t.securityStatusLabel}: {currentUser.is_verified ? t.verifiedStudentText : t.pendingVerificationText}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {currentUser.is_verified ? t.securityAuthorizedDesc : t.securityPendingDesc}
                    </p>
                  </div>
                </div>
                {!currentUser.is_verified && (
                  <button
                    type="button"
                    onClick={() => onOpenAuth('verify')}
                    className="min-h-[38px] px-4 py-1.5 rounded-xl bg-amber-500 text-[#060E1C] text-xs font-semibold cursor-pointer"
                  >
                    {t.verifyNowBtn}
                  </button>
                )}
              </div>

              {currentUser.role === 'admin' ? (
                <form onSubmit={handleChangePassword} className="space-y-4 pt-2 border-t border-slate-100 dark:border-[#1E3557]">
                  <h3 className="text-base font-bold text-[#0B1933] dark:text-white">{t.changePasswordTitle}</h3>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      {t.currentPasswordLabel}
                    </label>
                    <input
                      type="password"
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      {t.newPasswordLabel}
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="min-h-[42px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer"
                  >
                    {t.updatePasswordBtn}
                  </button>
                </form>
              ) : (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] space-y-1">
                  <h3 className="text-sm font-bold text-[#0B1933] dark:text-white">{t.googleSecurityManagedTitle}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {t.googleSecurityManagedDesc}
                  </p>
                </div>
              )}
            </div>
          )}

          {section === 'safety' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-[#0B1933] dark:text-white">{t.safetyTitle}</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.safetySub}</p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] space-y-1">
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.currentStandingLabel}</p>
                <p className="text-base font-bold capitalize text-[#0B1933] dark:text-white">
                  {currentUser.penalty_level === 'none' ? t.goodStandingText : currentUser.penalty_level.replace('_', ' ')}
                </p>
                {currentUser.suspension_reason && (
                  <p className="text-xs text-rose-500 dark:text-rose-400">{currentUser.suspension_reason}</p>
                )}
              </div>

              {modActions.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">{t.modHistoryTitle}</h3>
                  <div className="space-y-2">
                    {modActions.map((act) => (
                      <div
                        key={act.id}
                        className="p-3 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-xs flex justify-between gap-4"
                      >
                        <div>
                          <span className="font-semibold capitalize text-[#0B1933] dark:text-white">
                            {act.action_type.replace('_', ' ')}
                          </span>
                          <p className="text-slate-600 dark:text-slate-400 mt-0.5">{act.reason}</p>
                        </div>
                        <span className="text-slate-500 dark:text-slate-400 shrink-0">
                          {formatDateLocale(act.created_at, language)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {(isRestricted || modActions.length > 0) && (
                <form onSubmit={handleSubmitAppeal} className="space-y-3 pt-3 border-t border-slate-100 dark:border-[#1E3557]">
                  <h3 className="text-sm font-bold text-[#0B1933] dark:text-white">{t.submitAppealTitle}</h3>
                  <textarea
                    rows={3}
                    required
                    minLength={15}
                    value={appealMessage}
                    onChange={(e) => setAppealMessage(e.target.value)}
                    placeholder={t.appealPlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-sm"
                  />
                  <button
                    type="submit"
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    {t.sendAppealBtn}
                  </button>
                </form>
              )}

              {appeals.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">{t.yourAppealsTitle}</h3>
                  {appeals.map((ap) => (
                    <div
                      key={ap.id}
                      className="p-3 rounded-xl border border-slate-200 dark:border-[#1E3557] text-xs space-y-1"
                    >
                      <div className="flex justify-between">
                        <span className="font-semibold">{translateStatus(ap.status, language)}</span>
                        <span className="text-slate-500 dark:text-slate-400">
                          {formatDateLocale(ap.created_at, language)}
                        </span>
                      </div>
                      <p className="text-slate-600 dark:text-slate-400">{ap.message}</p>
                      {ap.admin_response && (
                        <p className="text-[#0B1933] dark:text-slate-200 font-medium">{ap.admin_response}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {section === 'support' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-[#0B1933] dark:text-white">{t.supportTitle}</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.supportSub}</p>
              </div>

              <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557]">
                  <p className="font-semibold text-[#0B1933] dark:text-white mb-1">{t.faqMeetupQ}</p>
                  <p>{t.faqMeetupA}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/40 text-amber-950 dark:text-amber-100">
                  <p className="font-bold mb-1">{t.faqCashQ}</p>
                  <p>{t.faqCashA}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557]">
                  <p className="font-semibold text-[#0B1933] dark:text-white mb-1">{t.faqProhibitedQ}</p>
                  <p>{t.faqProhibitedA}</p>
                </div>
              </div>

              <form onSubmit={handleSubmitProblem} className="space-y-3 pt-3 border-t border-slate-100 dark:border-[#1E3557]">
                <h3 className="text-sm font-bold text-[#0B1933] dark:text-white flex items-center gap-2">
                  <MessageSquareWarning className="w-4 h-4 text-amber-500" />
                  <span>{t.reportProblemTitle}</span>
                </h3>
                <select
                  value={problemReason}
                  onChange={(e) => setProblemReason(e.target.value)}
                  className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-sm"
                >
                  <option value="Bug or technical issue">
                    {language === 'vi' ? 'Lỗi kỹ thuật / giao diện' : 'Bug or technical issue'}
                  </option>
                  <option value="Order dispute or no-show">
                    {language === 'vi' ? 'Bùng kèo hoặc không đến gặp' : 'Order dispute or no-show'}
                  </option>
                  <option value="Scam or dishonest item description">
                    {language === 'vi' ? 'Dấu hiệu lừa đảo hoặc hàng sai mô tả' : 'Scam or dishonest item description'}
                  </option>
                  <option value="Suspected fake account">
                    {language === 'vi' ? 'Tài khoản nghi ngờ giả mạo' : 'Suspected fake account'}
                  </option>
                </select>
                <textarea
                  rows={3}
                  required
                  value={problemDetails}
                  onChange={(e) => setProblemDetails(e.target.value)}
                  placeholder={t.reportProblemPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-sm"
                />
                <button
                  type="submit"
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer"
                >
                  {t.submitReportBtn}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  enabledText,
  disabledText,
  onToggle,
}: {
  label: string;
  description: string;
  checked: boolean;
  enabledText: string;
  disabledText: string;
  onToggle: (next: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-1.5">
      <div>
        <p className="text-sm font-medium text-[#0B1933] dark:text-white">{label}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">{description}</p>
      </div>
      <button
        type="button"
        onClick={() => onToggle(!checked)}
        className={`min-h-[34px] px-3.5 py-1 rounded-xl text-xs font-semibold shrink-0 cursor-pointer ${
          checked
            ? 'bg-blue-600 text-white'
            : 'bg-slate-100 dark:bg-[#173059] text-slate-600 dark:text-slate-300'
        }`}
      >
        {checked ? enabledText : disabledText}
      </button>
    </div>
  );
}
