import { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, Banknote, Check, Info, MapPin, Search, ShieldAlert, Star, X } from 'lucide-react';
import { apiRequest } from '../api';
import {
  formatDateLocale,
  I18N,
  translateCondition,
  translateDeliveryMethod,
  translateMeetupSpot,
  translateStatus,
} from '../i18n';
import { DashboardSummary, formatVND, LanguageCode, Order, TradeProposal, User } from '../types';
import { ProductImage } from './BrandMark';

interface DashboardOrdersViewProps {
  initialTab?: 'overview' | 'orders' | 'trades' | 'transactions';
  currentUser: User | null;
  token: string | null;
  language: LanguageCode;
  onRequireAuth: () => void;
  onCatalogChanged: () => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function DashboardOrdersView({
  initialTab = 'overview',
  currentUser,
  token,
  language,
  onRequireAuth,
  onCatalogChanged,
  onNotify,
}: DashboardOrdersViewProps) {
  const t = I18N[language];
  const [tab, setTab] = useState<'overview' | 'orders' | 'trades' | 'transactions'>(initialTab);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [trades, setTrades] = useState<TradeProposal[]>([]);
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | 'pending' | 'confirmed' | 'completed' | 'cancelled'>('all');
  const [orderRoleFilter, setOrderRoleFilter] = useState<'all' | 'buying' | 'selling'>('all');
  const [tradeStatusFilter, setTradeStatusFilter] = useState<'all' | 'pending' | 'accepted' | 'completed' | 'declined' | 'cancelled'>('all');
  const [tradeRoleFilter, setTradeRoleFilter] = useState<'all' | 'incoming' | 'outgoing'>('all');
  const [txFilter, setTxFilter] = useState<'all' | 'sale' | 'purchase'>('all');
  const [txSearch, setTxSearch] = useState('');
  const [loading, setLoading] = useState(false);

  // Order rating state
  const [reviewOrderId, setReviewOrderId] = useState<number | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewPunctuality, setReviewPunctuality] = useState(5);
  const [reviewAccuracy, setReviewAccuracy] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  // Trade rating state
  const [reviewTradeId, setReviewTradeId] = useState<number | null>(null);
  const [tradeReviewRating, setTradeReviewRating] = useState(5);
  const [tradeReviewPunctuality, setTradeReviewPunctuality] = useState(5);
  const [tradeReviewAccuracy, setTradeReviewAccuracy] = useState(5);
  const [tradeReviewComment, setTradeReviewComment] = useState('');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const loadData = async () => {
    if (!token || !currentUser) return;
    setLoading(true);
    try {
      const [dashRes, ordRes, tradeRes] = await Promise.all([
        apiRequest<DashboardSummary>('/api/dashboard/summary', { token }),
        apiRequest<{ orders: Order[] }>('/api/orders', { token }),
        apiRequest<{ trades: TradeProposal[] }>('/api/trades', { token }),
      ]);
      setSummary(dashRes);
      setOrders(ordRes.orders);
      setTrades(tradeRes.trades);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [token, currentUser?.id]);

  const handleOrderStatusChange = async (orderId: number, status: 'confirmed' | 'completed' | 'cancelled') => {
    if (!token) return;
    try {
      await apiRequest(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        token,
        body: { status },
      });
      onNotify(
        language === 'vi'
          ? `Đã cập nhật trạng thái đơn: ${translateStatus(status, language)}.`
          : `Order updated to ${translateStatus(status, language)}.`,
        'success'
      );
      await loadData();
      onCatalogChanged();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not update order.', 'error');
    }
  };

  const handleTradeStatusChange = async (tradeId: number, status: 'accepted' | 'declined' | 'completed' | 'cancelled') => {
    if (!token) return;
    try {
      await apiRequest(`/api/trades/${tradeId}/status`, {
        method: 'PATCH',
        token,
        body: { status },
      });
      onNotify(
        language === 'vi'
          ? `Đã cập nhật trao đổi: ${translateStatus(status, language)}.`
          : `Trade updated to ${translateStatus(status, language)}.`,
        'success'
      );
      await loadData();
      onCatalogChanged();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not update trade.', 'error');
    }
  };

  const handleSubmitOrderReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !reviewOrderId) return;
    try {
      await apiRequest(`/api/orders/${reviewOrderId}/review`, {
        method: 'POST',
        token,
        body: {
          rating: reviewRating,
          punctualityRating: reviewPunctuality,
          accuracyRating: reviewAccuracy,
          comment: reviewComment,
        },
      });
      onNotify(
        language === 'vi' ? 'Đã gửi đánh giá uy tín giao đồ!' : 'Product handoff rating submitted!',
        'success'
      );
      setReviewOrderId(null);
      setReviewComment('');
      await loadData();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Review failed.', 'error');
    }
  };

  const handleSubmitTradeReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !reviewTradeId) return;
    try {
      await apiRequest(`/api/trades/${reviewTradeId}/review`, {
        method: 'POST',
        token,
        body: {
          rating: tradeReviewRating,
          punctualityRating: tradeReviewPunctuality,
          accuracyRating: tradeReviewAccuracy,
          comment: tradeReviewComment,
        },
      });
      onNotify(
        language === 'vi' ? 'Đã gửi đánh giá đối tác trao đổi!' : 'Trade partner handoff rating submitted!',
        'success'
      );
      setReviewTradeId(null);
      setTradeReviewComment('');
      await loadData();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Rating failed.', 'error');
    }
  };

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (orderStatusFilter !== 'all' && o.status !== orderStatusFilter) return false;
      if (orderRoleFilter === 'buying' && o.buyer_id !== currentUser?.id) return false;
      if (orderRoleFilter === 'selling' && o.seller_id !== currentUser?.id) return false;
      return true;
    });
  }, [orders, orderStatusFilter, orderRoleFilter, currentUser?.id]);

  const filteredTrades = useMemo(() => {
    return trades.filter((tr) => {
      if (tradeStatusFilter !== 'all' && tr.status !== tradeStatusFilter) return false;
      if (tradeRoleFilter === 'incoming' && tr.recipient_id !== currentUser?.id) return false;
      if (tradeRoleFilter === 'outgoing' && tr.proposer_id !== currentUser?.id) return false;
      return true;
    });
  }, [trades, tradeStatusFilter, tradeRoleFilter, currentUser?.id]);

  const filteredTransactions = useMemo(() => {
    if (!summary) return [];
    const q = txSearch.trim().toLowerCase();
    return summary.transactions.filter((tx) => {
      if (txFilter !== 'all' && tx.type !== txFilter) return false;
      if (q && !tx.description.toLowerCase().includes(q) && !tx.order_number.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [summary, txFilter, txSearch]);

  if (!currentUser) {
    return (
      <div className="max-w-xl mx-auto my-12 p-8 rounded-2xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#0B1933] dark:text-white">{t.dashSignInTitle}</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">{t.dashSignInSub}</p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="min-h-[44px] px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#060E1C] text-sm font-semibold cursor-pointer"
        >
          {t.dashSignInBtn}
        </button>
      </div>
    );
  }

  const stats = summary?.stats;
  const chartMax = Math.max(
    100000,
    ...(summary?.chartSeries.map((c) => Math.max(c.revenue, c.spending)) ?? [100000])
  );

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 dark:border-[#1E3557] pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0B1933] dark:text-white">
            {t.dashHeaderTitle}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{t.dashHeaderSub}</p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] overflow-x-auto no-scrollbar self-start max-w-full">
          <button
            type="button"
            onClick={() => setTab('overview')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'overview'
                ? 'bg-white dark:bg-[#173059] text-[#0B1933] dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {t.tabOverview}
          </button>
          <button
            type="button"
            onClick={() => setTab('orders')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'orders'
                ? 'bg-white dark:bg-[#173059] text-[#0B1933] dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {t.tabOrders} ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('trades')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'trades'
                ? 'bg-white dark:bg-[#173059] text-[#0B1933] dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {t.tabTrades} ({trades.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('transactions')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'transactions'
                ? 'bg-white dark:bg-[#173059] text-[#0B1933] dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {t.tabTransactions}
          </button>
        </div>
      </div>

      {/* Anti-Scam & Cash Meetup Reminder */}
      <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/40 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
        <div className="text-xs text-amber-950 dark:text-amber-100/90 space-y-0.5">
          <p className="font-bold">{t.scamDisclaimerTitle}</p>
          <p className="leading-relaxed opacity-90">{t.scamDisclaimerBody}</p>
        </div>
      </div>

      {loading && !summary ? (
        <div className="p-8 rounded-2xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] text-sm text-slate-500 dark:text-slate-400">
          {t.loadingRecords}
        </div>
      ) : null}

      {tab === 'overview' && stats && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard
              label={t.statRevenue}
              value={formatVND(stats.totalRevenue)}
              subtext={`${stats.totalSales} ${t.statRevenueSub}`}
            />
            <MetricCard
              label={t.statSpending}
              value={formatVND(stats.totalSpending)}
              subtext={`${stats.totalPurchases} ${t.statSpendingSub}`}
            />
            <MetricCard
              label={t.statProfit}
              value={formatVND(stats.estimatedProfit)}
              subtext={t.statProfitSub}
              tone="positive"
            />
            <MetricCard
              label={t.statLoss}
              value={formatVND(stats.estimatedLoss)}
              subtext={t.statLossSub}
              tone={stats.estimatedLoss > 0 ? 'negative' : 'neutral'}
            />
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard label={t.statSales} value={String(stats.totalSales)} subtext={t.statSalesSub} />
            <MetricCard label={t.statPurchases} value={String(stats.totalPurchases)} subtext={t.statPurchasesSub} />
            <MetricCard label={t.statCompleted} value={String(stats.completedOrders)} subtext={t.statCompletedSub} />
            <MetricCard label={t.statActiveListings} value={String(stats.activeListings)} subtext={t.statActiveListingsSub} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-8 p-6 rounded-2xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-[#0B1933] dark:text-white">{t.chartTitle}</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{t.chartSub}</p>
                </div>
                <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-amber-500 inline-block" />
                    {t.chartRevLegend}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-blue-500 inline-block" />
                    {t.chartSpendLegend}
                  </span>
                </div>
              </div>

              <div className="h-56 flex items-end justify-between gap-2 pt-4 border-t border-slate-100 dark:border-[#1E3557]">
                {summary?.chartSeries.map((day) => {
                  const revHeight = Math.max(4, Math.round((day.revenue / chartMax) * 160));
                  const spendHeight = Math.max(4, Math.round((day.spending / chartMax) * 160));
                  return (
                    <div key={day.label} className="flex-1 flex flex-col items-center gap-2">
                      <div className="w-full flex items-end justify-center gap-1.5 h-44">
                        <div
                          title={`${t.chartRevLegend}: ${formatVND(day.revenue)}`}
                          style={{ height: `${day.revenue > 0 ? revHeight : 4}px` }}
                          className={`w-4 sm:w-5 rounded-t transition-all ${
                            day.revenue > 0 ? 'bg-amber-500' : 'bg-slate-200 dark:bg-[#173059]'
                          }`}
                        />
                        <div
                          title={`${t.chartSpendLegend}: ${formatVND(day.spending)}`}
                          style={{ height: `${day.spending > 0 ? spendHeight : 4}px` }}
                          className={`w-4 sm:w-5 rounded-t transition-all ${
                            day.spending > 0 ? 'bg-blue-500' : 'bg-slate-200 dark:bg-[#173059]'
                          }`}
                        />
                      </div>
                      <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {day.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-4 p-6 rounded-2xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-amber-500 dark:text-amber-400">
                  <Info className="w-4 h-4" />
                  <h2 className="text-sm font-bold text-[#0B1933] dark:text-white">{t.profitExplainerTitle}</h2>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{t.profitExplainerDesc}</p>
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] font-mono text-xs text-[#0B1933] dark:text-slate-200">
                  {t.profitFormula}
                </div>
                <ul className="text-xs text-slate-600 dark:text-slate-300 space-y-1.5 list-disc pl-4">
                  <li>{t.profitBullet1}</li>
                  <li>{t.profitBullet2}</li>
                  <li>{t.profitBullet3}</li>
                </ul>
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-[#1E3557] flex items-baseline justify-between">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.netBalanceLabel}</span>
                <span
                  className={`text-lg font-bold font-mono tabular-nums ${
                    stats.netBalance >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {stats.netBalance >= 0 ? '+' : ''}
                  {formatVND(stats.netBalance)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'orders' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', 'pending', 'confirmed', 'completed', 'cancelled'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setOrderStatusFilter(s)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    orderStatusFilter === s
                      ? 'bg-blue-600 text-white'
                      : 'bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {s === 'all' ? t.allFilter : translateStatus(s, language)}
                </button>
              ))}
            </div>

            <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] self-start">
              {(['all', 'buying', 'selling'] as const).map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setOrderRoleFilter(role)}
                  className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                    orderRoleFilter === role
                      ? 'bg-white dark:bg-[#173059] text-[#0B1933] dark:text-white shadow-sm'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {role === 'all' ? t.allFilter : role === 'buying' ? t.buyingFilter : t.sellingFilter}
                </button>
              ))}
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="p-10 rounded-2xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] text-center space-y-2">
              <p className="text-sm font-semibold text-[#0B1933] dark:text-white">{t.noOrdersTitle}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t.noOrdersSub}</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredOrders.map((order) => {
                const isSeller = order.seller_id === currentUser.id;
                const isBuyer = order.buyer_id === currentUser.id;
                return (
                  <div
                    key={order.id}
                    className="p-5 rounded-2xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-[#1E3557]">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono font-semibold text-[#0B1933] dark:text-white">
                          {order.order_number}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{formatDateLocale(order.created_at, language)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{isSeller ? t.sellingFilter : t.buyingFilter}</span>
                      </div>
                      <OrderStatusLabel status={order.status} language={language} />
                    </div>

                    <div className="flex flex-col sm:flex-row gap-4 justify-between">
                      <div className="flex gap-4">
                        <div className="w-20 h-16 rounded-xl overflow-hidden bg-slate-100 dark:bg-[#071021] shrink-0">
                          <ProductImage src={order.product_images[0]} alt={order.product_title} />
                        </div>
                        <div className="space-y-1">
                          <h3 className="text-sm font-semibold text-[#0B1933] dark:text-white">
                            {order.product_title}
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {t.qtyShort}: <span className="font-mono tabular-nums">{order.quantity}</span> ·{' '}
                            {translateDeliveryMethod(order.delivery_method, language)}
                          </p>
                          <p className="text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5 font-medium">
                            <MapPin className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {translateMeetupSpot(order.meetup_location || 'School Main Gate', language)} · {t.physicalCashNote}
                            </span>
                          </p>
                          <p className="text-xs text-slate-600 dark:text-slate-300">
                            {t.buyerLabel}: <strong className="text-[#0B1933] dark:text-white">{order.buyer_name}</strong> ({order.buyer_campus})
                            {' · '}
                            {t.sellerLabel}: <strong className="text-[#0B1933] dark:text-white">{order.seller_name}</strong> ({order.seller_campus})
                          </p>
                          {order.pickup_note && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 italic">"{order.pickup_note}"</p>
                          )}
                        </div>
                      </div>

                      <div className="sm:text-right shrink-0">
                        <span className="text-xs text-slate-500 dark:text-slate-400 block">{t.cashAtMeetupLabel}</span>
                        <span className="text-lg font-bold font-mono tabular-nums text-[#0B1933] dark:text-white">
                          {formatVND(order.total_price)}
                        </span>
                        <span className="text-[11px] font-mono tabular-nums text-emerald-600 dark:text-emerald-400 block">
                          {t.colFee}: 0 ₫
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-[#1E3557]">
                      {isSeller && order.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => handleOrderStatusChange(order.id, 'confirmed')}
                          className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{t.confirmOrderBtn}</span>
                        </button>
                      )}
                      {(order.status === 'confirmed' || (isSeller && order.status === 'pending')) && (
                        <button
                          type="button"
                          onClick={() => handleOrderStatusChange(order.id, 'completed')}
                          className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{t.markCompletedBtn}</span>
                        </button>
                      )}
                      {(order.status === 'pending' || (isSeller && order.status === 'confirmed')) && (
                        <button
                          type="button"
                          onClick={() => handleOrderStatusChange(order.id, 'cancelled')}
                          className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-[#1E3557] text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#173059] flex items-center gap-1.5 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>{t.cancelOrderBtn}</span>
                        </button>
                      )}
                      {isBuyer && order.status === 'completed' && !order.review_rating && (
                        <button
                          type="button"
                          onClick={() => {
                            setReviewOrderId(order.id);
                            setReviewRating(5);
                            setReviewPunctuality(5);
                            setReviewAccuracy(5);
                            setReviewComment('');
                          }}
                          className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#060E1C] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Star className="w-3.5 h-3.5" />
                          <span>{t.rateSellerBtn}</span>
                        </button>
                      )}
                      {order.review_rating && (
                        <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                          <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                          {t.ratedBadge} {order.review_rating}/5
                        </span>
                      )}
                    </div>

                    {reviewOrderId === order.id && (
                      <HandoffRatingForm
                        title={`${t.rateHandoffTitle} (${order.seller_name})`}
                        overall={reviewRating}
                        punctuality={reviewPunctuality}
                        accuracy={reviewAccuracy}
                        comment={reviewComment}
                        onOverallChange={setReviewRating}
                        onPunctualityChange={setReviewPunctuality}
                        onAccuracyChange={setReviewAccuracy}
                        onCommentChange={setReviewComment}
                        onSubmit={handleSubmitOrderReview}
                        onCancel={() => setReviewOrderId(null)}
                        language={language}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'trades' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', 'pending', 'accepted', 'completed', 'declined', 'cancelled'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setTradeStatusFilter(s)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    tradeStatusFilter === s
                      ? 'bg-blue-600 text-white'
                      : 'bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {s === 'all' ? t.allFilter : translateStatus(s, language)}
                </button>
              ))}
            </div>

            <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] self-start">
              {(['all', 'incoming', 'outgoing'] as const).map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setTradeRoleFilter(role)}
                  className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                    tradeRoleFilter === role
                      ? 'bg-white dark:bg-[#173059] text-[#0B1933] dark:text-white shadow-sm'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {role === 'all'
                    ? t.allFilter
                    : role === 'incoming'
                    ? t.incomingTradesFilter
                    : t.outgoingTradesFilter}
                </button>
              ))}
            </div>
          </div>

          {filteredTrades.length === 0 ? (
            <div className="p-10 rounded-2xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] text-center space-y-2">
              <ArrowLeftRight className="w-8 h-8 text-amber-500 mx-auto" />
              <p className="text-sm font-semibold text-[#0B1933] dark:text-white">{t.noTradesTitle}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t.noTradesSub}</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredTrades.map((trade) => {
                const isRecipient = trade.recipient_id === currentUser.id;
                const partnerName = isRecipient ? trade.proposer_name : trade.recipient_name;
                const partnerRating = isRecipient ? trade.proposer_rating : trade.recipient_rating;

                return (
                  <div
                    key={trade.id}
                    className="p-5 rounded-2xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-[#1E3557]">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono font-semibold text-[#0B1933] dark:text-white">
                          {trade.trade_number}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{formatDateLocale(trade.created_at, language)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-amber-600 dark:text-amber-400">
                          {isRecipient ? t.incomingTradesFilter : t.outgoingTradesFilter}
                        </span>
                      </div>
                      <TradeStatusLabel status={trade.status} language={language} />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-11 gap-3 items-center">
                      {/* Offered Item */}
                      <div className="md:col-span-5 p-3.5 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] flex gap-3 items-start">
                        <div className="w-16 h-14 rounded-lg overflow-hidden bg-slate-200 dark:bg-[#173059] shrink-0">
                          <ProductImage src={trade.offered_product_images[0]} alt={trade.offered_item_title} />
                        </div>
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                            {t.yourOfferLabel}
                          </p>
                          <p className="text-xs font-bold text-[#0B1933] dark:text-white truncate">
                            {trade.offered_item_title}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {translateCondition(trade.offered_item_condition, language)} · {t.wantsToTradeLabel}:{' '}
                            {trade.proposer_name} ({trade.proposer_campus})
                          </p>
                          {trade.offered_item_note && (
                            <p className="text-[11px] text-slate-600 dark:text-slate-300 italic line-clamp-2">
                              "{trade.offered_item_note}"
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="md:col-span-1 flex justify-center py-1">
                        <div className="w-8 h-8 rounded-full bg-amber-500/15 text-amber-500 flex items-center justify-center">
                          <ArrowLeftRight className="w-4 h-4" />
                        </div>
                      </div>

                      {/* Target Item */}
                      <div className="md:col-span-5 p-3.5 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] flex gap-3 items-start">
                        <div className="w-16 h-14 rounded-lg overflow-hidden bg-slate-200 dark:bg-[#173059] shrink-0">
                          <ProductImage src={trade.target_product_images[0]} alt={trade.target_product_title} />
                        </div>
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-[11px] font-semibold text-sky-600 dark:text-sky-400">
                            {t.theirItemLabel}
                          </p>
                          <p className="text-xs font-bold text-[#0B1933] dark:text-white truncate">
                            {trade.target_product_title}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {translateCondition(trade.target_product_condition, language)} · {t.forYourItemLabel}:{' '}
                            {trade.recipient_name} ({trade.recipient_campus})
                          </p>
                          <p className="text-[11px] font-mono text-slate-600 dark:text-slate-300">
                            {formatVND(trade.target_product_price)}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-300 pt-1">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium">
                          <MapPin className="w-3.5 h-3.5" />
                          {translateMeetupSpot(trade.meetup_location, language)}
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#0B1933] dark:text-white">
                          <Banknote className="w-3.5 h-3.5 text-amber-500" />
                          {trade.cash_adjustment === 0
                            ? t.evenSwapLabel
                            : trade.cash_adjustment > 0
                            ? `${trade.proposer_name}: +${formatVND(trade.cash_adjustment)}`
                            : `${trade.recipient_name}: +${formatVND(Math.abs(trade.cash_adjustment))}`}
                        </span>
                        <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                          <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                          {partnerName}: {partnerRating > 0 ? partnerRating.toFixed(1) : '—'}
                        </span>
                      </div>
                      {trade.meetup_note && (
                        <span className="italic text-slate-500 dark:text-slate-400">"{trade.meetup_note}"</span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-[#1E3557]">
                      {isRecipient && trade.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleTradeStatusChange(trade.id, 'accepted')}
                            className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{t.acceptTradeBtn}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleTradeStatusChange(trade.id, 'declined')}
                            className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-[#1E3557] text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#173059] flex items-center gap-1.5 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>{t.declineTradeBtn}</span>
                          </button>
                        </>
                      )}

                      {trade.status === 'accepted' && (
                        <button
                          type="button"
                          onClick={() => handleTradeStatusChange(trade.id, 'completed')}
                          className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{t.markTradeCompletedBtn}</span>
                        </button>
                      )}

                      {(trade.status === 'pending' || trade.status === 'accepted') && (
                        <button
                          type="button"
                          onClick={() => handleTradeStatusChange(trade.id, 'cancelled')}
                          className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-[#1E3557] text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#173059] flex items-center gap-1.5 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>{t.cancelTradeBtn}</span>
                        </button>
                      )}

                      {trade.status === 'completed' && !trade.my_review_rating && (
                        <button
                          type="button"
                          onClick={() => {
                            setReviewTradeId(trade.id);
                            setTradeReviewRating(5);
                            setTradeReviewPunctuality(5);
                            setTradeReviewAccuracy(5);
                            setTradeReviewComment('');
                          }}
                          className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#060E1C] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Star className="w-3.5 h-3.5" />
                          <span>{t.ratePartnerBtn}</span>
                        </button>
                      )}

                      {trade.my_review_rating && (
                        <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                          <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                          {t.ratedBadge} {trade.my_review_rating}/5
                        </span>
                      )}
                    </div>

                    {reviewTradeId === trade.id && (
                      <HandoffRatingForm
                        title={`${t.rateHandoffTitle} (${partnerName})`}
                        overall={tradeReviewRating}
                        punctuality={tradeReviewPunctuality}
                        accuracy={tradeReviewAccuracy}
                        comment={tradeReviewComment}
                        onOverallChange={setTradeReviewRating}
                        onPunctualityChange={setTradeReviewPunctuality}
                        onAccuracyChange={setTradeReviewAccuracy}
                        onCommentChange={setTradeReviewComment}
                        onSubmit={handleSubmitTradeReview}
                        onCancel={() => setReviewTradeId(null)}
                        language={language}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'transactions' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={txSearch}
                onChange={(e) => setTxSearch(e.target.value)}
                placeholder={t.searchTxPlaceholder}
                className="w-full min-h-[40px] pl-10 pr-4 py-2 rounded-xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] text-sm"
              />
            </div>
            <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] self-start">
              {(['all', 'sale', 'purchase'] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setTxFilter(type)}
                  className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                    txFilter === type
                      ? 'bg-white dark:bg-[#173059] text-[#0B1933] dark:text-white shadow-sm'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {type === 'all' ? t.allFilter : type === 'sale' ? t.salesFilter : t.purchasesFilter}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#1E3557] text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4">{t.colDate}</th>
                  <th className="py-3 px-4">{t.colOrderNum}</th>
                  <th className="py-3 px-4">{t.colDesc}</th>
                  <th className="py-3 px-4">{t.colType}</th>
                  <th className="py-3 px-4 text-right">{t.colAmount}</th>
                  <th className="py-3 px-4 text-right">{t.colCost}</th>
                  <th className="py-3 px-4 text-right">{t.colFee}</th>
                  <th className="py-3 px-4 text-right">{t.colProfit}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E3557] text-xs">
                {filteredTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-500 dark:text-slate-400">
                      {t.noTransactionsText}
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-slate-50 dark:hover:bg-[#152B52]/60">
                      <td className="py-3 px-4 whitespace-nowrap text-slate-500 dark:text-slate-400">
                        {formatDateLocale(tx.created_at, language)}
                      </td>
                      <td className="py-3 px-4 font-mono whitespace-nowrap text-slate-700 dark:text-slate-300">
                        {tx.order_number}
                      </td>
                      <td className="py-3 px-4 font-medium text-[#0B1933] dark:text-white max-w-xs truncate">
                        {tx.description}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        {tx.type === 'sale' ? t.salesFilter : t.purchasesFilter}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                        {formatVND(tx.gross_amount)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap text-slate-500 dark:text-slate-400">
                        {tx.item_cost > 0 ? formatVND(tx.item_cost) : '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap text-slate-500 dark:text-slate-400">
                        {tx.fee_amount > 0 ? formatVND(tx.fee_amount) : '0 ₫'}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                          tx.net_profit >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {tx.net_profit >= 0 ? '+' : ''}
                        {formatVND(tx.net_profit)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function HandoffRatingForm({
  title,
  overall,
  punctuality,
  accuracy,
  comment,
  onOverallChange,
  onPunctualityChange,
  onAccuracyChange,
  onCommentChange,
  onSubmit,
  onCancel,
  language,
}: {
  title: string;
  overall: number;
  punctuality: number;
  accuracy: number;
  comment: string;
  onOverallChange: (n: number) => void;
  onPunctualityChange: (n: number) => void;
  onAccuracyChange: (n: number) => void;
  onCommentChange: (s: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onCancel: () => void;
  language: LanguageCode;
}) {
  const t = I18N[language];
  return (
    <form
      onSubmit={onSubmit}
      className="p-4 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] space-y-3"
    >
      <p className="text-xs font-bold text-[#0B1933] dark:text-white">{title}</p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StarSelector label={t.overallRatingLabel} value={overall} onChange={onOverallChange} />
        <StarSelector label={t.punctualityRatingLabel} value={punctuality} onChange={onPunctualityChange} />
        <StarSelector label={t.accuracyRatingLabel} value={accuracy} onChange={onAccuracyChange} />
      </div>
      <input
        type="text"
        value={comment}
        onChange={(e) => onCommentChange(e.target.value)}
        placeholder={t.ratingCommentPlaceholder}
        className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] text-xs"
      />
      <div className="flex gap-2">
        <button
          type="submit"
          className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#060E1C] text-xs font-semibold cursor-pointer"
        >
          {t.submitRatingBtn}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="min-h-[36px] px-3 py-1.5 rounded-lg text-xs text-slate-500 hover:text-[#0B1933] dark:hover:text-white cursor-pointer"
        >
          {t.cancelBtn}
        </button>
      </div>
    </form>
  );
}

function StarSelector({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <div className="p-2.5 rounded-lg bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] space-y-1">
      <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 block">{label}</span>
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            className="p-0.5 cursor-pointer"
          >
            <Star
              className={`w-4 h-4 ${
                n <= value ? 'text-amber-500 fill-amber-500' : 'text-slate-300 dark:text-slate-600'
              }`}
            />
          </button>
        ))}
      </div>
    </div>
  );
}

function MetricCard({
  label,
  value,
  subtext,
  tone = 'neutral',
}: {
  label: string;
  value: string;
  subtext: string;
  tone?: 'neutral' | 'positive' | 'negative';
}) {
  const valueClass =
    tone === 'positive'
      ? 'text-emerald-600 dark:text-emerald-400'
      : tone === 'negative'
      ? 'text-rose-600 dark:text-rose-400'
      : 'text-[#0B1933] dark:text-white';

  return (
    <div className="p-5 rounded-2xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] space-y-1.5">
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
      <p className={`text-2xl font-bold font-mono tabular-nums tracking-tight ${valueClass}`}>{value}</p>
      <p className="text-[11px] text-slate-500 dark:text-slate-400">{subtext}</p>
    </div>
  );
}

function OrderStatusLabel({ status, language }: { status: Order['status']; language: LanguageCode }) {
  const colors: Record<Order['status'], string> = {
    pending: 'text-amber-600 dark:text-amber-400',
    confirmed: 'text-sky-600 dark:text-sky-400',
    completed: 'text-emerald-600 dark:text-emerald-400',
    cancelled: 'text-slate-500 dark:text-slate-400',
  };
  return <span className={`text-xs font-semibold ${colors[status]}`}>{translateStatus(status, language)}</span>;
}

function TradeStatusLabel({ status, language }: { status: TradeProposal['status']; language: LanguageCode }) {
  const colors: Record<TradeProposal['status'], string> = {
    pending: 'text-amber-600 dark:text-amber-400',
    accepted: 'text-sky-600 dark:text-sky-400',
    completed: 'text-emerald-600 dark:text-emerald-400',
    declined: 'text-rose-600 dark:text-rose-400',
    cancelled: 'text-slate-500 dark:text-slate-400',
  };
  return <span className={`text-xs font-semibold ${colors[status]}`}>{translateStatus(status, language)}</span>;
}
