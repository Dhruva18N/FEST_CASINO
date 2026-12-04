import { useState } from 'react';
import { Sparkles } from 'lucide-react';

interface CasinoImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function CasinoImage({ src, alt, className = '', fallbackLabel }: CasinoImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#151020] via-[#1C1430] to-[#080810] text-[#F5C451]/80 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Sparkles className="w-8 h-8 mb-2 opacity-70" />
        <span className="font-display text-sm tracking-wider text-slate-300">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
