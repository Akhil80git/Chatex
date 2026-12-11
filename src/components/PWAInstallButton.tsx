import { useState } from 'react';
import { Check, Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
}

export function PWAInstallButton({ variant = 'compact' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (variant === 'compact') {
    if (isInstalled || (!isInstallable && !isIOS)) {
      return null;
    }

    return (
      <>
        <button
          type="button"
          onClick={() => {
            if (isInstallable) {
              void install();
            } else {
              setShowGuide(true);
            }
          }}
          className="inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-xl bg-teal-700 px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-teal-800 active:scale-95 dark:bg-teal-600 dark:hover:bg-teal-500"
          title="Install Chatex App"
        >
          <Download className="h-3.5 w-3.5" />
          <span className="hidden xs:inline sm:inline">Install</span>
        </button>

        {showGuide && <InstallGuideModal isIOS={isIOS} onClose={() => setShowGuide(false)} />}
      </>
    );
  }

  // Settings card variant — always visible unless already installed (where it confirms status)
  if (isInstalled) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50/70 px-4 py-3 dark:border-teal-900/60 dark:bg-teal-950/30">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white dark:bg-teal-600">
            <Check className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-semibold text-teal-900 dark:text-teal-100">
              Chatex App Installed
            </p>
            <p className="text-xs text-teal-700/80 dark:text-teal-300/80">
              Running in standalone app mode with offline support.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700/80 dark:bg-slate-900/60">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-700/10 text-teal-700 dark:bg-teal-500/15 dark:text-teal-400">
            <Smartphone className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Install Chatex App
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isInstallable
                ? 'Download to your home screen for quick full-screen access.'
                : isIOS
                  ? 'Add Chatex to your iPhone or iPad home screen.'
                  : 'Install directly from your browser for an app-like experience.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            if (isInstallable) {
              void install();
            } else {
              setShowGuide(true);
            }
          }}
          className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
        >
          <Download className="h-3.5 w-3.5" />
          {isInstallable ? 'Install App' : isIOS ? 'Install on iOS' : 'How to Install'}
        </button>
      </div>

      {showGuide && <InstallGuideModal isIOS={isIOS} onClose={() => setShowGuide(false)} />}
    </>
  );
}

function InstallGuideModal({ isIOS, onClose }: { isIOS: boolean; onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-guide-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-[#121821]"
      >
        <div className="flex items-start justify-between gap-2">
          <h3
            id="pwa-guide-title"
            className="font-display text-base font-semibold text-slate-900 dark:text-slate-100"
          >
            {isIOS ? 'Install Chatex on iPhone / iPad' : 'Install Chatex App'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            aria-label="Close install instructions"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {isIOS ? (
          <ol className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300">
            <li className="flex items-start gap-2">
              <span className="font-semibold text-teal-700 dark:text-teal-400">1.</span>
              <span>
                Tap the <Share className="mx-0.5 inline h-3.5 w-3.5" /> <strong>Share</strong> button in Safari&apos;s toolbar.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-semibold text-teal-700 dark:text-teal-400">2.</span>
              <span>
                Scroll down and tap <strong>Add to Home Screen</strong>.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-semibold text-teal-700 dark:text-teal-400">3.</span>
              <span>
                Tap <strong>Add</strong> to launch Chatex like a native app.
              </span>
            </li>
          </ol>
        ) : (
          <ol className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300">
            <li className="flex items-start gap-2">
              <span className="font-semibold text-teal-700 dark:text-teal-400">1.</span>
              <span>Open this app directly in Chrome, Edge, or Brave (outside embedded preview).</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-semibold text-teal-700 dark:text-teal-400">2.</span>
              <span>
                Tap the browser menu (<strong>⋮</strong>) or the install icon in the address bar.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-semibold text-teal-700 dark:text-teal-400">3.</span>
              <span>
                Choose <strong>Install app</strong> / <strong>Add to Home screen</strong>.
              </span>
            </li>
          </ol>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-4 min-h-[42px] w-full rounded-xl bg-teal-700 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
        >
          Got it
        </button>
      </div>
    </div>
  );
}
