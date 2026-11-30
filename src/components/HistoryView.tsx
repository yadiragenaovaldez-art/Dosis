import React from 'react';
import {Check, Clock, Trash2, X} from 'lucide-react';
import {DoseLog} from '../types/medication';
import {MedicationImage} from './MedicationImage';

interface HistoryViewProps {
  logs: DoseLog[];
  onClearHistory: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({logs, onClearHistory}) => {
  const sorted = [...logs].sort(
    (a, b) => new Date(b.actedAt).getTime() - new Date(a.actedAt).getTime()
  );

  const takenTotal = sorted.filter((l) => l.status === 'taken').length;
  const skippedTotal = sorted.filter((l) => l.status === 'skipped').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Historial de tomas</h2>
          <p className="text-sm text-slate-400">
            Registro cronológico de tus medicamentos confirmados y omitidos.
          </p>
        </div>

        {sorted.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-700/80 bg-[#111827] px-3.5 py-2 text-xs font-medium text-slate-300 hover:text-rose-300 hover:border-rose-500/30 transition self-start sm:self-auto"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>Limpiar registro</span>
          </button>
        )}
      </div>

      {/* Summary Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-800 bg-[#111827] p-4">
          <p className="text-xs text-slate-400">Tomas confirmadas</p>
          <p className="mt-1 font-mono-tabular text-2xl font-bold text-teal-300">{takenTotal}</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#111827] p-4">
          <p className="text-xs text-slate-400">Tomas omitidas</p>
          <p className="mt-1 font-mono-tabular text-2xl font-bold text-slate-300">{skippedTotal}</p>
        </div>
        <div className="col-span-2 sm:col-span-1 rounded-2xl border border-slate-800 bg-[#111827] p-4">
          <p className="text-xs text-slate-400">Total registrado</p>
          <p className="mt-1 font-mono-tabular text-2xl font-bold text-white">{sorted.length}</p>
        </div>
      </div>

      {sorted.length === 0 ? (
        <div className="rounded-3xl border border-slate-800 bg-[#111827] p-10 text-center text-sm text-slate-400">
          Todavía no hay tomas registradas. Cuando confirmes una alarma, aparecerá aquí con su fecha y hora exacta.
        </div>
      ) : (
        <div className="rounded-3xl border border-slate-800 bg-[#111827] divide-y divide-slate-800/80 overflow-hidden">
          {sorted.map((log) => {
            const actedDate = new Date(log.actedAt);
            const actedTime = actedDate.toLocaleTimeString('es-ES', {
              hour: '2-digit',
              minute: '2-digit',
            });
            const actedDay = actedDate.toLocaleDateString('es-ES', {
              day: 'numeric',
              month: 'short',
            });

            return (
              <div
                key={log.id}
                className="flex items-center justify-between gap-4 p-4 sm:px-6"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="h-12 w-14 rounded-xl border border-slate-700/70 overflow-hidden shrink-0">
                    <MedicationImage
                      src={log.photoUrl}
                      alt={log.medicationName}
                      className="h-full w-full"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="font-display text-sm sm:text-base font-bold text-white truncate">
                      {log.medicationName}
                    </p>
                    <p className="text-xs text-slate-400">
                      {log.dosageLabel} · Programada {log.scheduledTime}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  {log.status === 'taken' && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-300">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Tomada
                    </span>
                  )}
                  {log.status === 'skipped' && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400">
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      Omitida
                    </span>
                  )}
                  {log.status === 'snoozed' && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-300">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      Pospuesta
                    </span>
                  )}
                  <p className="font-mono-tabular text-[11px] text-slate-500 mt-0.5">
                    {actedDay} · {actedTime}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
