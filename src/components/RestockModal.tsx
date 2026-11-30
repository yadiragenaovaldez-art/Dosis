import React, {useState} from 'react';
import {PackagePlus, X} from 'lucide-react';
import {motion} from 'motion/react';
import {Medication} from '../types/medication';

interface RestockModalProps {
  medication: Medication;
  onConfirmRestock: (medId: string, addedAmount: number) => void;
  onClose: () => void;
}

export const RestockModal: React.FC<RestockModalProps> = ({
  medication,
  onConfirmRestock,
  onClose,
}) => {
  const [amount, setAmount] = useState<number>(30);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0) return;
    onConfirmRestock(medication.id, amount);
  };

  return (
    <motion.div
      initial={{opacity: 0}}
      animate={{opacity: 1}}
      exit={{opacity: 0}}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="restock-title"
    >
      <motion.div
        initial={{opacity: 0, y: 20}}
        animate={{opacity: 1, y: 0}}
        exit={{opacity: 0, y: 20}}
        transition={{duration: 0.22, ease: [0.16, 1, 0.3, 1]}}
        className="w-full max-w-md rounded-t-3xl sm:rounded-3xl border border-slate-700/70 bg-[#111827] p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-teal-500/30 bg-teal-500/12 text-teal-300">
              <PackagePlus className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h3 id="restock-title" className="font-display text-lg font-bold text-white">
                Reponer inventario
              </h3>
              <p className="text-xs text-slate-400">{medication.name}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="flex items-center justify-between text-sm text-slate-300 border-b border-slate-800 pb-3">
            <span>Stock actual</span>
            <span className="font-mono-tabular font-semibold text-white">
              {medication.stockCount} {medication.unit}
            </span>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-400 mb-2">
              Sumar compra rápida
            </span>
            <div className="grid grid-cols-4 gap-2">
              {[10, 20, 30, 60].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmount(preset)}
                  className={`min-h-[44px] rounded-xl border font-mono-tabular text-sm font-semibold transition ${
                    amount === preset
                      ? 'border-teal-400 bg-teal-500/20 text-teal-200'
                      : 'border-slate-700/80 bg-[#090D16] text-slate-300 hover:border-slate-600'
                  }`}
                >
                  +{preset}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="restock-amount" className="block text-xs font-medium text-slate-400 mb-1.5">
              Cantidad comprada ({medication.unit})
            </label>
            <input
              id="restock-amount"
              type="number"
              min="1"
              step="1"
              value={amount}
              onChange={(e) => setAmount(Math.max(1, Number(e.target.value)))}
              className="font-mono-tabular w-full min-h-[44px] rounded-xl border border-slate-700/80 bg-[#090D16] px-3.5 py-2.5 text-base font-semibold text-white focus:border-teal-400 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between text-sm text-slate-300 pt-1">
            <span>Nuevo total disponible</span>
            <span className="font-mono-tabular text-base font-bold text-teal-300">
              {medication.stockCount + amount} {medication.unit}
            </span>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[44px] rounded-xl border border-slate-700 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 min-h-[44px] rounded-xl bg-teal-400 py-2.5 text-sm font-bold text-slate-950 hover:bg-teal-300 transition"
            >
              Confirmar reposición
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
};
