'use client';

import Image from 'next/image';
import { useState } from 'react';
import { cn } from '@/lib/utils';

interface StockLogoProps {
  symbol: string;
  logo?: string;
  size: number;
}

/** The company's logo, or the first letter of its symbol when there isn't one. */
export default function StockLogo({ symbol, logo, size }: StockLogoProps) {
  const [failedLogo, setFailedLogo] = useState<string>();
  const style = { width: size, height: size };

  if (!logo || logo === failedLogo) {
    return (
      <span className={cn('stock-logo', size < 24 ? 'text-[9px]' : 'text-xs')} style={style} aria-hidden="true">
        {symbol[0]}
      </span>
    );
  }

  return (
    <Image
      src={logo}
      alt=""
      width={size}
      height={size}
      className="stock-logo"
      style={style}
      onError={() => setFailedLogo(logo)}
    />
  );
}
