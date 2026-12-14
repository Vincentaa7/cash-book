'use client'
// components/ui/AuthShell.jsx - Minimalist Clean Fintech Split-Screen Auth Layout (Mercury / Linear / 21st.dev Grade)

import { forwardRef } from 'react'
import { Wallet, ShieldCheck, ClipboardCheck, ShoppingBasket, Zap, Lock } from 'lucide-react'
import { useLanguage } from '@/components/LanguageContext'

export const AuthInput = forwardRef(function AuthInput(
  { className = '', rightElement, ...inputProps },
  ref
) {
  return (
    <div className="auth-input-wrap">
      <input
        ref={ref}
        className={`auth-input ${rightElement ? 'has-right' : ''} ${className}`}
        {...inputProps}
      />
      {rightElement && <div className="auth-input-right">{rightElement}</div>}
    </div>
  )
})

export default function AuthShell({ topRightElement, children }) {
  const { t } = useLanguage()

  return (
    <div className="auth-page">
      {/* Left Editorial Brand Panel (Desktop Only — Zero Cartoon SVGs, Zero Neon Blobs) */}
      <aside className="auth-editorial-panel" aria-hidden="true">
        <div className="auth-editorial-grid" />

        <div className="auth-brand-lockup">
          <div className="auth-brand-mark">
            <Wallet size={17} strokeWidth={2} />
          </div>
          <span className="auth-brand-name">Cash Book</span>
          <span className="auth-brand-version">{t('system_version')}</span>
        </div>

        <div className="auth-editorial-main">
          <h2 className="auth-editorial-title">{t('auth_hero_title')}</h2>
          <p className="auth-editorial-desc">{t('auth_hero_desc')}</p>

          {/* Refined Monochrome Product Specimen */}
          <div className="auth-specimen-card">
            <div className="auth-specimen-head">
              <span className="auth-specimen-label">{t('auth_specimen_label')}</span>
              <span className="auth-specimen-status">
                <span className="auth-specimen-dot" />
                {t('auth_specimen_status')}
              </span>
            </div>
            <div className="auth-specimen-balance">Rp 14.850.000</div>
            <div className="auth-specimen-bar">
              <div className="auth-specimen-bar-fill" />
            </div>
            <div className="auth-specimen-rows">
              <div className="auth-specimen-row">
                <span className="auth-specimen-row-left">
                  <span className="auth-specimen-icon">
                    <ShoppingBasket size={13} strokeWidth={1.9} />
                  </span>
                  <span className="truncate">{t('auth_specimen_item_1')}</span>
                </span>
                <span className="auth-specimen-amt">-Rp 485.000</span>
              </div>
              <div className="auth-specimen-row">
                <span className="auth-specimen-row-left">
                  <span className="auth-specimen-icon">
                    <Zap size={13} strokeWidth={1.9} />
                  </span>
                  <span className="truncate">{t('auth_specimen_item_2')}</span>
                </span>
                <span className="auth-specimen-amt">-Rp 1.900.000</span>
              </div>
            </div>
          </div>
        </div>

        <div className="auth-editorial-footer">
          <span>
            <ShieldCheck size={14} strokeWidth={1.85} />
            {t('auth_trust_isolated')}
          </span>
          <span>
            <ClipboardCheck size={14} strokeWidth={1.85} />
            {t('auth_trust_audit')}
          </span>
        </div>
      </aside>

      {/* Right Main Auth Workspace */}
      <main className="auth-workspace">
        <header className="auth-topbar">
          <div className="auth-mobile-brand">
            <div className="auth-brand-mark">
              <Wallet size={17} strokeWidth={2} />
            </div>
            <span className="auth-brand-name">Cash Book</span>
          </div>
          {topRightElement && <div className="auth-topbar-controls">{topRightElement}</div>}
        </header>

        <div className="auth-center">
          <div className="auth-form-shell">
            {children}

            <div className="auth-footer-note">
              <Lock size={12} strokeWidth={2} style={{ flexShrink: 0 }} />
              <span>{t('auth_footer_security')}</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
