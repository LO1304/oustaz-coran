"use client";

import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export default function PwaRegister() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  if (!deferredPrompt || dismissed) return null;

  const handleInstall = async () => {
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setDeferredPrompt(null);
    }
  };

  return (
    <div className="animate-pop fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white shadow-lg">
      <button
        type="button"
        onClick={handleInstall}
        className="inline-flex items-center gap-1.5 cursor-pointer"
      >
        <Download className="h-4 w-4" />
        Installer l&apos;application
      </button>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="rounded-full p-0.5 text-emerald-200 hover:text-white cursor-pointer"
        aria-label="Fermer"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
