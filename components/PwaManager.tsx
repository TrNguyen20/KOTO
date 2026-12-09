'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  CloudUpload,
  Download,
  HardDriveDownload,
  Loader2,
  Smartphone,
  WifiOff,
} from 'lucide-react';
import { useKoto } from '@/context/KotoContext';
import { usePWAInstall } from '@/hooks/use-pwa-install';
import { AVAILABLE_LESSONS_COUNT } from '@/lib/minna-index';

export function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    const registerSw = async () => {
      try {
        if ('caches' in window) {
          const keys = await caches.keys();
          await Promise.all(
            keys.filter((k) => k.startsWith('koto-pwa-v1')).map((k) => caches.delete(k))
          );
        }
        const reg = await navigator.serviceWorker.register('/sw.js', {
          scope: '/',
          updateViaCache: 'none',
        });
        void reg.update().catch(() => undefined);
        if (reg.waiting) {
          reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        }
      } catch (err) {
        console.warn('Service worker registration skipped:', err);
      }
    };

    void registerSw();
  }, []);

  return null;
}

export function OfflineIndicator() {
  const {
    isOnline,
    offlineCachedCount,
    offlineSyncPendingCount,
    isSyncingOffline,
    syncPendingOfflineData,
    deviceLabel,
    t,
  } = useKoto();

  const shouldShow = !isOnline || isSyncingOffline || offlineSyncPendingCount > 0;

  return (
    <AnimatePresence>
      {shouldShow && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          className="fixed bottom-5 left-5 lg:left-[280px] z-40 max-w-sm"
        >
          {!isOnline ? (
            <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-md bg-surface-container-lowest border border-secondary/35 shadow-md text-xs">
              <WifiOff className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div className="font-semibold text-on-surface">
                  {t('Chế độ Học Ngoại tuyến đang bật', 'Offline Study Mode Active')}
                </div>
                <div className="text-[11px] font-mono text-outline tabular-nums">
                  {t(
                    `Đã lưu ${offlineCachedCount}/${AVAILABLE_LESSONS_COUNT} bài · ${offlineSyncPendingCount} thay đổi chờ gộp (${deviceLabel})`,
                    `${offlineCachedCount}/${AVAILABLE_LESSONS_COUNT} lessons cached · ${offlineSyncPendingCount} queued (${deviceLabel})`
                  )}
                </div>
              </div>
            </div>
          ) : isSyncingOffline ? (
            <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-md bg-surface-container-lowest border border-primary/30 shadow-md text-xs">
              <Loader2 className="w-4 h-4 text-primary animate-spin shrink-0" />
              <span className="font-medium text-on-surface tabular-nums">
                {t(
                  `Đang gộp & đồng bộ ${offlineSyncPendingCount} thay đổi lên Firestore...`,
                  `Merging & syncing ${offlineSyncPendingCount} queued changes...`
                )}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-md bg-surface-container-lowest border border-primary/30 shadow-md text-xs">
              <CloudUpload className="w-4 h-4 text-primary shrink-0" />
              <span className="font-medium text-on-surface tabular-nums">
                {t(
                  `Còn ${offlineSyncPendingCount} mục chờ gộp`,
                  `${offlineSyncPendingCount} items awaiting merge`
                )}
              </span>
              <button
                type="button"
                onClick={() => void syncPendingOfflineData()}
                className="px-2.5 py-1 rounded-xs bg-primary text-on-primary text-[11px] font-semibold cursor-pointer shrink-0"
              >
                {t('Đồng bộ & Gộp ngay', 'Merge & Sync')}
              </button>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function PWAInstallCard() {
  const {
    isOnline,
    offlineCachedCount,
    offlineSyncPendingCount,
    isSyncingOffline,
    deviceLabel,
    lastCloudSyncAtMs,
    lastSyncOriginLabel,
    precacheOfflineLessons,
    syncPendingOfflineData,
    showToast,
    t,
  } = useKoto();
  const { canInstall, isInstalled, isIos, triggerInstall } = usePWAInstall();
  const [cachingAll, setCachingAll] = useState(false);

  const handleInstall = async () => {
    const outcome = await triggerInstall();
    if (outcome === 'accepted') {
      showToast(t('Đã cài đặt ứng dụng KOTO lên thiết bị!', 'Installed KOTO app on device!'));
    }
  };

  const handlePrecacheAll = async () => {
    setCachingAll(true);
    try {
      const count = await precacheOfflineLessons();
      showToast(
        t(
          `Đã lưu trọn vẹn ${count}/${AVAILABLE_LESSONS_COUNT} bài (N5–N1) vào IndexedDB để học offline.`,
          `Cached ${count}/${AVAILABLE_LESSONS_COUNT} lessons (N5–N1) in IndexedDB for offline study.`
        )
      );
    } finally {
      setCachingAll(false);
    }
  };

  return (
    <div className="bg-surface-container-lowest rounded-lg border border-on-surface/10 p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-bold text-on-surface">
          <Smartphone className="w-4 h-4 text-primary" />
          <span>{t('Ứng dụng PWA & Kho học Ngoại tuyến', 'PWA Install & Offline Study Pack')}</span>
        </div>
        <span
          className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-xs uppercase ${
            isOnline ? 'bg-tertiary-fixed text-tertiary' : 'bg-secondary-fixed text-secondary'
          }`}
        >
          {isOnline ? t('Trực tuyến', 'Online') : t('Ngoại tuyến', 'Offline')}
        </span>
      </div>

      <p className="text-xs text-outline leading-relaxed">
        {t(
          `Cài đặt KOTO lên màn hình chính và lưu sẵn ${AVAILABLE_LESSONS_COUNT} bài học trọn bộ (N5 L01–25, N4 L26–50, N3 L51–74, N2 L75–90 & N1 L91–102) vào IndexedDB để ôn thẻ SRS, đọc ngữ pháp, xem Kanji ngay cả khi không có Internet.`,
          `Install KOTO to your home screen and keep all ${AVAILABLE_LESSONS_COUNT} lessons (N5 L01–25, N4 L26–50, N3 L51–74, N2 L75–90 & N1 L91–102) cached in IndexedDB for offline SRS reviews, grammar, and kanji study.`
        )}
      </p>

      {/* Install PWA Section */}
      <div className="p-4 rounded-md bg-surface-container-low flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-xs font-semibold text-on-surface">
            {t('Cài đặt ứng dụng KOTO (Standalone App)', 'Install KOTO Application')}
          </div>
          <div className="text-[11px] text-outline mt-0.5">
            {isInstalled
              ? t(
                  'Ứng dụng đang chạy ở chế độ cài đặt độc lập (Standalone PWA).',
                  'Running in installed standalone PWA mode.'
                )
              : canInstall
                ? t(
                    'Trình duyệt sẵn sàng cài đặt KOTO thành ứng dụng riêng trên máy.',
                    'Browser is ready to install KOTO on this device.'
                  )
                : isIos
                  ? t(
                      'Trên iPhone/iPad: bấm nút Chia sẻ (Share) ở Safari → "Thêm vào MH chính".',
                      'On iOS Safari: tap Share → "Add to Home Screen".'
                    )
                  : t(
                      'Dùng Chrome / Edge để hiện nút cài đặt nhanh hoặc bật từ menu trình duyệt.',
                      'Open in Chrome / Edge or use the browser install menu to add KOTO.'
                    )}
          </div>
        </div>

        {isInstalled ? (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-tertiary-fixed text-tertiary text-xs font-semibold shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{t('Đã cài đặt', 'Installed')}</span>
          </span>
        ) : (
          <button
            type="button"
            onClick={() => void handleInstall()}
            disabled={!canInstall}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-primary text-on-primary text-xs font-semibold cursor-pointer disabled:opacity-45 shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t('Cài đặt PWA', 'Install App')}</span>
          </button>
        )}
      </div>

      {/* Offline IndexedDB Lesson Pack & Sync Queue */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="p-4 rounded-md bg-surface-container-low space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-on-surface">
              {t(`Kho ${AVAILABLE_LESSONS_COUNT} bài (N5–N1)`, `${AVAILABLE_LESSONS_COUNT} Lessons Cache (N5–N1)`)}
            </span>
            <span className="font-mono font-bold text-primary tabular-nums">
              {offlineCachedCount} / {AVAILABLE_LESSONS_COUNT}
            </span>
          </div>
          <div className="w-full h-1.5 bg-surface-container rounded-xs overflow-hidden">
            <div
              className="h-full bg-primary transition-all"
              style={{
                width: `${Math.min(100, Math.round((offlineCachedCount / AVAILABLE_LESSONS_COUNT) * 100))}%`,
              }}
            />
          </div>
          <button
            type="button"
            onClick={() => void handlePrecacheAll()}
            disabled={cachingAll}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-surface-container-lowest border border-on-surface/15 text-[11px] font-semibold text-on-surface hover:border-primary/40 cursor-pointer disabled:opacity-50"
          >
            {cachingAll ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
            ) : (
              <HardDriveDownload className="w-3.5 h-3.5 text-secondary" />
            )}
            <span>
              {t(`Lưu lại đủ ${AVAILABLE_LESSONS_COUNT} bài Ngoại tuyến`, `Cache All ${AVAILABLE_LESSONS_COUNT} Lessons`)}
            </span>
          </button>
        </div>

        <div className="p-4 rounded-md bg-surface-container-low space-y-2.5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-on-surface">
                {t('Đồng bộ đa thiết bị (CRDT)', 'Multi-Device Merge Queue')}
              </span>
              <span className="font-mono font-bold text-secondary tabular-nums">
                {offlineSyncPendingCount}
              </span>
            </div>
            <div className="text-[11px] font-mono text-outline mt-1 tabular-nums">
              {t('Thiết bị:', 'Device:')} {deviceLabel}
              {lastCloudSyncAtMs
                ? ` · ${new Date(lastCloudSyncAtMs).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}`
                : ''}
              {lastSyncOriginLabel && lastSyncOriginLabel !== deviceLabel
                ? ` (${lastSyncOriginLabel})`
                : ''}
            </div>
            <p className="text-[11px] text-outline mt-1">
              {offlineSyncPendingCount === 0
                ? t(
                    'Tất cả thẻ SRS, tiến độ bài và bài thi đã tự động gộp khớp với máy chủ.',
                    'All SRS cards, progress, and exams are merged cleanly with the cloud.'
                  )
                : t(
                    `Có ${offlineSyncPendingCount} thay đổi được lưu an toàn trong IndexedDB chờ gộp theo lô.`,
                    `${offlineSyncPendingCount} offline changes safely queued in IndexedDB for batch merge.`
                  )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void syncPendingOfflineData()}
            disabled={!isOnline || isSyncingOffline}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-secondary text-on-secondary text-[11px] font-semibold cursor-pointer disabled:opacity-45 w-fit"
          >
            {isSyncingOffline ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <CloudUpload className="w-3.5 h-3.5" />
            )}
            <span>{t('Đồng bộ & Gộp ngay', 'Merge & Sync Now')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
