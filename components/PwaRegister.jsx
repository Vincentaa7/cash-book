'use client'

import { useEffect, useState } from 'react'
import { useLanguage } from '@/components/LanguageContext'

export default function PwaRegister() {
  const { t } = useLanguage()
  const [deferredPrompt, setDeferredPrompt] = useState(null)
  const [showInstallBanner, setShowInstallBanner] = useState(false)
  const [isStandalone, setIsStandalone] = useState(false)

  useEffect(() => {
    // 1. Selalu daftarkan / perbarui Service Worker (termasuk pada PWA standalone yang sudah terinstal)
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js', { scope: '/' })
        .then((reg) => {
          reg.update().catch(() => {})
        })
        .catch((err) => {
          console.error('PWA SW registration failed:', err)
        })
    }

    // 2. Cek mode standalone (sudah terinstal) — lewati banner instalasi
    if (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true
    ) {
      setIsStandalone(true)
      return
    }

    // 3. Tangkap event beforeinstallprompt untuk Android Chrome & desktop
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault()
      setDeferredPrompt(e)
      // Cek apakah user sudah menutup banner sebelumnya
      const dismissed = sessionStorage.getItem('pwa-dismissed')
      if (!dismissed) {
        setShowInstallBanner(true)
      }
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)

    // Cek ketika app berhasil diinstal
    window.addEventListener('appinstalled', () => {
      setShowInstallBanner(false)
      setDeferredPrompt(null)
    })

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    }
  }, [])

  const handleInstallClick = async () => {
    if (!deferredPrompt) return
    deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice
    if (outcome === 'accepted') {
      setShowInstallBanner(false)
    }
    setDeferredPrompt(null)
  }

  const handleDismiss = () => {
    setShowInstallBanner(false)
    sessionStorage.setItem('pwa-dismissed', '1')
  }

  if (isStandalone || !showInstallBanner) return null

  return (
    <div className="pwa-install-banner">
      <div className="pwa-install-content">
        <div className="pwa-install-icon">
          <img src="/icon-192.png" alt="Cash Book" width={38} height={38} style={{ borderRadius: 10 }} />
        </div>
        <div className="pwa-install-text">
          <div className="pwa-install-title">{t('pwa_install_title')}</div>
          <div className="pwa-install-sub">{t('pwa_install_sub')}</div>
        </div>
      </div>
      <div className="pwa-install-actions">
        <button className="pwa-btn-install" onClick={handleInstallClick}>
          {t('pwa_install_btn')}
        </button>
        <button className="pwa-btn-dismiss" onClick={handleDismiss} aria-label={t('close_label')}>
          ✕
        </button>
      </div>
    </div>
  )
}
