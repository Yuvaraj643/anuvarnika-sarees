import React, { useState, useEffect, useRef } from 'react';
import { resolveAssetUrl } from '../lib/api.js';

interface SmartImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src?: string | null;
  alt: string;
  priority?: boolean;
  fallbackSrc?: string;
  wrapperClassName?: string;
}

const DEFAULT_FALLBACK =
  'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80';

/**
 * Fast, progressive image component with:
 * - Instant ivory/gold shimmer skeleton loader while fetching
 * - Smooth GPU-composited opacity fade-in on load
 * - fetchPriority="high" + eager loading for above-the-fold hero images
 * - Automatic R2 CDN URL resolution via resolveAssetUrl
 */
export const SmartImage: React.FC<SmartImageProps> = ({
  src,
  alt,
  priority = false,
  fallbackSrc = DEFAULT_FALLBACK,
  className = '',
  wrapperClassName = 'w-full h-full',
  ...rest
}) => {
  const resolvedSrc = resolveAssetUrl(src) || fallbackSrc;
  const [imgSrc, setImgSrc] = useState<string>(resolvedSrc);
  const [isLoaded, setIsLoaded] = useState<boolean>(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    setImgSrc(resolvedSrc);
    if (imgRef.current?.complete && imgRef.current?.naturalWidth > 0) {
      setIsLoaded(true);
    } else {
      setIsLoaded(false);
    }
  }, [resolvedSrc]);

  return (
    <div className={`relative overflow-hidden bg-canvas ${wrapperClassName}`}>
      {/* Shimmer Skeleton Loader while image is loading */}
      {!isLoaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#F3E9D8] via-[#FAF5EB] to-[#F3E9D8] animate-pulse flex items-center justify-center"
        >
          <div className="w-7 h-7 rounded-full border-2 border-accent/30 border-t-primary animate-spin" />
        </div>
      )}

      <img
        ref={imgRef}
        src={imgSrc}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        {...(priority ? { fetchPriority: 'high' as any } : {})}
        onLoad={() => setIsLoaded(true)}
        onError={() => {
          if (imgSrc !== fallbackSrc) {
            setImgSrc(fallbackSrc);
          } else {
            setIsLoaded(true);
          }
        }}
        className={`transition-opacity duration-300 ease-out ${
          isLoaded ? 'opacity-100' : 'opacity-0'
        } ${className}`}
        {...rest}
      />
    </div>
  );
};
