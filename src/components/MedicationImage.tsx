import React, {useState} from 'react';
import {Pill} from 'lucide-react';

interface MedicationImageProps {
  src?: string;
  alt: string;
  className?: string;
  overlayGradient?: boolean;
}

export const MedicationImage: React.FC<MedicationImageProps> = ({
  src,
  alt,
  className = '',
  overlayGradient = false,
}) => {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-slate-800 via-[#111827] to-teal-950/60 text-teal-300 ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-teal-500/25 bg-teal-500/10">
          <Pill className="h-6 w-6 text-teal-400" aria-hidden="true" />
        </div>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-slate-900 ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className="h-full w-full object-cover"
      />
      {overlayGradient && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090D16]/85 via-[#090D16]/20 to-transparent"
        />
      )}
    </div>
  );
};
