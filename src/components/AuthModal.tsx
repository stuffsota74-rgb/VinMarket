import { useEffect, useState } from 'react';
import { Mail, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { apiRequest } from '../api';
import { signInWithGooglePopup, signOutFirebase } from '../firebase';
import { I18N } from '../i18n';
import { LanguageCode, User, UserPreferences, VINSCHOOL_CAMPUSES, VINSCHOOL_GRADES } from '../types';

const STUDENT_EMAIL_REGEX = /^[a-z0-9._%+-]+@stu\.vinschool\.edu\.vn$/;

interface DemoStudent {
  id: number;
  email: string;
  full_name: string;
  campus: string;
  grade: string;
  is_verified: number;
  verification_status: string;
  penalty_level: string;
}

interface SandboxInboxMessage {
  id: number;
  email: string;
  preview_code: string;
  purpose: string;
  expires_at: string;
  created_at: string;
}

interface AuthModalProps {
  initialMode?: 'login' | 'verify';
  currentUser: User | null;
  token: string | null;
  language: LanguageCode;
  onClose: () => void;
  onAuthenticated: (token: string, user: User, preferences: UserPreferences) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function AuthModal({
  initialMode = 'login',
  currentUser,
  token,
  language,
  onClose,
  onAuthenticated,
  onNotify,
}: AuthModalProps) {
  const t = I18N[language];
  const [mode, setMode] = useState<'login' | 'verify'>(initialMode);
  const [campus, setCampus] = useState(currentUser?.campus ?? 'Times City');
  const [grade, setGrade] = useState(currentUser?.grade ?? 'Grade 10');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [demoStudents, setDemoStudents] = useState<DemoStudent[]>([]);
  const [inboxMessages, setInboxMessages] = useState<SandboxInboxMessage[]>([]);
  const [showInbox, setShowInbox] = useState(false);

  useEffect(() => {
    apiRequest<{ students: DemoStudent[] }>('/api/auth/demo-students')
      .then((res) => setDemoStudents(res.students))
      .catch(() => {});
  }, []);

  const loadSandboxInbox = async (targetEmail?: string) => {
    try {
      const qs = targetEmail ? `?email=${encodeURIComponent(targetEmail)}` : '';
      const res = await apiRequest<{ messages: SandboxInboxMessage[] }>(`/api/auth/sandbox-inbox${qs}`);
      setInboxMessages(res.messages);
      setShowInbox(true);
    } catch {
      // ignore
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setLoading(true);
    try {
      // Trigger popup synchronously from click handler (no pre-popup await)
      const cred = await signInWithGooglePopup();
      const gEmail = cred.user.email?.trim().toLowerCase() ?? '';

      if (!STUDENT_EMAIL_REGEX.test(gEmail)) {
        await signOutFirebase().catch(() => {});
        setErrorMsg(t.studentEmailOnlyError);
        return;
      }

      const idToken = await cred.user.getIdToken();
      const res = await apiRequest<{ token: string; user: User; preferences: UserPreferences }>('/api/auth/google', {
        method: 'POST',
        body: { idToken, campus, grade },
      });

      onAuthenticated(res.token, res.user, res.preferences);
      onNotify(
        language === 'vi' ? `Đã đăng nhập: ${res.user.full_name}` : `Signed in as ${res.user.full_name}`,
        'success'
      );
      onClose();
    } catch (err: unknown) {
      const firebaseCode =
        typeof err === 'object' && err !== null && 'code' in err ? String((err as { code?: string }).code) : '';

      if (firebaseCode === 'auth/popup-closed-by-user' || firebaseCode === 'auth/cancelled-popup-request') {
        setErrorMsg(
          language === 'vi' ? 'Cửa sổ đăng nhập Google đã bị đóng.' : 'Google Sign-In popup was closed before completing.'
        );
      } else if (firebaseCode === 'auth/popup-blocked') {
        setErrorMsg(
          language === 'vi'
            ? 'Trình duyệt đã chặn cửa sổ bật lên. Vui lòng cho phép pop-up và thử lại.'
            : 'Browser blocked the sign-in popup. Please allow popups for this site and try again.'
        );
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Google Sign-In failed.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setErrorMsg('');
    setLoading(true);
    try {
      const res = await apiRequest<{ user: User }>('/api/auth/verify-email', {
        method: 'POST',
        token,
        body: { code },
      });
      const me = await apiRequest<{ user: User; preferences: UserPreferences }>('/api/auth/me', { token });
      onAuthenticated(token, res.user, me.preferences);
      onNotify(
        language === 'vi' ? 'Email VinSchool của bạn đã được xác thực!' : 'Your VinSchool student email is now verified!',
        'success'
      );
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/auth/resend-verification', {
        method: 'POST',
        token,
      });
      onNotify(res.message, 'success');
      await loadSandboxInbox(currentUser?.email);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not resend code.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoStudentSwitch = async (studentId: number) => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await apiRequest<{ token: string; user: User; preferences: UserPreferences }>('/api/auth/student-switch', {
        method: 'POST',
        body: { userId: studentId },
      });
      onAuthenticated(res.token, res.user, res.preferences);
      onNotify(`${t.switchedAccountMsg} ${res.user.full_name}`, 'success');
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not switch account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#040914]/75 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="VinSchool Student Google Authentication"
    >
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-[#1E3557] dark:bg-[#0B1933]">
          <div>
            <h2 className="text-lg font-bold text-[#0B1933] dark:text-white">
              {mode === 'verify' ? t.authVerifyTitle : t.authSignInTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.authSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close authentication modal"
            className="min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center hover:bg-slate-100 dark:hover:bg-[#173059] text-slate-500 dark:text-slate-300 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {mode === 'login' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] space-y-3">
                <p className="text-xs text-slate-600 dark:text-slate-300">{t.googleFirstTimeNote}</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      {t.campusLabel}
                    </label>
                    <select
                      value={campus}
                      onChange={(e) => setCampus(e.target.value)}
                      className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] text-xs sm:text-sm text-[#0B1933] dark:text-slate-100"
                    >
                      {VINSCHOOL_CAMPUSES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      {t.gradeLabel}
                    </label>
                    <select
                      value={grade}
                      onChange={(e) => setGrade(e.target.value)}
                      className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557] text-xs sm:text-sm text-[#0B1933] dark:text-slate-100"
                    >
                      {VINSCHOOL_GRADES.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={handleGoogleSignIn}
                className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-white hover:bg-slate-50 text-[#0B1933] border border-slate-300 dark:border-slate-200 shadow-sm disabled:opacity-60 text-sm font-semibold flex items-center justify-center gap-3 transition-colors cursor-pointer"
              >
                <GoogleGIcon />
                <span>{loading ? t.signInGoogleLoading : t.signInGoogleBtn}</span>
              </button>

              <p className="text-[11px] text-center text-slate-500 dark:text-slate-400">
                {t.googleStudentOnlyNote}
              </p>
            </div>
          )}

          {mode === 'verify' && (
            <form onSubmit={handleVerifyEmail} className="space-y-4">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-xs text-slate-600 dark:text-slate-300 space-y-1">
                <p className="font-semibold text-[#0B1933] dark:text-white">{currentUser?.email}</p>
                <p>{t.verifyReqSub}</p>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  {t.verifyCodeLabel}
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                  className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] text-lg font-mono tracking-[0.35em] text-center"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer"
                >
                  {t.verifyAccountBtn}
                </button>
                <button
                  type="button"
                  onClick={handleResendVerification}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-[#1E3557] text-xs font-medium cursor-pointer"
                >
                  {t.resendBtn}
                </button>
              </div>
              <button
                type="button"
                onClick={() => loadSandboxInbox(currentUser?.email)}
                className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-slate-100 dark:bg-[#173059] text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Mail className="w-4 h-4" />
                <span>{t.openSandboxInboxBtn}</span>
              </button>
            </form>
          )}

          {showInbox && (
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#071021] border border-slate-200 dark:border-[#1E3557] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#0B1933] dark:text-slate-200">
                  {t.openSandboxInboxBtn}
                </span>
                <button
                  type="button"
                  onClick={() => setShowInbox(false)}
                  className="text-xs text-slate-500 hover:text-[#0B1933] dark:hover:text-white cursor-pointer"
                >
                  ×
                </button>
              </div>
              {inboxMessages.length === 0 ? (
                <p className="text-xs text-slate-500">—</p>
              ) : (
                <div className="space-y-1.5">
                  {inboxMessages.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between text-xs p-2 rounded-lg bg-white dark:bg-[#0F203D] border border-slate-200 dark:border-[#1E3557]"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-[#0B1933] dark:text-slate-200 truncate">{m.email}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">{m.purpose}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCode(m.preview_code)}
                        className="px-2.5 py-1 rounded bg-amber-500/20 text-amber-600 dark:text-amber-300 font-mono font-bold cursor-pointer"
                      >
                        {m.preview_code}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {demoStudents.length > 0 && mode === 'login' && (
            <div className="pt-4 border-t border-slate-200 dark:border-[#1E3557] space-y-2.5">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">{t.quickDemoSwitcherTitle}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {demoStudents.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    disabled={loading}
                    onClick={() => handleDemoStudentSwitch(st.id)}
                    className="p-2.5 rounded-xl border border-slate-200 dark:border-[#1E3557] hover:border-amber-400 dark:hover:border-amber-400 bg-slate-50 dark:bg-[#071021] text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold text-[#0B1933] dark:text-white truncate">
                        {st.full_name}
                      </span>
                      {st.is_verified === 1 ? (
                        <ShieldCheck className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      ) : (
                        <span className="text-[10px] text-amber-500 font-medium shrink-0">
                          {t.pendingVerificationTag}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                      {st.email}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {st.campus} · {st.grade}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function GoogleGIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.37 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.37 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}
