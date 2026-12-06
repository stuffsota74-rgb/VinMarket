import { useEffect, useState } from 'react';
import { Lock, Plus, Star, Trash2, UserCheck, UserX } from 'lucide-react';
import { apiRequest } from '../api';
import { formatDateLocale, I18N, translateCategory, translateStatus } from '../i18n';
import {
  AdminReport,
  Appeal,
  Category,
  formatVND,
  LanguageCode,
  ModerationAction,
  Product,
  User,
  UserPreferences,
} from '../types';

interface AdminStudentRow extends User {
  listing_count: number;
  order_count: number;
}

interface AdminDashboardViewProps {
  currentUser: User | null;
  token: string | null;
  language: LanguageCode;
  onAuthenticated: (token: string, user: User, preferences: UserPreferences) => void;
  onCatalogChanged: () => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function AdminDashboardView({
  currentUser,
  token,
  language,
  onAuthenticated,
  onCatalogChanged,
  onNotify,
}: AdminDashboardViewProps) {
  const t = I18N[language];
  const [adminStatus, setAdminStatus] = useState<{ adminClaimed: boolean; envPasscodeConfigured: boolean } | null>(null);
  const [claimEmail, setClaimEmail] = useState('staff.moderator@vinschool.edu.vn');
  const [claimName, setClaimName] = useState('');
  const [claimPassword, setClaimPassword] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [tab, setTab] = useState<'overview' | 'students' | 'reports' | 'appeals' | 'listings' | 'history'>('overview');
  const [overview, setOverview] = useState<{
    metrics: Record<string, number>;
    recentTransactions: Array<Record<string, unknown>>;
  } | null>(null);
  const [students, setStudents] = useState<AdminStudentRow[]>([]);
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [appeals, setAppeals] = useState<Appeal[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [history, setHistory] = useState<ModerationAction[]>([]);

  const [penaltyTarget, setPenaltyTarget] = useState<AdminStudentRow | null>(null);
  const [penaltyAction, setPenaltyAction] = useState('warning');
  const [penaltyReason, setPenaltyReason] = useState('');
  const [penaltyDays, setPenaltyDays] = useState('3');

  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');

  const isAdmin = currentUser?.role === 'admin';

  useEffect(() => {
    apiRequest<{ adminClaimed: boolean; envPasscodeConfigured: boolean }>('/api/auth/admin-status')
      .then(setAdminStatus)
      .catch(() => {});
  }, [currentUser?.id]);

  const loadAdminData = async () => {
    if (!token || !isAdmin) return;
    try {
      const [ov, st, rp, ap, pr, cat, hist] = await Promise.all([
        apiRequest<{ metrics: Record<string, number>; recentTransactions: Array<Record<string, unknown>> }>(
          '/api/admin/overview',
          { token }
        ),
        apiRequest<{ students: AdminStudentRow[] }>('/api/admin/students', { token }),
        apiRequest<{ reports: AdminReport[] }>('/api/admin/reports', { token }),
        apiRequest<{ appeals: Appeal[] }>('/api/admin/appeals', { token }),
        apiRequest<{ products: Product[] }>('/api/admin/products', { token }),
        apiRequest<{ categories: Category[] }>('/api/categories?all=1', { token }),
        apiRequest<{ history: ModerationAction[] }>('/api/admin/moderation-history', { token }),
      ]);
      setOverview(ov);
      setStudents(st.students);
      setReports(rp.reports);
      setAppeals(ap.appeals);
      setProducts(pr.products);
      setCategories(cat.categories);
      setHistory(hist.history);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadAdminData();
  }, [token, isAdmin]);

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: User; preferences: UserPreferences }>('/api/auth/admin-claim', {
        method: 'POST',
        body: { email: claimEmail, fullName: claimName, password: claimPassword },
      });
      onAuthenticated(res.token, res.user, res.preferences);
      onNotify(
        language === 'vi' ? 'Đã kích hoạt tài khoản quản trị viên.' : 'Staff Administrator account claimed and activated.',
        'success'
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Admin setup failed.', 'error');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: User; preferences: UserPreferences }>('/api/auth/admin-login', {
        method: 'POST',
        body: { email: loginEmail, password: loginPassword },
      });
      onAuthenticated(res.token, res.user, res.preferences);
      onNotify(
        language === 'vi' ? 'Đã đăng nhập cổng Quản trị VinSchool.' : 'Signed in to VinSchool Staff Admin Console.',
        'success'
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Admin sign-in failed.', 'error');
    } finally {
      setAuthLoading(false);
    }
  };

  const toggleStudentVerify = async (student: AdminStudentRow) => {
    if (!token) return;
    try {
      await apiRequest(`/api/admin/students/${student.id}/verify`, {
        method: 'PATCH',
        token,
        body: { verified: !student.is_verified },
      });
      onNotify(`${student.full_name} — OK.`, 'success');
      await loadAdminData();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not update verification.', 'error');
    }
  };

  const submitPenalty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !penaltyTarget) return;
    try {
      await apiRequest(`/api/admin/students/${penaltyTarget.id}/penalty`, {
        method: 'POST',
        token,
        body: {
          actionType: penaltyAction,
          reason: penaltyReason,
          durationDays: ['listing_restriction', 'temp_suspension', 'long_suspension'].includes(penaltyAction)
            ? Number(penaltyDays)
            : null,
        },
      });
      onNotify(`${penaltyTarget.full_name} — OK.`, 'success');
      setPenaltyTarget(null);
      setPenaltyReason('');
      await loadAdminData();
      onCatalogChanged();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to apply penalty.', 'error');
    }
  };

  const handleResolveReport = async (reportId: number, status: 'resolved' | 'dismissed', removeTargetListing = false) => {
    if (!token) return;
    try {
      await apiRequest(`/api/admin/reports/${reportId}`, {
        method: 'PATCH',
        token,
        body: {
          status,
          removeTargetListing,
          adminNotes: removeTargetListing ? 'Listing removed by staff moderator.' : `Marked ${status} by staff.`,
        },
      });
      onNotify(`#${reportId} — OK.`, 'success');
      await loadAdminData();
      onCatalogChanged();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not update report.', 'error');
    }
  };

  const handleAppealDecision = async (appealId: number, decision: 'approved' | 'rejected') => {
    if (!token) return;
    try {
      await apiRequest(`/api/admin/appeals/${appealId}`, {
        method: 'PATCH',
        token,
        body: {
          decision,
          adminResponse:
            decision === 'approved'
              ? 'Appeal approved by VinSchool staff. Account standing reinstated.'
              : 'Appeal reviewed; original moderation period remains active.',
        },
      });
      onNotify(`#${appealId} — ${decision}.`, 'success');
      await loadAdminData();
      onCatalogChanged();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not process appeal.', 'error');
    }
  };

  const handleToggleProductAdmin = async (p: Product, patch: { is_featured?: boolean; status?: string }) => {
    if (!token) return;
    try {
      await apiRequest(`/api/admin/products/${p.id}`, {
        method: 'PATCH',
        token,
        body: patch,
      });
      onNotify('OK.', 'success');
      await loadAdminData();
      onCatalogChanged();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not update listing.', 'error');
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    try {
      await apiRequest('/api/admin/categories', {
        method: 'POST',
        token,
        body: { name: newCatName, description: newCatDesc },
      });
      onNotify('OK.', 'success');
      setNewCatName('');
      setNewCatDesc('');
      await loadAdminData();
      onCatalogChanged();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not add category.', 'error');
    }
  };

  const handleToggleCategory = async (cat: Category) => {
    if (!token) return;
    try {
      await apiRequest(`/api/admin/categories/${cat.id}`, {
        method: 'PATCH',
        token,
        body: { is_active: cat.is_active === 0 },
      });
      await loadAdminData();
      onCatalogChanged();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not update category.', 'error');
    }
  };

  if (!isAdmin) {
    const showFirstRunClaim = adminStatus && !adminStatus.adminClaimed && !adminStatus.envPasscodeConfigured;
    return (
      <div className="max-w-lg mx-auto my-10 p-6 sm:p-8 rounded-2xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#0B1933] dark:text-white">
              {showFirstRunClaim ? t.adminClaimTitle : t.adminTitle}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {showFirstRunClaim ? t.adminClaimSub : t.adminRestrictedSub}
            </p>
          </div>
        </div>

        {showFirstRunClaim ? (
          <form onSubmit={handleClaimAdmin} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {t.fullNameLabel}
              </label>
              <input
                type="text"
                required
                value={claimName}
                onChange={(e) => setClaimName(e.target.value)}
                placeholder="Nguyễn Thu Hà"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {t.vinEmailLabel}
              </label>
              <input
                type="email"
                required
                value={claimEmail}
                onChange={(e) => setClaimEmail(e.target.value)}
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
                value={claimPassword}
                onChange={(e) => setClaimPassword(e.target.value)}
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={authLoading}
              className="w-full min-h-[44px] px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#060E1C] text-sm font-semibold cursor-pointer"
            >
              {authLoading ? t.savingText : t.adminClaimTitle}
            </button>
          </form>
        ) : (
          <form onSubmit={handleAdminLogin} className="space-y-4">
            {!adminStatus?.envPasscodeConfigured && (
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  {t.vinEmailLabel}
                </label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="staff@vinschool.edu.vn"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-sm"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {t.passwordLabel}
              </label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={authLoading}
              className="w-full min-h-[44px] px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer"
            >
              {authLoading ? t.signingInText : t.tabSignIn}
            </button>
          </form>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 dark:border-[#1E3557] pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0B1933] dark:text-white">
            {t.adminTitle}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{t.adminSub}</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['overview', language === 'vi' ? 'Tổng Quan' : 'Overview'],
              ['students', `${language === 'vi' ? 'Học Sinh' : 'Students'} (${students.length})`],
              ['reports', `${language === 'vi' ? 'Báo Cáo' : 'Reports'} (${reports.filter((r) => r.status === 'open').length})`],
              ['appeals', `${language === 'vi' ? 'Khiếu Nại' : 'Appeals'} (${appeals.filter((a) => a.status === 'pending').length})`],
              ['listings', language === 'vi' ? 'Tin Đăng & Danh Mục' : 'Listings & Categories'],
              ['history', language === 'vi' ? 'Nhật Ký' : 'Moderation Log'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                tab === id
                  ? 'bg-blue-600 text-white'
                  : 'bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] text-slate-700 dark:text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'overview' && overview && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <AdminStat
              label={language === 'vi' ? 'Học Sinh Đã Xác Thực' : 'Verified Students'}
              value={`${overview.metrics.verifiedStudents} / ${overview.metrics.totalStudents}`}
            />
            <AdminStat label={t.statActiveListings} value={String(overview.metrics.activeListings)} />
            <AdminStat
              label={language === 'vi' ? 'Tổng Giá Trị Giao Dịch' : 'Marketplace Volume'}
              value={formatVND(overview.metrics.totalVolume)}
            />
            <AdminStat
              label={language === 'vi' ? 'Báo Cáo / Khiếu Nại' : 'Open Reports / Appeals'}
              value={`${overview.metrics.openReports} / ${overview.metrics.pendingAppeals}`}
            />
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-[#1E3557]">
              <h2 className="text-base font-bold text-[#0B1933] dark:text-white">{t.tabTransactions}</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-[#1E3557] text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-4">{t.colOrderNum}</th>
                    <th className="py-3 px-4">{t.productNameLabel}</th>
                    <th className="py-3 px-4">{t.buyerLabel}</th>
                    <th className="py-3 px-4">{t.sellerLabel}</th>
                    <th className="py-3 px-4">{t.securityStatusLabel}</th>
                    <th className="py-3 px-4 text-right">{t.colAmount}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#1E3557]">
                  {overview.recentTransactions.map((tx) => (
                    <tr key={String(tx.id)}>
                      <td className="py-3 px-4 font-mono">{String(tx.order_number)}</td>
                      <td className="py-3 px-4 font-medium">{String(tx.product_title)}</td>
                      <td className="py-3 px-4">{String(tx.buyer_name)}</td>
                      <td className="py-3 px-4">{String(tx.seller_name)}</td>
                      <td className="py-3 px-4">{translateStatus(String(tx.status), language)}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold">
                        {formatVND(Number(tx.total_price))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'students' && (
        <div className="space-y-6">
          {penaltyTarget && (
            <form
              onSubmit={submitPenalty}
              className="p-5 rounded-2xl bg-slate-50 dark:bg-[#071021] border border-amber-400/50 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#0B1933] dark:text-white">{penaltyTarget.full_name}</h3>
                <button
                  type="button"
                  onClick={() => setPenaltyTarget(null)}
                  className="text-xs text-slate-500 dark:text-slate-400 cursor-pointer"
                >
                  {t.cancelBtn}
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Action</label>
                  <select
                    value={penaltyAction}
                    onChange={(e) => setPenaltyAction(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] text-xs"
                  >
                    <option value="warning">Warning</option>
                    <option value="listing_restriction">Temporary Listing Restriction</option>
                    <option value="temp_suspension">Temporary Account Suspension</option>
                    <option value="long_suspension">Long-Term Suspension</option>
                    <option value="permanent_ban">Permanent Account Ban</option>
                    <option value="reinstated">Reinstate / Clear Penalties</option>
                  </select>
                </div>
                {['listing_restriction', 'temp_suspension', 'long_suspension'].includes(penaltyAction) && (
                  <div>
                    <label className="block text-xs font-medium mb-1">Days</label>
                    <input
                      type="number"
                      min={1}
                      max={365}
                      value={penaltyDays}
                      onChange={(e) => setPenaltyDays(e.target.value)}
                      className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] text-xs font-mono"
                    />
                  </div>
                )}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium mb-1">{t.reportReasonLabel}</label>
                  <input
                    type="text"
                    required
                    value={penaltyReason}
                    onChange={(e) => setPenaltyReason(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] text-xs"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold cursor-pointer"
              >
                {t.saveChangesBtn}
              </button>
            </form>
          )}

          <div className="overflow-x-auto rounded-2xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557]">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#1E3557] text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4">{t.studentNameLabel}</th>
                  <th className="py-3 px-4">{t.campusLabel}</th>
                  <th className="py-3 px-4">{t.securityStatusLabel}</th>
                  <th className="py-3 px-4">{t.currentStandingLabel}</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E3557]">
                {students.map((st) => (
                  <tr key={st.id}>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#0B1933] dark:text-white">{st.full_name}</p>
                      <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">{st.email}</p>
                    </td>
                    <td className="py-3 px-4">
                      {st.campus} · {st.grade}
                    </td>
                    <td className="py-3 px-4">
                      <span className={st.is_verified ? 'text-emerald-500 font-medium' : 'text-amber-500 font-medium'}>
                        {st.is_verified ? t.verifiedAccountTag : t.pendingVerificationTag}
                      </span>
                    </td>
                    <td className="py-3 px-4 capitalize">
                      <span className={st.penalty_level === 'none' ? 'text-slate-600 dark:text-slate-300' : 'text-rose-500 font-semibold'}>
                        {st.penalty_level === 'none' ? t.goodStandingText : st.penalty_level.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleStudentVerify(st)}
                        className="min-h-[32px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-[#1E3557] hover:bg-slate-100 dark:hover:bg-[#173059] inline-flex items-center gap-1 cursor-pointer"
                      >
                        {st.is_verified ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                        <span>{st.is_verified ? 'Revoke' : t.verifyNowBtn}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPenaltyTarget(st)}
                        className="min-h-[32px] px-2.5 py-1 rounded-lg bg-blue-600 text-white hover:bg-blue-500 cursor-pointer"
                      >
                        Moderate
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'reports' && (
        <div className="space-y-4">
          {reports.length === 0 ? (
            <div className="p-8 rounded-2xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] text-center text-sm text-slate-500 dark:text-slate-400">
              No safety reports submitted.
            </div>
          ) : (
            reports.map((rep) => (
              <div
                key={rep.id}
                className="p-5 rounded-2xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="font-semibold text-[#0B1933] dark:text-white">
                    #{rep.id} · {rep.target_label ?? `#${rep.target_id}`}
                  </div>
                  <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                    <span className="capitalize font-semibold text-amber-500">{rep.severity}</span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{rep.status}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatDateLocale(rep.created_at, language)}</span>
                  </div>
                </div>
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200">{rep.reason}</p>
                {rep.details && <p className="text-xs text-slate-600 dark:text-slate-400">{rep.details}</p>}
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {rep.reporter_name} ({rep.reporter_email})
                </p>

                {rep.status === 'open' && (
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 dark:border-[#1E3557]">
                    {rep.target_type === 'product' && (
                      <button
                        type="button"
                        onClick={() => handleResolveReport(rep.id, 'resolved', true)}
                        className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                      >
                        Remove Listing & Resolve
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleResolveReport(rep.id, 'resolved', false)}
                      className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold cursor-pointer"
                    >
                      Mark Resolved
                    </button>
                    <button
                      type="button"
                      onClick={() => handleResolveReport(rep.id, 'dismissed', false)}
                      className="min-h-[36px] px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-[#1E3557] text-xs font-medium cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'appeals' && (
        <div className="space-y-4">
          {appeals.length === 0 ? (
            <div className="p-8 rounded-2xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] text-center text-sm text-slate-500 dark:text-slate-400">
              No student appeals pending review.
            </div>
          ) : (
            appeals.map((ap) => (
              <div
                key={ap.id}
                className="p-5 rounded-2xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] space-y-3"
              >
                <div className="flex justify-between items-center text-xs">
                  <span className="font-semibold text-[#0B1933] dark:text-white">
                    {ap.student_name} ({ap.student_email})
                  </span>
                  <span className="capitalize font-semibold">{translateStatus(ap.status, language)}</span>
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-300">{ap.message}</p>
                {ap.status === 'pending' && (
                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => handleAppealDecision(ap.id, 'approved')}
                      className="min-h-[36px] px-4 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAppealDecision(ap.id, 'rejected')}
                      className="min-h-[36px] px-4 py-1.5 rounded-xl border border-slate-200 dark:border-[#1E3557] text-xs font-medium cursor-pointer"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'listings' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-3">
            <h2 className="text-base font-bold text-[#0B1933] dark:text-white">{t.yourListingsTitle}</h2>
            <div className="space-y-2.5">
              {products.map((p) => (
                <div
                  key={p.id}
                  className="p-4 rounded-xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] flex items-center justify-between gap-4 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-[#0B1933] dark:text-white truncate">{p.title}</p>
                    <p className="text-slate-500 dark:text-slate-400">
                      {p.seller_name} · {formatVND(p.price)} · {translateStatus(p.status, language)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleProductAdmin(p, { is_featured: p.is_featured === 0 })}
                      className={`min-h-[32px] px-2.5 py-1 rounded-lg border inline-flex items-center gap-1 cursor-pointer ${
                        p.is_featured ? 'border-amber-400 text-amber-500' : 'border-slate-200 dark:border-[#1E3557]'
                      }`}
                    >
                      <Star className="w-3.5 h-3.5" />
                      <span>{p.is_featured ? 'Featured' : 'Feature'}</span>
                    </button>
                    {p.status !== 'removed' ? (
                      <button
                        type="button"
                        onClick={() => handleToggleProductAdmin(p, { status: 'removed' })}
                        className="min-h-[32px] px-2.5 py-1 rounded-lg bg-rose-600 text-white inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{t.deleteBtn}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleToggleProductAdmin(p, { status: 'active' })}
                        className="min-h-[32px] px-2.5 py-1 rounded-lg bg-emerald-600 text-white cursor-pointer"
                      >
                        Restore
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <h2 className="text-base font-bold text-[#0B1933] dark:text-white">{t.categoryLabel}</h2>
            <form
              onSubmit={handleAddCategory}
              className="p-4 rounded-2xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] space-y-3"
            >
              <input
                type="text"
                required
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder={t.categoryLabel}
                className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-xs"
              />
              <input
                type="text"
                value={newCatDesc}
                onChange={(e) => setNewCatDesc(e.target.value)}
                placeholder={t.descriptionLabel}
                className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-xs"
              />
              <button
                type="submit"
                className="min-h-[38px] px-4 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+</span>
              </button>
            </form>

            <div className="space-y-2">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="p-3 rounded-xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#0B1933] dark:text-white">
                      {translateCategory(cat.name, cat.slug, language)}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{cat.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleCategory(cat)}
                    className={`min-h-[30px] px-2.5 py-1 rounded-lg font-medium shrink-0 cursor-pointer ${
                      cat.is_active ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300' : 'bg-slate-100 dark:bg-[#173059] text-slate-500'
                    }`}
                  >
                    {cat.is_active ? translateStatus('active', language) : translateStatus('paused', language)}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'history' && (
        <div className="overflow-x-auto rounded-2xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557]">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#1E3557] text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">{t.colDate}</th>
                <th className="py-3 px-4">{t.studentNameLabel}</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">{t.reportReasonLabel}</th>
                <th className="py-3 px-4">Moderator</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#1E3557]">
              {history.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500 dark:text-slate-400">
                    No moderation actions recorded yet.
                  </td>
                </tr>
              ) : (
                history.map((h) => (
                  <tr key={h.id}>
                    <td className="py-3 px-4 whitespace-nowrap text-slate-500 dark:text-slate-400">
                      {formatDateLocale(h.created_at, language)}
                    </td>
                    <td className="py-3 px-4 font-medium">{h.user_name}</td>
                    <td className="py-3 px-4 capitalize font-semibold text-amber-500">{h.action_type.replace('_', ' ')}</td>
                    <td className="py-3 px-4">{h.reason}</td>
                    <td className="py-3 px-4 text-slate-500 dark:text-slate-400">{h.admin_name ?? 'Automated Safety Filter'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function AdminStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-4 rounded-2xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] space-y-1">
      <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
      <p className="text-xl font-bold font-mono tabular-nums text-[#0B1933] dark:text-white">{value}</p>
    </div>
  );
}
