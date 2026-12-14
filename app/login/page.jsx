'use client'
// app/login/page.jsx - Clean Fintech Minimalist Login (Mercury / Linear / 21st.dev Style)

import { useState, useEffect } from 'react'
import {
  Eye,
  EyeOff,
  KeyRound,
  LogIn,
  UserPlus,
  Mail,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  RefreshCw,
  Sun,
  Moon,
} from 'lucide-react'
import { useLanguage } from '@/components/LanguageContext'
import { useUser, saveAuthBootstrap } from '@/components/UserContext'
import { invalidateCache } from '@/lib/clientCache'
import AuthShell, { AuthInput } from '@/components/ui/AuthShell'

const AUTH_REQUEST_TIMEOUT_MS = 20000

async function postAuthJson(url, payload) {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), AUTH_REQUEST_TIMEOUT_MS)
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      cache: 'no-store',
      body: JSON.stringify(payload),
      signal: controller.signal,
    })
    const data = await res.json().catch(() => ({}))
    return { res, data }
  } finally {
    clearTimeout(timeoutId)
  }
}

export default function LoginPage() {
  const { t, language, changeLanguage } = useLanguage()
  const userCtx = useUser()

  // Sinkronkan tema (Light/Dark) dengan preferensi aplikasi utama
  const [theme, setTheme] = useState('dark')
  useEffect(() => {
    const saved = localStorage.getItem('cb-theme')
    const resolved = saved || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    setTheme(resolved)
    document.documentElement.setAttribute('data-theme', resolved)
  }, [])

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    localStorage.setItem('cb-theme', next)
    document.documentElement.setAttribute('data-theme', next)
  }

  // Active mode: 'login' | 'join' | 'register'
  const [activeTab, setActiveTab] = useState('login')

  // Shared UI states
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [suggestions, setSuggestions] = useState([])
  const [showPassword, setShowPassword] = useState(false)

  // Tab 1: Login state
  const [loginName, setLoginName] = useState('')
  const [loginPin, setLoginPin] = useState('')

  // Tab 2: Join via Family Invite Code + Nickname + Password/PIN
  const [inviteCode, setInviteCode] = useState('')
  const [joinNickname, setJoinNickname] = useState('')
  const [joinPin, setJoinPin] = useState('')

  // Tab 3: Create New Family Cash Book (Superadmin + Email OTP)
  const [regStep, setRegStep] = useState('form') // 'form' | 'otp'
  const [familyName, setFamilyName] = useState('')
  const [regEmail, setRegEmail] = useState('')
  const [regPassword, setRegPassword] = useState('')
  const [otpCode, setOtpCode] = useState('')
  const [devOtp, setDevOtp] = useState(null)

  function switchTab(tab) {
    setActiveTab(tab)
    setError('')
    setSuccessMsg('')
    setSuggestions([])
    setShowPassword(false)
  }

  function applySuggestion(suggestedUsername) {
    if (activeTab === 'join') {
      setJoinNickname(suggestedUsername)
    }
    setSuggestions([])
    setError('')
  }

  function completeLoginRedirect(data) {
    invalidateCache()
    if (data?.user) {
      saveAuthBootstrap(data.user, data.familyName)
      if (userCtx?.loginSuccess) {
        userCtx.loginSuccess(data.user, data.familyName)
      }
    }
    // Gunakan hard replace agar selalu mengirim cookie sesi terbaru
    // dan kebal terhadap Next.js 14 Client Router Cache yang basi
    window.location.replace('/dashboard')
  }

  // --- Handler Tab 1: Login ---
  async function handleLoginSubmit(e) {
    e.preventDefault()
    if (loading) return
    setError('')
    setSuggestions([])

    if (!loginName.trim() || !loginPin) {
      setError(t('required_field'))
      return
    }

    setLoading(true)
    try {
      const { res, data } = await postAuthJson('/api/auth/login', {
        name: loginName.trim(),
        pin: loginPin,
      })

      if (res.ok) {
        completeLoginRedirect(data)
      } else {
        setError(data.error || t('connection_error'))
        setLoading(false)
      }
    } catch {
      setError(t('connection_error'))
      setLoading(false)
    }
  }

  // --- Handler Tab 2: Join with Family Invite Code ---
  async function handleJoinSubmit(e) {
    e.preventDefault()
    if (loading) return
    setError('')
    setSuggestions([])

    if (!inviteCode.trim() || !joinNickname.trim() || !joinPin) {
      setError(t('required_field'))
      return
    }

    setLoading(true)
    try {
      const { res, data } = await postAuthJson('/api/auth/join-code', {
        inviteCode: inviteCode.trim().toUpperCase(),
        memberName: joinNickname.trim(),
        pin: joinPin,
      })

      if (res.ok) {
        completeLoginRedirect(data)
      } else {
        setError(data.error || t('connection_error'))
        if (data.suggestions && Array.isArray(data.suggestions)) {
          setSuggestions(data.suggestions)
        }
        setLoading(false)
      }
    } catch {
      setError(t('connection_error'))
      setLoading(false)
    }
  }

  // --- Handler Tab 3 (Step 1): Request Email OTP ---
  async function handleRequestOtp(e) {
    if (e) e.preventDefault()
    if (loading) return
    setError('')
    setSuccessMsg('')
    setSuggestions([])

    if (!familyName.trim() || !regEmail.trim() || !regPassword) {
      setError(t('required_field'))
      return
    }

    setLoading(true)
    try {
      const { res, data } = await postAuthJson('/api/auth/register-family', {
        action: 'request_otp',
        familyName: familyName.trim(),
        email: regEmail.trim(),
        pin: regPassword,
      })

      if (res.ok) {
        setRegStep('otp')
        setSuccessMsg(data.message || '')
        if (data.devOtp || data.devOtpPreview) {
          setDevOtp(data.devOtp || data.devOtpPreview)
        } else {
          setDevOtp(null)
        }
      } else {
        setError(data.error || t('connection_error'))
        if (data.suggestions && Array.isArray(data.suggestions)) {
          setSuggestions(data.suggestions)
        }
      }
    } catch {
      setError(t('connection_error'))
    } finally {
      setLoading(false)
    }
  }

  // --- Handler Tab 3 (Step 2): Verify OTP & Create Family ---
  async function handleVerifyOtp(e) {
    e.preventDefault()
    if (loading) return
    setError('')
    setSuccessMsg('')

    if (!otpCode.trim() || otpCode.trim().length < 6) {
      setError(t('required_field'))
      return
    }

    setLoading(true)
    try {
      const { res, data } = await postAuthJson('/api/auth/register-family', {
        action: 'verify_otp',
        email: regEmail.trim(),
        otp: otpCode.trim(),
      })

      if (res.ok) {
        completeLoginRedirect(data)
      } else {
        setError(data.error || t('connection_error'))
        if (data.suggestions && Array.isArray(data.suggestions)) {
          setRegStep('form')
          setSuggestions(data.suggestions)
        }
        setLoading(false)
      }
    } catch {
      setError(t('connection_error'))
      setLoading(false)
    }
  }

  const activeHeading =
    activeTab === 'login'
      ? t('auth_heading_login')
      : activeTab === 'join'
      ? t('auth_heading_join')
      : t('auth_heading_register')

  const activeHint =
    activeTab === 'login'
      ? t('auth_login_hint')
      : activeTab === 'join'
      ? t('auth_join_hint')
      : t('auth_register_hint')

  const topRightControls = (
    <>
      <div className="auth-lang-group" role="group" aria-label={t('select_language')}>
        {[
          { code: 'id', label: 'ID' },
          { code: 'en', label: 'EN' },
          { code: 'nl', label: 'NL' },
        ].map(lang => (
          <button
            key={lang.code}
            type="button"
            onClick={() => changeLanguage(lang.code)}
            className={`auth-lang-btn ${language === lang.code ? 'active' : ''}`}
          >
            {lang.label}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={toggleTheme}
        className="auth-theme-btn"
        title={theme === 'dark' ? t('light_mode') : t('dark_mode')}
        aria-label={theme === 'dark' ? t('light_mode') : t('dark_mode')}
      >
        {theme === 'dark' ? <Sun size={15} strokeWidth={1.9} /> : <Moon size={15} strokeWidth={1.9} />}
      </button>
    </>
  )

  const passwordToggleBtn = (
    <button
      type="button"
      onClick={() => setShowPassword(s => !s)}
      className="auth-eye-btn"
      aria-label={showPassword ? t('auth_hide_password') : t('auth_show_password')}
    >
      {showPassword ? <EyeOff size={15} strokeWidth={1.9} /> : <Eye size={15} strokeWidth={1.9} />}
    </button>
  )

  return (
    <AuthShell topRightElement={topRightControls}>
      {/* Clean Typographic Header */}
      <div className="auth-header-block">
        <h1 className="auth-heading">{activeHeading}</h1>
        <p className="auth-subheading">{activeHint}</p>
      </div>

      {/* Monochrome 3-Segment Navigation */}
      <div className="auth-tabs" role="tablist">
        {[
          { id: 'login', icon: LogIn, label: t('auth_tab_login') },
          { id: 'join', icon: KeyRound, label: t('auth_tab_join') },
          { id: 'register', icon: UserPlus, label: t('auth_tab_register') },
        ].map(tab => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => switchTab(tab.id)}
              className={`auth-tab-btn ${isActive ? 'active' : ''}`}
            >
              <Icon size={14} strokeWidth={1.9} style={{ flexShrink: 0 }} />
              <span className="truncate">{tab.label}</span>
            </button>
          )
        })}
      </div>

      {/* Error & Suggestions Banner */}
      {error && (
        <div
          className="alert alert-danger"
          style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 10, marginBottom: 18 }}
          role="alert"
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, width: '100%' }}>
            <AlertCircle size={16} style={{ marginTop: 2, flexShrink: 0 }} />
            <span style={{ fontSize: '0.82rem', lineHeight: 1.5 }}>{error}</span>
          </div>

          {suggestions.length > 0 && (
            <div style={{ width: '100%', paddingTop: 8, borderTop: '1px solid rgba(239, 68, 68, 0.22)' }}>
              <p style={{ fontSize: '0.74rem', fontWeight: 600, marginBottom: 8 }}>
                {t('auth_suggestions_title')}
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {suggestions.map(sug => (
                  <button
                    key={sug}
                    type="button"
                    onClick={() => applySuggestion(sug)}
                    className="auth-suggestion-btn"
                  >
                    @{sug}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Success Banner */}
      {successMsg && !error && (
        <div className="alert alert-success" style={{ marginBottom: 18 }}>
          <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
          <span style={{ fontSize: '0.82rem', lineHeight: 1.5 }}>{successMsg}</span>
        </div>
      )}

      {/* TAB 1: SIGN IN */}
      {activeTab === 'login' && (
        <form key="tab-login" onSubmit={handleLoginSubmit} className="auth-form fade-in-up">
          <div className="auth-field">
            <label htmlFor="login-name" className="auth-label">
              {t('auth_username_label')}
            </label>
            <AuthInput
              id="login-name"
              type="text"
              placeholder={t('auth_username_placeholder')}
              value={loginName}
              onChange={e => setLoginName(e.target.value)}
              autoComplete="username"
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="login-pin" className="auth-label">
              {t('auth_password_label')}
            </label>
            <AuthInput
              id="login-pin"
              type={showPassword ? 'text' : 'password'}
              placeholder={t('auth_password_placeholder')}
              value={loginPin}
              onChange={e => setLoginPin(e.target.value)}
              autoComplete="current-password"
              required
              rightElement={passwordToggleBtn}
            />
          </div>

          <button id="login-submit" type="submit" disabled={loading} className="auth-submit-btn">
            {loading ? (
              <span className="btn-shimmer-dot" style={{ width: 64 }} />
            ) : (
              <>
                <LogIn size={16} strokeWidth={2} />
                <span>{t('auth_btn_login')}</span>
              </>
            )}
          </button>
        </form>
      )}

      {/* TAB 2: JOIN VIA FAMILY INVITE CODE */}
      {activeTab === 'join' && (
        <form key="tab-join" onSubmit={handleJoinSubmit} className="auth-form fade-in-up">
          <div className="auth-field">
            <label htmlFor="join-code" className="auth-label">
              {t('auth_invite_code_label')}
            </label>
            <AuthInput
              id="join-code"
              type="text"
              placeholder={t('auth_invite_code_placeholder')}
              value={inviteCode}
              onChange={e => setInviteCode(e.target.value.toUpperCase())}
              style={{
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                fontWeight: 700,
              }}
              required
              rightElement={<KeyRound size={15} strokeWidth={1.9} style={{ marginRight: 4 }} />}
            />
          </div>

          <div className="auth-field">
            <label htmlFor="join-nickname" className="auth-label">
              {t('auth_nickname_label')}
            </label>
            <AuthInput
              id="join-nickname"
              type="text"
              placeholder={t('auth_nickname_placeholder')}
              value={joinNickname}
              onChange={e => setJoinNickname(e.target.value)}
              autoComplete="username"
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="join-pin" className="auth-label">
              {t('auth_password_label')}
            </label>
            <AuthInput
              id="join-pin"
              type={showPassword ? 'text' : 'password'}
              placeholder={t('auth_password_placeholder')}
              value={joinPin}
              onChange={e => setJoinPin(e.target.value)}
              autoComplete="new-password"
              required
              rightElement={passwordToggleBtn}
            />
          </div>

          <button type="submit" disabled={loading} className="auth-submit-btn">
            {loading ? (
              <span className="btn-shimmer-dot" style={{ width: 64 }} />
            ) : (
              <>
                <KeyRound size={16} strokeWidth={2} />
                <span>{t('auth_btn_join')}</span>
              </>
            )}
          </button>
        </form>
      )}

      {/* TAB 3 (STEP 1): CREATE NEW FAMILY CASH BOOK */}
      {activeTab === 'register' && regStep === 'form' && (
        <form key="tab-register-form" onSubmit={handleRequestOtp} className="auth-form fade-in-up">
          <div className="auth-field">
            <label htmlFor="reg-family" className="auth-label">
              {t('auth_family_name_label')}
            </label>
            <AuthInput
              id="reg-family"
              type="text"
              placeholder={t('auth_family_name_placeholder')}
              value={familyName}
              onChange={e => setFamilyName(e.target.value)}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="reg-email" className="auth-label">
              {t('auth_email_label')}
            </label>
            <AuthInput
              id="reg-email"
              type="email"
              placeholder={t('auth_email_placeholder')}
              value={regEmail}
              onChange={e => setRegEmail(e.target.value)}
              autoComplete="email"
              required
              rightElement={<Mail size={15} strokeWidth={1.9} style={{ marginRight: 4 }} />}
            />
          </div>

          <div className="auth-field">
            <label htmlFor="reg-password" className="auth-label">
              {t('auth_password_label')}
            </label>
            <AuthInput
              id="reg-password"
              type={showPassword ? 'text' : 'password'}
              placeholder={t('auth_password_placeholder')}
              value={regPassword}
              onChange={e => setRegPassword(e.target.value)}
              autoComplete="new-password"
              required
              rightElement={passwordToggleBtn}
            />
          </div>

          <button type="submit" disabled={loading} className="auth-submit-btn">
            {loading ? (
              <span className="btn-shimmer-dot" style={{ width: 64 }} />
            ) : (
              <>
                <Mail size={16} strokeWidth={2} />
                <span>{t('auth_btn_send_otp')}</span>
              </>
            )}
          </button>
        </form>
      )}

      {/* TAB 3 (STEP 2): 6-DIGIT EMAIL OTP VERIFICATION */}
      {activeTab === 'register' && regStep === 'otp' && (
        <form key="tab-register-otp" onSubmit={handleVerifyOtp} className="auth-form fade-in-up">
          <div className="auth-otp-info">
            <div className="auth-otp-info-title">
              <ShieldCheck size={15} style={{ color: 'var(--color-primary-500)' }} />
              <span>{t('auth_otp_title')}</span>
            </div>
            <p style={{ margin: 0 }}>
              {t('auth_otp_subtitle').replace('{email}', regEmail)}
            </p>
          </div>

          {devOtp && (
            <div className="alert alert-warning" style={{ marginBottom: 0, justifyContent: 'space-between' }}>
              <div>
                <span style={{ display: 'block', fontSize: '0.72rem', opacity: 0.85 }}>{t('auth_dev_otp_banner')}</span>
                <span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: '1rem', letterSpacing: '0.16em' }}>{devOtp}</span>
              </div>
              <button
                type="button"
                onClick={() => setOtpCode(devOtp)}
                className="btn btn-secondary btn-sm"
                style={{ flexShrink: 0 }}
              >
                {t('auth_use_otp')}
              </button>
            </div>
          )}

          <div className="auth-field">
            <label htmlFor="reg-otp" className="auth-label">
              {t('auth_otp_label')}
            </label>
            <AuthInput
              id="reg-otp"
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder={t('auth_otp_placeholder')}
              value={otpCode}
              onChange={e => setOtpCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
              style={{
                textAlign: 'center',
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                fontSize: '1.1rem',
                letterSpacing: '0.38em',
                fontWeight: 700,
              }}
              required
            />
          </div>

          <button type="submit" disabled={loading} className="auth-submit-btn">
            {loading ? (
              <span className="btn-shimmer-dot" style={{ width: 64 }} />
            ) : (
              <>
                <ShieldCheck size={16} strokeWidth={2} />
                <span>{t('auth_btn_verify_create')}</span>
              </>
            )}
          </button>

          <div className="auth-link-row">
            <button
              type="button"
              onClick={() => {
                setRegStep('form')
                setError('')
                setSuccessMsg('')
              }}
              className="auth-text-btn"
            >
              <ArrowLeft size={14} />
              <span>{t('auth_btn_back_form')}</span>
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={handleRequestOtp}
              className="auth-text-btn accent"
            >
              <RefreshCw size={13} />
              <span>{t('auth_btn_resend_otp')}</span>
            </button>
          </div>
        </form>
      )}
    </AuthShell>
  )
}
