import { useEffect, useState } from 'react';
import { Package } from 'lucide-react';

export function BrandCrest({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <div
      className={`${className} rounded-lg bg-white p-1 flex items-center justify-center shrink-0 shadow-sm border border-white/20 overflow-hidden`}
    >
      <img
        src="/assets/aistudio/image_74ec790e.png"
        alt="VinSchool Marketplace Logo"
        referrerPolicy="no-referrer"
        className="w-full h-full object-contain"
      />
    </div>
  );
}

export function ProductImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
}: {
  src?: string | null;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-blue-50 to-slate-200 dark:from-[#0F203D] dark:via-[#091428] dark:to-[#162C52] text-slate-400 dark:text-slate-400 p-4 text-center">
        <Package className="w-8 h-8 mb-2 stroke-[1.5]" />
        <span className="text-xs font-medium line-clamp-2 max-w-[160px] text-slate-500 dark:text-slate-300">{alt}</span>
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
