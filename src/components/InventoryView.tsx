import React from 'react';
import {AlertTriangle, CheckCircle2, PackagePlus, XCircle} from 'lucide-react';
import {Medication} from '../types/medication';
import {calculateDaysRemaining, getStockStatus} from '../utils/schedule';
import {MedicationImage} from './MedicationImage';

interface InventoryViewProps {
  medications: Medication[];
  onOpenRestock: (med: Medication) => void;
}

export const InventoryView: React.FC<InventoryViewProps> = ({medications, onOpenRestock}) => {
  const sorted = [...medications].sort((a, b) => {
    const rank = {empty: 0, low: 1, ok: 2};
    const diff = rank[getStockStatus(a)] - rank[getStockStatus(b)];
    if (diff !== 0) return diff;
    return calculateDaysRemaining(a) - calculateDaysRemaining(b);
  });

  const needsRestockCount = sorted.filter((m) => getStockStatus(m) !== 'ok').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Control de inventario</h2>
          <p className="text-sm text-slate-400">
            Supervisa cuántas unidades tienes disponibles y recibe alertas antes de quedarte sin medicina.
          </p>
        </div>
        <div className="text-xs font-medium text-slate-300">
          {needsRestockCount > 0 ? (
            <span className="inline-flex items-center gap-1.5 text-amber-300">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              {needsRestockCount} {needsRestockCount === 1 ? 'medicamento por reponer' : 'medicamentos por reponer'}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-teal-300">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Todo el inventario en rango seguro
            </span>
          )}
        </div>
      </div>

      {sorted.length === 0 ? (
        <div className="rounded-3xl border border-slate-800 bg-[#111827] p-8 text-center text-sm text-slate-400">
          Agrega tus medicamentos para comenzar a controlar las unidades disponibles.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {sorted.map((med) => {
            const status = getStockStatus(med);
            const daysLeft = calculateDaysRemaining(med);
            const barBase = Math.max(med.lowStockThreshold * 3, med.stockCount, 10);
            const pct = Math.min(100, Math.round((med.stockCount / barBase) * 100));

            return (
              <div
                key={med.id}
                className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-800 bg-[#111827] p-5"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="h-14 w-16 rounded-2xl border border-slate-700/70 overflow-hidden shrink-0">
                      <MedicationImage src={med.photoUrl} alt={med.name} className="h-full w-full" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-lg font-bold text-white truncate">
                        {med.name}
                      </h3>
                      <p className="text-xs text-slate-400">
                        {med.alarmTimes.length} {med.alarmTimes.length === 1 ? 'toma' : 'tomas'}/día ·{' '}
                        {med.doseAmount} {med.unit} por toma
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p
                      className={`font-mono-tabular text-2xl font-bold ${
                        status === 'empty'
                          ? 'text-rose-300'
                          : status === 'low'
                          ? 'text-amber-300'
                          : 'text-white'
                      }`}
                    >
                      {med.stockCount}
                    </p>
                    <p className="text-xs text-slate-400">{med.unit}</p>
                  </div>
                </div>

                {/* Progress bar + threshold */}
                <div className="space-y-2">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        status === 'empty'
                          ? 'bg-rose-400'
                          : status === 'low'
                          ? 'bg-amber-400'
                          : 'bg-teal-400'
                      }`}
                      style={{width: `${pct}%`}}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span
                      className={`inline-flex items-center gap-1.5 font-medium ${
                        status === 'empty'
                          ? 'text-rose-300'
                          : status === 'low'
                          ? 'text-amber-300'
                          : 'text-teal-300'
                      }`}
                    >
                      {status === 'empty' && <XCircle className="h-3.5 w-3.5" aria-hidden="true" />}
                      {status === 'low' && <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />}
                      {status === 'ok' && <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
                      {status === 'empty'
                        ? 'Agotado · Comprar hoy'
                        : status === 'low'
                        ? `Por agotarse (alerta en ${med.lowStockThreshold})`
                        : `Reserva suficiente (aviso en ${med.lowStockThreshold})`}
                    </span>
                    <span className="font-mono-tabular text-slate-400">
                      ~{daysLeft} {daysLeft === 1 ? 'día' : 'días'} restantes
                    </span>
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => onOpenRestock(med)}
                    className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                      status === 'ok'
                        ? 'border border-slate-700/80 bg-slate-800/70 text-slate-200 hover:bg-slate-800'
                        : 'bg-amber-400 text-slate-950 font-bold hover:bg-amber-300'
                    }`}
                  >
                    <PackagePlus className="h-4 w-4" aria-hidden="true" />
                    <span>Reponer compra</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
