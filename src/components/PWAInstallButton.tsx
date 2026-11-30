import React, {useState} from 'react';
import {Download, Share, Smartphone, X} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-teal-500/35 bg-teal-500/12 px-3.5 py-2 text-xs font-semibold text-teal-300 transition hover:bg-teal-500/20 focus-visible:outline-2 focus-visible:outline-teal-400 whitespace-nowrap shrink-0"
      >
        <Download className="h-4 w-4" aria-hidden="true" />
        <span>Instalar app</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-800/70 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-teal-400 whitespace-nowrap shrink-0"
        >
          <Smartphone className="h-4 w-4 text-teal-400" aria-hidden="true" />
          <span>Instalar en iPhone</span>
        </button>

        {showGuide && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
          >
            <div className="w-full max-w-sm rounded-3xl border border-slate-700/70 bg-[#111827] p-6 shadow-2xl">
              <div className="flex items-start justify-between gap-4">
                <h3 id="ios-install-title" className="font-display text-lg font-semibold text-slate-100">
                  Instalar Dosis en tu iPhone
                </h3>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                  aria-label="Cerrar instrucciones"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <ol className="mt-4 space-y-3 text-sm leading-relaxed text-slate-300">
                <li className="flex items-start gap-3">
                  <span className="font-mono-tabular text-xs font-semibold text-teal-400 pt-0.5">01.</span>
                  <span>
                    Toca el botón <strong className="text-white inline-flex items-center gap-1">Compartir <Share className="h-3.5 w-3.5 inline text-teal-400" /></strong> en la barra inferior de Safari.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="font-mono-tabular text-xs font-semibold text-teal-400 pt-0.5">02.</span>
                  <span>
                    Desliza hacia abajo y selecciona <strong className="text-white">Agregar a inicio</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="font-mono-tabular text-xs font-semibold text-teal-400 pt-0.5">03.</span>
                  <span>Confirma con <strong className="text-white">Agregar</strong> para abrirla como aplicación independiente.</span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="mt-6 w-full min-h-[44px] rounded-xl bg-teal-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-teal-400"
              >
                Entendido
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
