'use client';

import React, { useId } from 'react';
import { useApp } from '@/components/providers/AppProviders';
import { cn } from '@/lib/utils';

export interface BrandMarkProps {
  size?: number;
  primaryColor?: string;
  secondaryColor?: string;
  accentColor?: string;
  monochrome?: 'white' | 'dark' | null;
  className?: string;
}

export function BrandMarkSvg({
  size = 38,
  primaryColor = '#4F46E5',
  secondaryColor = '#0891B2',
  accentColor = '#F59E0B',
  monochrome = null,
  className,
}: BrandMarkProps) {
  const uid = useId().replace(/:/g, '');
  const bgId = `es-bg-${uid}`;
  const sparkId = `es-spark-${uid}`;

  const isMono = monochrome !== null;
  const monoFill = monochrome === 'white' ? '#FFFFFF' : '#0F172A';
  const monoBg = monochrome === 'white' ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.08)';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      {!isMono && (
        <defs>
          <linearGradient id={bgId} x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#3730A3" />
            <stop offset="52%" stopColor={primaryColor} />
            <stop offset="100%" stopColor={secondaryColor} />
          </linearGradient>
          <linearGradient id={sparkId} x1="32" y1="13" x2="32" y2="35" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FEF3C7" />
            <stop offset="55%" stopColor={accentColor} />
            <stop offset="100%" stopColor="#EA580C" />
          </linearGradient>
        </defs>
      )}

      {/* Rounded Squircle Emblem Container */}
      <rect x="2" y="2" width="60" height="60" rx="16" fill={isMono ? monoBg : `url(#${bgId})`} />
      <rect
        x="2.75"
        y="2.75"
        width="58.5"
        height="58.5"
        rx="15.25"
        stroke={isMono ? monoFill : '#FFFFFF'}
        strokeOpacity={isMono ? 0.28 : 0.2}
        strokeWidth="1.5"
      />

      {/* Left Book Wing */}
      <path
        d="M13 21.5C13 19.6 14.7 18.2 16.5 18.6C21.8 19.7 26.8 22.4 30.2 26.5V46.2C26.4 43.3 21.1 41.8 15.6 41.5C14.1 41.4 13 40.2 13 38.7V21.5Z"
        fill={isMono ? monoFill : '#FFFFFF'}
        fillOpacity="0.96"
      />
      {/* Right Book Wing */}
      <path
        d="M51 21.5C51 19.6 49.3 18.2 47.5 18.6C42.2 19.7 37.2 22.4 33.8 26.5V46.2C37.6 43.3 42.9 41.8 48.4 41.5C49.9 41.4 51 40.2 51 38.7V21.5Z"
        fill={isMono ? monoFill : '#CFFAFE'}
        fillOpacity={isMono ? 0.8 : 0.96}
      />
      {/* Horizon Arc */}
      <path
        d="M16 45.4C22.4 45.8 27.6 47.5 32 50.6C36.4 47.5 41.6 45.8 48 45.4"
        stroke={isMono ? monoFill : '#67E8F9'}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeOpacity="0.85"
      />
      {/* 4-Point AI Sparkle Star */}
      <path
        d="M32 13.5C32.9 20.1 35.4 22.6 42 23.5C35.4 24.4 32.9 26.9 32 33.5C31.1 26.9 28.6 24.4 22 23.5C28.6 22.6 31.1 20.1 32 13.5Z"
        fill={isMono ? monoFill : `url(#${sparkId})`}
      />
      {!isMono && <circle cx="32" cy="23.5" r="2.1" fill="#FFFBEB" />}
    </svg>
  );
}

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showDomain?: boolean;
  showSparkle?: boolean;
  override?: {
    brandName?: string;
    domain?: string;
    logoUrl?: string;
    primaryColor?: string;
    secondaryColor?: string;
    accentColor?: string;
  };
  className?: string;
}

const SIZE_MAP = {
  sm: { icon: 32, text: 'text-base', domain: 'text-[10px]' },
  md: { icon: 38, text: 'text-lg', domain: 'text-[10px]' },
  lg: { icon: 44, text: 'text-xl', domain: 'text-xs' },
};

export function BrandLogo({
  size = 'md',
  showDomain = false,
  showSparkle = true,
  override,
  className,
}: BrandLogoProps) {
  const { branding } = useApp();
  const brandName = override?.brandName ?? branding.brandName;
  const domain = override?.domain ?? branding.domain;
  const logoUrl = override?.logoUrl ?? branding.logoUrl;
  const primaryColor = override?.primaryColor ?? branding.primaryColor;
  const secondaryColor = override?.secondaryColor ?? branding.secondaryColor;
  const accentColor = override?.accentColor ?? branding.accentColor;

  const dims = SIZE_MAP[size];
  const isDefaultEduSpace = brandName.toLowerCase() === 'eduspace';

  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={logoUrl}
          alt={brandName}
          width={dims.icon}
          height={dims.icon}
          className="rounded-xl object-contain shadow-xs"
          style={{ width: dims.icon, height: dims.icon }}
        />
      ) : (
        <BrandMarkSvg
          size={dims.icon}
          primaryColor={primaryColor}
          secondaryColor={secondaryColor}
          accentColor={accentColor}
          className="shadow-[0_3px_12px_rgba(79,70,229,0.28)] transition-transform duration-150 group-hover:scale-105 rounded-2xl"
        />
      )}

      <span className="leading-tight text-left">
        <span className={cn('inline-flex items-start font-display font-extrabold tracking-tight text-ink', dims.text)}>
          {isDefaultEduSpace ? (
            <>
              <span>Edu</span>
              <span
                className="bg-clip-text text-transparent"
                style={{
                  backgroundImage: `linear-gradient(120deg, ${primaryColor}, ${secondaryColor})`,
                }}
              >
                Space
              </span>
            </>
          ) : (
            <span>{brandName}</span>
          )}
          {showSparkle && (
            <svg width="10" height="10" viewBox="0 0 16 16" fill="none" className="ml-0.5 mt-0.5 shrink-0" aria-hidden="true">
              <path
                d="M8 0.5C8.8 5.2 10.8 7.2 15.5 8C10.8 8.8 8.8 10.8 8 15.5C7.2 10.8 5.2 8.8 0.5 8C5.2 7.2 7.2 5.2 8 0.5Z"
                fill={accentColor}
              />
            </svg>
          )}
        </span>
        {showDomain && (
          <span className={cn('block font-medium text-muted', dims.domain)}>{domain}</span>
        )}
      </span>
    </span>
  );
}
