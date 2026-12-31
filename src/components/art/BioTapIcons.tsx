"use client";

// Wallacea — Bespoke Editorial Natural-History Iconography & Vector Art Library
// Direction B: Modern Field Atlas (#00000f space, #111917 slate, #f0b35a brass, #4ade80 emerald, #f5f0e6 ivory)

import * as React from "react";

export interface BioTapIconProps extends React.SVGProps<SVGSVGElement> {
  size?: number | string;
  title?: string;
}

export type PracticePackId =
  | "island-endemics"
  | "wallacea-australasia"
  | "alpine-polar"
  | "rainforest-canopy"
  | "desert-rain-shadow"
  | "birdsong-masters"
  | "earth-forces"
  | "migration-flyways"
  | "gondwana-relics";

export type EarthForceDriverId =
  | "cold-current"
  | "rain-shadow"
  | "deep-trench"
  | "gondwana-relic"
  | "sky-island"
  | "arid-belt"
  | "equatorial-belt"
  | "polar-ice"
  | "temperate-boreal";

export type NaturalistRankId =
  | "trail-scribe"
  | "ridge-scout"
  | "habitat-reader"
  | "biome-cartographer"
  | "chief-naturalist";

export type FieldGuideRuleNumber = 1 | 2 | 3;

export function BioTapMark({ size = 32, title, className, ...props }: BioTapIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      width={size} height={size}
      fill="none"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={className}
      {...props}
    >
      {title ? <title>{title}</title> : null}
      <circle cx="16" cy="16" r="15.4" fill="#00000F" />
      <circle cx="16" cy="16" r="13.62" stroke="#E5B35C" strokeWidth="1.02" />
      <path d="M7.35 9.05C7.46 9.00 8.67 8.56 8.85 8.55C9.03 8.54 10.37 8.79 10.55 8.85C10.73 8.91 11.92 9.45 12.05 9.55C12.18 9.65 12.83 10.56 12.85 10.70C12.87 10.84 12.33 11.89 12.35 12.05C12.37 12.21 13.14 13.37 13.15 13.55C13.16 13.73 12.61 14.98 12.55 15.15C12.49 15.32 12.16 16.41 12.05 16.55C11.94 16.69 10.74 17.61 10.55 17.70C10.36 17.79 8.90 18.06 8.70 18.05C8.50 18.04 7.11 17.56 6.95 17.45C6.79 17.34 5.98 16.31 5.95 16.15C5.92 15.99 6.46 14.73 6.45 14.55C6.44 14.37 5.84 13.13 5.85 12.95C5.86 12.77 6.53 11.51 6.55 11.35C6.57 11.19 6.23 10.16 6.25 10.05C6.27 9.94 6.79 9.41 6.85 9.35C6.91 9.29 7.24 9.10 7.35 9.05Z" fill="#C98832" stroke="#E5B35C" strokeWidth="0.62" strokeLinejoin="round" />
      <path d="M22.85 8.55C22.92 8.49 23.45 8.16 23.55 8.15C23.65 8.14 24.44 8.39 24.55 8.45C24.66 8.51 25.29 9.05 25.35 9.15C25.41 9.25 25.59 9.97 25.55 10.05C25.51 10.13 24.86 10.51 24.75 10.55C24.64 10.59 23.84 10.69 23.75 10.75C23.66 10.81 23.27 11.45 23.25 11.55C23.23 11.65 23.38 12.37 23.45 12.45C23.52 12.53 24.32 12.89 24.45 12.95C24.58 13.01 25.50 13.38 25.65 13.45C25.80 13.52 26.89 14.06 26.95 14.15C27.01 14.24 26.79 14.89 26.70 14.95C26.61 15.01 25.60 15.13 25.45 15.15C25.30 15.17 24.37 15.30 24.25 15.35C24.13 15.40 23.44 15.87 23.45 15.95C23.46 16.03 24.24 16.56 24.35 16.65C24.46 16.74 25.25 17.34 25.35 17.45C25.45 17.56 26.04 18.35 26.05 18.45C26.06 18.55 25.55 19.13 25.45 19.15C25.35 19.17 24.47 18.90 24.35 18.85C24.23 18.80 23.55 18.30 23.45 18.25C23.35 18.20 22.81 17.91 22.75 17.95C22.69 17.99 22.49 18.82 22.45 18.95C22.41 19.08 22.12 20.00 22.05 20.15C21.98 20.30 21.44 21.40 21.35 21.45C21.26 21.50 20.59 21.15 20.55 21.05C20.51 20.95 20.72 20.00 20.75 19.85C20.78 19.70 21.05 18.71 21.05 18.55C21.05 18.39 20.73 17.41 20.70 17.25C20.67 17.09 20.54 16.02 20.55 15.85C20.56 15.68 20.81 14.62 20.85 14.45C20.89 14.28 21.11 13.22 21.15 13.05C21.19 12.88 21.50 11.72 21.55 11.55C21.60 11.38 22.00 10.29 22.05 10.15C22.10 10.01 22.40 9.25 22.45 9.15C22.50 9.05 22.78 8.61 22.85 8.55Z" fill="#1F8A52" stroke="#4CD68A" strokeWidth="0.62" strokeLinejoin="round" />
      <ellipse cx="5.15" cy="16.55" rx="0.48" ry="0.30" fill="#C98832" stroke="#E5B35C" strokeWidth="0.36" />
      <circle cx="27.15" cy="11.55" r="0.38" fill="#1F8A52" stroke="#4CD68A" strokeWidth="0.32" />
      <ellipse cx="26.55" cy="20.15" rx="0.44" ry="0.28" fill="#1F8A52" stroke="#4CD68A" strokeWidth="0.32" />
      <path d="M16.08 8.05c.16 1.7-.22 3.25-.06 4.95.18 1.85.52 3.55.22 5.4-.24 1.55-.06 3.1.2 4.65" stroke="#F0C36D" strokeWidth="0.68" strokeLinecap="round" strokeDasharray="1.05 0.95" />
    </svg>
  );
}

export function PackIslandEndemicsIcon({ size = 28, title, className, ...props }: BioTapIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 28 28"
      width={size} height={size}
      fill="none"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={className}
      {...props}
    >
      {title ? <title>{title}</title> : null}

      <path d="M4.5 21.5C6.8 18.2 9.4 11.4 11.8 8.6C12.3 8.0 13.3 8.0 13.8 8.6L15.2 10.2L16.7 8.4C17.2 7.8 18.2 7.9 18.7 8.6C20.5 11.4 22.3 17.8 24.2 21.5" fill="#f0b35a" fillOpacity="0.10" stroke="#f0b35a" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M11.6 13.4C13.1 14.3 15.0 14.2 16.6 13.2" stroke="#f0b35a" strokeWidth="1.1" strokeOpacity="0.6" strokeLinecap="round" />
      <path d="M6.2 6.8C7.7 5.3 9.4 5.5 10.2 6.9C11.1 5.6 12.8 5.4 14.2 6.7" stroke="#4ade80" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M11.2 21.3C11.5 18.3 13.8 16.8 16.5 17.4C18.5 17.9 19.6 19.5 19.6 21.3" fill="#4ade80" fillOpacity="0.22" stroke="#4ade80" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M19.7 20.1C20.7 19.7 21.5 19.9 21.9 20.6" stroke="#4ade80" strokeWidth="1.35" strokeLinecap="round" />
      <path d="M3.2 21.8C6.4 20.6 9.6 22.9 12.8 21.8C16.0 20.7 19.2 22.9 22.4 21.8C23.5 21.4 24.3 21.4 25.0 21.7" stroke="#f0b35a" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M6.5 24.5C9.5 23.7 12.5 25.3 15.5 24.5C18.0 23.8 20.2 24.7 21.8 24.5" stroke="#f0b35a" strokeWidth="1.15" strokeOpacity="0.55" strokeLinecap="round" />
    </svg>
  );
}

export function PackWallaceaIcon({ size = 28, title, className, ...props }: BioTapIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 28 28"
      width={size} height={size}
      fill="none"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={className}
      {...props}
    >
      {title ? <title>{title}</title> : null}

      <path d="M3.5 11.4C4.2 8.2 7.2 6.8 9.8 7.8C11.4 8.4 11.8 10.6 10.7 12.6C9.5 14.8 10.2 17.8 8.3 19.4C6.5 20.9 4.2 19.5 3.8 17.0C3.4 14.8 3.1 13.0 3.5 11.4Z" fill="#f0b35a" fillOpacity="0.14" stroke="#f0b35a" strokeWidth="1.55" strokeLinejoin="round" />
      <path d="M18.4 9.5C20.2 8.0 23.4 8.6 24.4 11.2C25.2 13.3 23.8 15.4 22.8 17.2C21.8 19.1 22.5 21.6 20.2 22.2C18.0 22.8 16.4 20.6 16.9 18.0C17.4 15.5 16.4 11.2 18.4 9.5Z" fill="#4ade80" fillOpacity="0.18" stroke="#4ade80" strokeWidth="1.55" strokeLinejoin="round" />
      <path d="M15.8 3.6C13.6 7.8 14.8 12.2 13.5 16.6C12.7 19.4 11.6 22.2 12.2 24.8" stroke="#f0b35a" strokeWidth="1.7" strokeLinecap="round" strokeDasharray="2.4 2.6" />
      <path d="M12.3 11.8H10.9M15.8 15.8H17.1" stroke="#f0b35a" strokeWidth="1.15" strokeOpacity="0.65" strokeLinecap="round" />
      <circle cx="7.2" cy="12.2" r="1.1" fill="#f0b35a" />
      <circle cx="20.6" cy="14.5" r="1.1" fill="#4ade80" />
    </svg>
  );
}

export function PackAlpinePolarIcon({ size = 28, title, className, ...props }: BioTapIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 28 28"
      width={size} height={size}
      fill="none"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={className}
      {...props}
    >
      {title ? <title>{title}</title> : null}

      <path d="M3.2 22.5L9.8 11.2L13.6 16.8L17.8 9.2L24.8 22.5H3.2Z" fill="#f0b35a" fillOpacity="0.11" stroke="#f0b35a" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M15.2 13.8L17.8 15.2L20.3 13.8" stroke="#f5f0e6" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" strokeOpacity="0.9" />
      <path d="M17.8 9.5L16.3 17.5M9.8 11.4L9.1 17.2" stroke="#f0b35a" strokeWidth="1.05" strokeOpacity="0.55" strokeLinecap="round" />
      <g stroke="#4ade80" strokeWidth="1.35" strokeLinecap="round">
        <path d="M10.5 3.6V8.6" />
        <path d="M8.3 4.9L12.7 7.3" />
        <path d="M12.7 4.9L8.3 7.3" />
      </g>
      <circle cx="10.5" cy="6.1" r="1.0" fill="#4ade80" />
      <path d="M5.5 22.5L7.0 19.6L8.5 22.5" stroke="#4ade80" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  );
}

export function PackRainforestIcon({ size = 28, title, className, ...props }: BioTapIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 28 28"
      width={size} height={size}
      fill="none"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={className}
      {...props}
    >
      {title ? <title>{title}</title> : null}

      <path d="M6.4 22.2C5.4 15.2 8.8 7.8 17.8 5.2C20.2 10.6 19.4 17.6 13.2 21.0C10.9 22.2 8.5 22.4 6.4 22.2Z" fill="#4ade80" fillOpacity="0.18" stroke="#4ade80" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M5.0 23.6C9.4 18.8 13.4 13.4 17.4 6.2" stroke="#f0b35a" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M9.7 18.2L7.3 15.4M12.2 14.8L9.6 11.8M14.3 11.4L17.4 12.1M11.6 16.0L15.4 16.5" stroke="#f0b35a" strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.85" />
      <path d="M21.8 15.4C21.8 15.4 24.4 19.0 24.4 20.8C24.4 22.3 23.2 23.5 21.8 23.5C20.4 23.5 19.2 22.3 19.2 20.8C19.2 19.0 21.8 15.4 21.8 15.4Z" fill="#f0b35a" fillOpacity="0.22" stroke="#f0b35a" strokeWidth="1.45" strokeLinejoin="round" />
    </svg>
  );
}

export function PackDesertRainShadowIcon({ size = 28, title, className, ...props }: BioTapIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 28 28"
      width={size} height={size}
      fill="none"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={className}
      {...props}
    >
      {title ? <title>{title}</title> : null}

      <path d="M4.2 11.2C3.3 11.2 2.8 10.4 3.0 9.5C3.2 8.7 4.0 8.2 4.8 8.3C5.3 7.1 6.6 6.4 7.9 6.8C9.0 7.1 9.7 8.1 9.7 9.2C10.5 9.3 11.0 10.0 10.8 10.7C10.7 11.1 10.3 11.2 9.8 11.2H4.2Z" fill="#4ade80" fillOpacity="0.18" stroke="#4ade80" strokeWidth="1.35" strokeLinejoin="round" />
      <path d="M5.4 13.4L4.7 15.2M8.1 13.4L7.4 15.2" stroke="#4ade80" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M7.0 22.4L13.5 9.6L19.4 22.4" fill="#f0b35a" fillOpacity="0.10" stroke="#f0b35a" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="21.5" cy="8.2" r="2.1" stroke="#f0b35a" strokeWidth="1.45" />
      <path d="M21.5 4.4V5.1M24.8 8.2H25.5M23.8 5.9L24.3 5.4" stroke="#f0b35a" strokeWidth="1.15" strokeLinecap="round" strokeOpacity="0.75" />
      <path d="M13.8 22.4C16.2 19.0 19.4 17.6 22.0 18.8C23.5 19.5 24.4 20.8 25.0 22.4H3.4" stroke="#f0b35a" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M18.6 18.4C19.8 19.7 20.4 21.0 20.8 22.3" stroke="#f0b35a" strokeWidth="1.1" strokeOpacity="0.55" strokeLinecap="round" />
    </svg>
  );
}

export function PackBirdsongIcon({ size = 28, title, className, ...props }: BioTapIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 28 28"
      width={size} height={size}
      fill="none"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={className}
      {...props}
    >
      {title ? <title>{title}</title> : null}

      <path d="M3.5 23.0C8.4 21.6 14.5 20.8 23.5 21.2" stroke="#4ade80" strokeWidth="1.45" strokeLinecap="round" />
      <path d="M6.2 19.6L9.8 17.6C10.5 13.8 13.0 10.2 16.5 9.2C17.8 8.8 19.0 9.4 19.4 10.5L21.5 10.0L19.6 11.9C19.6 14.8 17.4 18.0 13.6 18.9L10.4 19.6L6.2 19.6Z" fill="#f0b35a" fillOpacity="0.16" stroke="#f0b35a" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M12.2 16.4C14.1 15.8 15.9 14.4 16.8 12.6" stroke="#f0b35a" strokeWidth="1.15" strokeLinecap="round" strokeOpacity="0.75" />
      <circle cx="17.5" cy="10.9" r="0.8" fill="#f0b35a" />
      <path d="M21.2 7.2C22.4 7.8 23.1 9.0 23.1 10.4" stroke="#4ade80" strokeWidth="1.45" strokeLinecap="round" />
      <path d="M22.8 4.8C24.8 5.9 25.9 8.1 25.8 10.8" stroke="#4ade80" strokeWidth="1.35" strokeLinecap="round" strokeOpacity="0.8" />
    </svg>
  );
}

export function PackEarthForcesIcon({ size = 28, title, className, ...props }: BioTapIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 28 28"
      width={size} height={size}
      fill="none"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={className}
      {...props}
    >
      {title ? <title>{title}</title> : null}

      <circle cx="14" cy="14" r="10.2" stroke="#f0b35a" strokeWidth="1.55" fill="#f0b35a" fillOpacity="0.06" />
      <ellipse cx="14" cy="14" rx="4.8" ry="10.1" stroke="#f0b35a" strokeWidth="1.05" strokeOpacity="0.48" />
      <path d="M5.6 11.4C8.4 8.2 13.8 7.8 18.2 10.0C19.8 10.8 20.9 11.8 21.8 12.9" stroke="#4ade80" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M19.3 13.1L22.1 13.2L21.5 10.4" stroke="#4ade80" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5.4 17.8L9.6 15.8L12.8 18.2L17.2 15.2L22.5 17.4" stroke="#f0b35a" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14 2.2V3.8M14 24.2V25.8" stroke="#f0b35a" strokeWidth="1.35" strokeLinecap="round" />
    </svg>
  );
}

export function PackMigrationFlywaysIcon({ size = 28, title, className, ...props }: BioTapIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 28 28"
      width={size} height={size}
      fill="none"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={className}
      {...props}
    >
      {title ? <title>{title}</title> : null}

      <path d="M3.5 22.8C9.2 19.6 18.8 19.6 24.5 22.8" stroke="#f0b35a" strokeWidth="1.45" strokeLinecap="round" strokeOpacity="0.7" />
      <path d="M4.8 19.8C7.4 12.0 14.5 8.6 23.2 12.4" stroke="#4ade80" strokeWidth="1.55" strokeLinecap="round" strokeDasharray="2.6 2.5" />
      <circle cx="4.8" cy="19.8" r="1.5" fill="#4ade80" />
      <circle cx="23.2" cy="12.4" r="1.5" fill="#f0b35a" />
      <path d="M9.0 8.8C11.8 6.4 14.5 7.4 15.6 9.8C17.2 7.0 20.2 5.4 23.6 6.2C20.2 7.5 18.0 9.6 16.4 12.2C14.8 10.2 12.2 9.4 9.0 8.8Z" fill="#f0b35a" fillOpacity="0.22" stroke="#f0b35a" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

export function PackGondwanaRelicsIcon({ size = 28, title, className, ...props }: BioTapIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 28 28"
      width={size} height={size}
      fill="none"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={className}
      {...props}
    >
      {title ? <title>{title}</title> : null}

      <path d="M3.6 19.6C4.8 17.6 7.8 16.8 10.6 17.6L11.8 22.4C8.4 23.2 4.8 22.2 3.6 19.6Z" fill="#f0b35a" fillOpacity="0.14" stroke="#f0b35a" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M16.2 17.6C19.2 16.6 22.6 17.5 24.4 19.8C22.8 22.4 19.0 23.2 15.6 22.2L16.2 17.6Z" fill="#f0b35a" fillOpacity="0.14" stroke="#f0b35a" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M13.9 16.8L13.1 19.6L14.3 21.4L13.6 24.2" stroke="#f0b35a" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" strokeOpacity="0.7" />
      <path d="M14.2 14.6C10.4 14.6 7.8 11.8 8.0 8.4C8.2 5.2 11.0 3.2 14.4 3.4C17.8 3.6 20.0 6.2 19.7 9.4C19.4 12.1 17.0 13.7 14.5 13.4C12.3 13.1 10.9 11.2 11.2 9.1C11.4 7.4 13.0 6.4 14.6 6.7C15.9 7.0 16.6 8.2 16.2 9.4C15.9 10.3 14.8 10.7 14.0 10.3" stroke="#4ade80" strokeWidth="1.6" strokeLinecap="round" fill="none" />
      <path d="M10.8 4.4L12.0 6.8M17.8 5.2L16.0 7.2M19.2 10.8L16.8 10.3" stroke="#f0b35a" strokeWidth="1.05" strokeOpacity="0.65" strokeLinecap="round" />
    </svg>
  );
}

export function DriverColdCurrentIcon({ size = 20, title, className, ...props }: BioTapIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 20 20"
      width={size} height={size}
      fill="none"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={className}
      {...props}
    >
      {title ? <title>{title}</title> : null}

      <path d="M2.8 7.5C5.2 5.4 8.0 5.4 10.2 7.2C12.4 9.0 15.0 8.8 17.2 6.8" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" />
      <path d="M14.7 6.3L17.5 6.6L16.8 9.3" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M2.8 13.2C5.2 11.1 8.0 11.1 10.2 12.9C12.4 14.7 15.0 14.5 17.2 12.5" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeOpacity="0.72" />
      <circle cx="5.2" cy="16.2" r="1.1" fill="currentColor" fillOpacity="0.7" />
    </svg>
  );
}

export function DriverRainShadowIcon({ size = 20, title, className, ...props }: BioTapIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 20 20"
      width={size} height={size}
      fill="none"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={className}
      {...props}
    >
      {title ? <title>{title}</title> : null}

      <path d="M2.5 15.8L9.6 5.2L17.5 15.8H2.5Z" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M9.6 5.5V15.6" stroke="currentColor" strokeWidth="1.1" strokeOpacity="0.55" strokeDasharray="1.8 1.6" />
      <path d="M3.2 7.2L4.6 9.4M5.4 5.4L6.8 7.6" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
      <circle cx="15.6" cy="5.6" r="1.5" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

export function DriverDeepTrenchIcon({ size = 20, title, className, ...props }: BioTapIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 20 20"
      width={size} height={size}
      fill="none"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={className}
      {...props}
    >
      {title ? <title>{title}</title> : null}

      <path d="M2.2 6.8H6.4L9.4 16.2L10.6 16.2L13.6 6.8H17.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10.0 3.2V13.8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeDasharray="2 2" />
      <path d="M7.6 10.6H12.4" stroke="currentColor" strokeWidth="1.05" strokeOpacity="0.55" strokeLinecap="round" />
    </svg>
  );
}

export function DriverGondwanaRelicIcon({ size = 20, title, className, ...props }: BioTapIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 20 20"
      width={size} height={size}
      fill="none"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={className}
      {...props}
    >
      {title ? <title>{title}</title> : null}

      <path d="M10.2 15.6C6.9 15.6 4.6 13.1 4.8 9.9C5.0 6.8 7.6 4.6 10.8 4.8C13.9 5.0 15.9 7.6 15.5 10.6C15.1 13.0 12.9 14.4 10.6 14.0C8.8 13.7 7.6 12.0 7.9 10.2C8.2 8.7 9.6 7.8 11.0 8.2C12.0 8.5 12.5 9.6 12.0 10.6" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" />
      <path d="M4.2 17.2H15.8" stroke="currentColor" strokeWidth="1.15" strokeOpacity="0.55" strokeLinecap="round" />
    </svg>
  );
}

export function DriverSkyIslandIcon({ size = 20, title, className, ...props }: BioTapIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 20 20"
      width={size} height={size}
      fill="none"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={className}
      {...props}
    >
      {title ? <title>{title}</title> : null}

      <path d="M4.2 13.8L10.0 4.4L15.8 13.8" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M2.6 14.2C4.6 12.8 7.4 13.2 8.6 14.4C10.0 13.0 12.6 13.0 14.0 14.3C15.2 13.4 16.8 13.5 17.6 14.4" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
      <path d="M5.2 16.8H14.8" stroke="currentColor" strokeWidth="1.15" strokeOpacity="0.55" strokeLinecap="round" />
    </svg>
  );
}

export function DriverAridBeltIcon({ size = 20, title, className, ...props }: BioTapIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 20 20"
      width={size} height={size}
      fill="none"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={className}
      {...props}
    >
      {title ? <title>{title}</title> : null}

      <circle cx="10" cy="6.6" r="2.6" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.45" />
      <path d="M10 2.2V2.9M14.3 6.6H15.1M4.9 6.6H5.7M13.1 3.5L13.6 3.0M6.4 3.0L6.9 3.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M2.5 14.8C5.2 12.0 8.2 11.8 11.2 13.6C13.6 15.0 15.8 14.6 17.6 13.0" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" />
      <path d="M3.4 17.2C7.0 15.6 12.8 15.6 16.6 17.2" stroke="currentColor" strokeWidth="1.15" strokeOpacity="0.55" strokeLinecap="round" />
    </svg>
  );
}

export function DriverEquatorialBeltIcon({ size = 20, title, className, ...props }: BioTapIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 20 20"
      width={size} height={size}
      fill="none"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={className}
      {...props}
    >
      {title ? <title>{title}</title> : null}

      <path d="M4.6 15.8C4.4 10.6 7.4 5.4 14.8 4.2C15.6 9.8 12.6 15.2 4.6 15.8Z" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.55" strokeLinejoin="round" />
      <path d="M4.6 15.8C8.0 12.4 11.2 9.2 14.2 5.0" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M2.4 10.0H17.6" stroke="currentColor" strokeWidth="1.05" strokeOpacity="0.55" strokeDasharray="2 2" strokeLinecap="round" />
    </svg>
  );
}

export function DriverPolarIceIcon({ size = 20, title, className, ...props }: BioTapIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 20 20"
      width={size} height={size}
      fill="none"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={className}
      {...props}
    >
      {title ? <title>{title}</title> : null}

      <path d="M10 3.0V17.0M3.9 6.5L16.1 13.5M16.1 6.5L3.9 13.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M8.4 4.6L10 6.2L11.6 4.6M8.4 15.4L10 13.8L11.6 15.4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="10" cy="10" r="1.6" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

export function DriverTemperateBorealIcon({ size = 20, title, className, ...props }: BioTapIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 20 20"
      width={size} height={size}
      fill="none"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={className}
      {...props}
    >
      {title ? <title>{title}</title> : null}

      <path d="M7.6 3.6L3.8 10.0H6.0L3.4 14.6H11.8L9.2 10.0H11.4L7.6 3.6Z" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.45" strokeLinejoin="round" />
      <path d="M7.6 14.6V17.2" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
      <path d="M14.2 6.8C16.2 6.8 17.4 8.4 17.2 10.4C17.0 12.2 15.8 13.4 14.2 13.4C12.7 13.4 11.6 12.3 11.5 10.8" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
      <path d="M14.2 13.4V17.2" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
    </svg>
  );
}

export function RankTrailScribeCrest({ size = 36, title, className, ...props }: BioTapIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 36 36"
      width={size} height={size}
      fill="none"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={className}
      {...props}
    >
      {title ? <title>{title}</title> : null}

      <path d="M18 3.5L29.5 8.2V17.5C29.5 24.4 24.6 29.8 18 32.5C11.4 29.8 6.5 24.4 6.5 17.5V8.2L18 3.5Z" fill="#f0b35a" fillOpacity="0.09" stroke="#f0b35a" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M18 6.2L27.0 9.9V17.2C27.0 22.8 23.1 27.3 18 29.6C12.9 27.3 9.0 22.8 9.0 17.2V9.9L18 6.2Z" stroke="#f0b35a" strokeWidth="0.9" strokeOpacity="0.45" strokeLinejoin="round" />
      <path d="M12.2 24.6C13.0 18.2 16.8 12.8 23.6 10.6C23.0 16.6 19.6 21.4 13.6 23.0" fill="#4ade80" fillOpacity="0.22" stroke="#4ade80" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M11.6 25.4L21.8 12.8" stroke="#f0b35a" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M15.8 17.4L19.4 17.1" stroke="#4ade80" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  );
}

export function RankRidgeScoutCrest({ size = 36, title, className, ...props }: BioTapIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 36 36"
      width={size} height={size}
      fill="none"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={className}
      {...props}
    >
      {title ? <title>{title}</title> : null}

      <polygon points="18,3.2 30.2,10.2 30.2,25.8 18,32.8 5.8,25.8 5.8,10.2" fill="#f0b35a" fillOpacity="0.10" stroke="#f0b35a" strokeWidth="1.55" strokeLinejoin="round" />
      <polygon points="18,6.2 27.6,11.7 27.6,24.3 18,29.8 8.4,24.3 8.4,11.7" stroke="#f0b35a" strokeWidth="0.9" strokeOpacity="0.45" strokeLinejoin="round" />
      <path d="M10.4 23.2L15.4 14.6L18.2 18.8L21.2 13.4L25.6 23.2H10.4Z" fill="#4ade80" fillOpacity="0.20" stroke="#4ade80" strokeWidth="1.55" strokeLinejoin="round" />
      <path d="M18 8.6L18.8 10.6L20.8 11.4L18.8 12.2L18 14.2L17.2 12.2L15.2 11.4L17.2 10.6Z" fill="#f0b35a" />
      <path d="M13.5 26.2H22.5" stroke="#f0b35a" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

export function RankHabitatReaderCrest({ size = 36, title, className, ...props }: BioTapIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 36 36"
      width={size} height={size}
      fill="none"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={className}
      {...props}
    >
      {title ? <title>{title}</title> : null}

      <circle cx="18" cy="18" r="13.5" fill="#f0b35a" fillOpacity="0.09" stroke="#f0b35a" strokeWidth="1.55" />
      <circle cx="18" cy="18" r="10.4" stroke="#f0b35a" strokeWidth="0.95" strokeOpacity="0.5" strokeDasharray="2.2 2.2" />
      <path d="M9.6 24.4C7.2 20.6 7.4 15.2 10.2 11.4" stroke="#4ade80" strokeWidth="1.45" strokeLinecap="round" />
      <path d="M26.4 24.4C28.8 20.6 28.6 15.2 25.8 11.4" stroke="#4ade80" strokeWidth="1.45" strokeLinecap="round" />
      <path d="M13.2 22.8C13.0 17.0 16.4 12.8 22.6 12.4C22.6 18.2 19.2 22.6 13.2 22.8Z" fill="#4ade80" fillOpacity="0.24" stroke="#4ade80" strokeWidth="1.55" strokeLinejoin="round" />
      <path d="M13.4 22.6L21.6 13.4" stroke="#f0b35a" strokeWidth="1.35" strokeLinecap="round" />
      <circle cx="18" cy="7.5" r="1.2" fill="#f0b35a" />
      <circle cx="18" cy="28.5" r="1.2" fill="#f0b35a" />
    </svg>
  );
}

export function RankBiomeCartographerCrest({ size = 36, title, className, ...props }: BioTapIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 36 36"
      width={size} height={size}
      fill="none"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={className}
      {...props}
    >
      {title ? <title>{title}</title> : null}

      <circle cx="18" cy="18" r="13.2" fill="#f0b35a" fillOpacity="0.10" stroke="#f0b35a" strokeWidth="1.6" />
      <path d="M18 2.0V5.2M18 30.8V34.0M2.0 18H5.2M30.8 18H34.0" stroke="#f0b35a" strokeWidth="1.55" strokeLinecap="round" />
      <ellipse cx="18" cy="18" rx="6.2" ry="13.0" stroke="#f0b35a" strokeWidth="1.05" strokeOpacity="0.55" />
      <path d="M6.2 13.2C10.2 14.4 25.8 14.4 29.8 13.2M6.2 22.8C10.2 21.6 25.8 21.6 29.8 22.8" stroke="#4ade80" strokeWidth="1.15" strokeOpacity="0.8" />
      <path d="M18 8.8L20.1 15.9L27.2 18L20.1 20.1L18 27.2L15.9 20.1L8.8 18L15.9 15.9Z" fill="#f0b35a" fillOpacity="0.28" stroke="#f0b35a" strokeWidth="1.45" strokeLinejoin="round" />
      <circle cx="18" cy="18" r="2.2" fill="#4ade80" stroke="#00000f" strokeWidth="0.8" />
    </svg>
  );
}

export function RankChiefNaturalistCrest({ size = 36, title, className, ...props }: BioTapIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 36 36"
      width={size} height={size}
      fill="none"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={className}
      {...props}
    >
      {title ? <title>{title}</title> : null}

      <circle cx="18" cy="18.5" r="13.6" fill="#f0b35a" fillOpacity="0.12" stroke="#f0b35a" strokeWidth="1.6" />
      <circle cx="18" cy="18.5" r="10.2" stroke="#f0b35a" strokeWidth="1.0" strokeOpacity="0.55" />
      <path d="M12.2 29.2C7.8 26.8 5.8 21.6 7.0 16.0C7.7 12.6 9.8 9.8 12.6 8.2" stroke="#4ade80" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M23.8 29.2C28.2 26.8 30.2 21.6 29.0 16.0C28.3 12.6 26.2 9.8 23.4 8.2" stroke="#4ade80" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M7.2 19.6L9.8 18.8M7.6 15.2L10.3 15.6M28.8 19.6L26.2 18.8M28.4 15.2L25.7 15.6" stroke="#4ade80" strokeWidth="1.25" strokeLinecap="round" />
      <path d="M18 2.2L19.3 5.2L22.5 5.5L20.1 7.6L20.8 10.6L18 9.0L15.2 10.6L15.9 7.6L13.5 5.5L16.7 5.2Z" fill="#f0b35a" stroke="#00000f" strokeWidth="0.6" strokeLinejoin="round" />
      <circle cx="18" cy="19.2" r="6.4" fill="#4ade80" fillOpacity="0.18" stroke="#f0b35a" strokeWidth="1.4" />
      <ellipse cx="18" cy="19.2" rx="3.1" ry="6.3" stroke="#f0b35a" strokeWidth="1.05" strokeOpacity="0.7" />
      <path d="M11.8 19.2H24.2" stroke="#4ade80" strokeWidth="1.35" strokeLinecap="round" />
      <circle cx="18" cy="19.2" r="1.4" fill="#f8d08b" />
    </svg>
  );
}

export function FieldGuideRule1Diagram({ size, title, className, ...props }: BioTapIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 360 120"
      width={size ?? "100%"}
      fill="none"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={className}
      {...props}
    >
      {title ? <title>{title}</title> : null}
<defs>
  <linearGradient id="fg1-bg" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0%" stopColor="#111917" />
    <stop offset="100%" stopColor="#0b1110" />
  </linearGradient>
  <clipPath id="fg1-hemi">
    <circle cx="96" cy="136" r="118" />
  </clipPath>
  <radialGradient id="fg1-atmo" cx="27%" cy="113%" r="106%">
    <stop offset="88%" stopColor="#5fa8e6" stopOpacity="0" />
    <stop offset="96%" stopColor="#5fa8e6" stopOpacity="0.28" />
    <stop offset="100%" stopColor="#5fa8e6" stopOpacity="0" />
  </radialGradient>
</defs>
<rect width="360" height="120" rx="10" fill="url(#fg1-bg)" />
<g fill="#f5f0e6" fillOpacity="0.32">
  <circle cx="20" cy="18" r="0.9" /><circle cx="46" cy="12" r="0.7" />
  <circle cx="182" cy="14" r="0.8" /><circle cx="208" cy="24" r="0.6" />
  <circle cx="344" cy="16" r="0.8" />
</g>
<circle cx="96" cy="136" r="126" fill="url(#fg1-atmo)" />
<g clipPath="url(#fg1-hemi)">
  <rect x="-24" y="18" width="240" height="24" fill="#dbeafe" fillOpacity="0.30" />
  <rect x="-24" y="42" width="240" height="24" fill="#86efac" fillOpacity="0.22" />
  <rect x="-24" y="66" width="240" height="24" fill="#e6c68a" fillOpacity="0.30" />
  <rect x="-24" y="90" width="240" height="36" fill="#4ade80" fillOpacity="0.34" />
  <ellipse cx="96" cy="136" rx="46" ry="118" fill="none" stroke="#f0b35a" strokeWidth="0.7" strokeOpacity="0.22" />
  <ellipse cx="96" cy="136" rx="86" ry="118" fill="none" stroke="#f0b35a" strokeWidth="0.7" strokeOpacity="0.18" />
  <line x1="-24" y1="42" x2="216" y2="42" stroke="#dbeafe" strokeWidth="0.85" strokeDasharray="3 3" strokeOpacity="0.65" />
  <line x1="-24" y1="66" x2="216" y2="66" stroke="#f0b35a" strokeWidth="0.85" strokeDasharray="3 3" strokeOpacity="0.65" />
  <line x1="-24" y1="90" x2="216" y2="90" stroke="#4ade80" strokeWidth="1.15" strokeOpacity="0.85" />
</g>
<circle cx="96" cy="136" r="118" fill="none" stroke="#f0b35a" strokeWidth="1.35" strokeOpacity="0.72" />
<path d="M174 106C184 102 184 92 174 86" fill="none" stroke="#4ade80" strokeWidth="1.35" strokeLinecap="round" />
<path d="M177 84L173 86L175 90" fill="none" stroke="#4ade80" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
<path d="M180 72C188 74 188 80 180 83" fill="none" stroke="#e6c68a" strokeWidth="1.35" strokeLinecap="round" />
<path d="M182 80L179 83L183 84.5" fill="none" stroke="#e6c68a" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
<g fontFamily="DejaVu Sans, system-ui, sans-serif">
  <line x1="144" y1="31" x2="219" y2="26" stroke="#dbeafe" strokeWidth="0.85" strokeOpacity="0.55" />
  <circle cx="144" cy="31" r="2.1" fill="#dbeafe" />
  <text x="224" y="29" fill="#dbeafe" fontSize="8" fontWeight="600" letterSpacing="0.25">66°–90° POLAR TUNDRA</text>
  <line x1="180" y1="53" x2="219" y2="52" stroke="#86efac" strokeWidth="0.85" strokeOpacity="0.55" />
  <circle cx="180" cy="53" r="2.1" fill="#86efac" />
  <text x="224" y="55" fill="#86efac" fontSize="8" fontWeight="600" letterSpacing="0.25">45° TEMPERATE FOREST</text>
  <line x1="198" y1="78" x2="219" y2="78" stroke="#e6c68a" strokeWidth="0.85" strokeOpacity="0.65" />
  <circle cx="198" cy="78" r="2.1" fill="#e6c68a" />
  <text x="224" y="81" fill="#f0b35a" fontSize="8" fontWeight="600" letterSpacing="0.25">±30° DESERT BELTS</text>
  <line x1="207" y1="103" x2="219" y2="103" stroke="#4ade80" strokeWidth="1.0" strokeOpacity="0.8" />
  <circle cx="207" cy="103" r="2.3" fill="#4ade80" />
  <text x="224" y="106" fill="#4ade80" fontSize="8" fontWeight="700" letterSpacing="0.25">0° RAINFOREST BELT</text>
</g>
    </svg>
  );
}

export function FieldGuideRule2Diagram({ size, title, className, ...props }: BioTapIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 360 120"
      width={size ?? "100%"}
      fill="none"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={className}
      {...props}
    >
      {title ? <title>{title}</title> : null}

      <defs>
        <linearGradient id="fg2-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0f1816" />
          <stop offset="100%" stopColor="#111917" />
        </linearGradient>
        <linearGradient id="fg2-ocean" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#0c4a6e" stopOpacity="0.55" />
        </linearGradient>
        <linearGradient id="fg2-mountain" x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0%" stopColor="#1f3a2e" />
          <stop offset="48%" stopColor="#2c3d38" />
          <stop offset="100%" stopColor="#3b2f1d" />
        </linearGradient>
        <linearGradient id="fg2-desert" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#c98832" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#f0b35a" stopOpacity="0.48" />
        </linearGradient>
      </defs>
      <rect width="360" height="120" rx="10" fill="url(#fg2-bg)" />
      <path d="M0 94C22 91 44 97 66 94C76 93 84 93 92 94V120H0V94Z" fill="url(#fg2-ocean)" />
      <path d="M6 94C24 91 44 97 66 94C76 93 84 93 92 94" fill="none" stroke="#7dd3fc" strokeWidth="1.3" strokeOpacity="0.85" />
      <path d="M74 96L122 64L164 26L182 38L204 22L252 84C276 80 302 88 326 83C340 80 350 84 360 87V120H74V96Z" fill="url(#fg2-mountain)" stroke="#f0b35a" strokeWidth="1.25" strokeOpacity="0.55" strokeLinejoin="round" />
      <path d="M150 39L164 26L176 35L168 38L162 34L155 40Z" fill="#f5f0e6" fillOpacity="0.85" />
      <path d="M191 34L204 22L218 40L209 36L202 41L196 35Z" fill="#f5f0e6" fillOpacity="0.85" />
      <path d="M78 95C88 81 102 74 114 68C124 62 134 55 144 48L148 54C135 66 118 82 96 96Z" fill="#4ade80" fillOpacity="0.32" stroke="#4ade80" strokeWidth="1.2" />
      <path d="M238 86C262 78 286 88 310 81C328 76 346 82 360 86V110H234Z" fill="url(#fg2-desert)" />
      <path d="M258 96C282 88 308 98 338 90" fill="none" stroke="#f0b35a" strokeWidth="1.15" strokeOpacity="0.7" strokeLinecap="round" />
      <path d="M20 78C48 76 74 68 106 46" fill="none" stroke="#7dd3fc" strokeWidth="1.65" strokeLinecap="round" />
      <path d="M99 45L108 44.5L104.5 52.5" fill="none" stroke="#7dd3fc" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M104 36C98 36 94 32 95 27C96 22 101 19 106 20C109 14 117 12 123 15C128 13 135 16 137 21C142 22 145 27 143 32C142 35 139 36 135 36H104Z" fill="#7dd3fc" fillOpacity="0.22" stroke="#7dd3fc" strokeWidth="1.35" strokeLinejoin="round" />
      <g stroke="#4ade80" strokeWidth="1.25" strokeLinecap="round" strokeOpacity="0.85">
        <line x1="108" y1="41" x2="104" y2="51" />
        <line x1="118" y1="41" x2="114" y2="52" />
        <line x1="128" y1="41" x2="124" y2="51" />
      </g>
      <path d="M226 30C254 34 274 48 294 68" fill="none" stroke="#f0b35a" strokeWidth="1.65" strokeDasharray="4 3" strokeLinecap="round" />
      <path d="M286 67L295 69L293 60" fill="none" stroke="#f0b35a" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="328" cy="28" r="8" fill="#f0b35a" fillOpacity="0.22" stroke="#f0b35a" strokeWidth="1.35" />
      <g fontFamily="DejaVu Sans, system-ui, sans-serif" fontSize="8.2" fontWeight="600" letterSpacing="0.35">
        <text x="12" y="111" fill="#7dd3fc">MOIST AIR</text>
        <text x="108" y="111" fill="#4ade80">CLOUD FOREST</text>
        <text x="246" y="111" fill="#f0b35a">DRY RAIN SHADOW</text>
        <text x="184" y="14" fill="#f5f0e6" fontSize="7.8" opacity="0.82" textAnchor="middle">SKY ISLAND</text>
      </g>
    </svg>
  );
}

export function FieldGuideRule3Diagram({ size, title, className, ...props }: BioTapIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 360 120"
      width={size ?? "100%"}
      fill="none"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={className}
      {...props}
    >
      {title ? <title>{title}</title> : null}
<defs>
  <linearGradient id="fg3-bg" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stopColor="#111917" />
    <stop offset="100%" stopColor="#0a1014" />
  </linearGradient>
  <linearGradient id="fg3-water" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.16" />
    <stop offset="55%" stopColor="#312e81" stopOpacity="0.42" />
    <stop offset="100%" stopColor="#1e1b4b" stopOpacity="0.72" />
  </linearGradient>
  <linearGradient id="fg3-sunda" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0%" stopColor="#1b3a2d" />
    <stop offset="100%" stopColor="#274736" />
  </linearGradient>
  <linearGradient id="fg3-sahul" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0%" stopColor="#3b301c" />
    <stop offset="100%" stopColor="#4a391e" />
  </linearGradient>
</defs>
<rect width="360" height="120" rx="10" fill="url(#fg3-bg)" />
<rect x="0" y="56" width="360" height="64" fill="url(#fg3-water)" />
<path d="M0 44C26 40 52 46 78 44C102 42 120 48 134 56L144 68L162 114L0 114Z" fill="url(#fg3-sunda)" stroke="#4ade80" strokeWidth="1.35" strokeOpacity="0.75" />
<path d="M360 44C334 40 306 46 280 44C256 42 238 48 224 56L214 68L198 114L360 114Z" fill="url(#fg3-sahul)" stroke="#f0b35a" strokeWidth="1.35" strokeOpacity="0.75" />
<line x1="138" y1="70" x2="222" y2="70" stroke="#7dd3fc" strokeWidth="0.95" strokeDasharray="3 2.5" strokeOpacity="0.7" />
<path d="M158 106L173 116H187L202 106" fill="none" stroke="#c4b5fd" strokeWidth="1.35" strokeOpacity="0.7" />
<line x1="180" y1="24" x2="180" y2="91" stroke="#c4b5fd" strokeWidth="2" strokeDasharray="4 3.5" />
<circle cx="180" cy="56" r="3.4" fill="#c4b5fd" stroke="#111917" strokeWidth="1.2" />
<g transform="translate(46, 18)" stroke="#4ade80" strokeWidth="1.35" fill="#4ade80" fillOpacity="0.22" strokeLinejoin="round" strokeLinecap="round">
  <circle cx="12" cy="17" r="6" />
  <circle cx="22" cy="15" r="7" />
  <path d="M12 23V26M22 22V26" fill="none" />
  <path d="M44 21C45 16 49 13 54 14L61 12L56 16C56 19 52 22 48 23L44 25Z" />
</g>
<g transform="translate(248, 18)" stroke="#f0b35a" strokeWidth="1.35" fill="#f0b35a" fillOpacity="0.22" strokeLinejoin="round" strokeLinecap="round">
  <path d="M16 24L21 20C22 15 25 12 29 12L31 9L32 12C34 13 34 15 32 16L29 17C29 20 27 22 25 24H29" />
  <path d="M52 25V16M46 16C46 12 50 9 54 10C58 11 59 15 56 18C52 19 47 18 46 16Z" />
</g>
<g fontFamily="DejaVu Sans, system-ui, sans-serif" fontWeight="600" letterSpacing="0.35">
  <rect x="132" y="7" width="96" height="16" rx="8" fill="#1e1b4b" stroke="#c4b5fd" strokeWidth="0.9" strokeOpacity="0.7" />
  <text x="180" y="18" fill="#c4b5fd" fontSize="8" textAnchor="middle">WALLACE&apos;S LINE</text>
  <text x="180" y="81" fill="#7dd3fc" fontSize="6.6" opacity="0.88" textAnchor="middle">-120m SEA</text>
  <text x="68" y="94" fill="#4ade80" fontSize="8.2" textAnchor="middle">ASIAN SHELF</text>
  <text x="68" y="105" fill="#f5f0e6" fontSize="7" opacity="0.72" textAnchor="middle">Placental Fauna</text>
  <text x="292" y="94" fill="#f0b35a" fontSize="8.2" textAnchor="middle">AUSTRALASIAN SHELF</text>
  <text x="292" y="105" fill="#f5f0e6" fontSize="7" opacity="0.72" textAnchor="middle">Marsupials &amp; Monotremes</text>
  <text x="180" y="105" fill="#c4b5fd" fontSize="7.2" textAnchor="middle">TRENCH</text>
</g>
    </svg>
  );
}

export const PRACTICE_PACK_ICON_MAP: Record<PracticePackId, React.ComponentType<BioTapIconProps>> = {
  "island-endemics": PackIslandEndemicsIcon,
  "wallacea-australasia": PackWallaceaIcon,
  "alpine-polar": PackAlpinePolarIcon,
  "rainforest-canopy": PackRainforestIcon,
  "desert-rain-shadow": PackDesertRainShadowIcon,
  "birdsong-masters": PackBirdsongIcon,
  "earth-forces": PackEarthForcesIcon,
  "migration-flyways": PackMigrationFlywaysIcon,
  "gondwana-relics": PackGondwanaRelicsIcon,
};
export function PracticePackIcon({ packId, ...props }: BioTapIconProps & { packId: PracticePackId }) {
  const Icon = PRACTICE_PACK_ICON_MAP[packId] ?? PackEarthForcesIcon;
  return <Icon {...props} />;
}

export const DRIVER_ICON_MAP: Record<EarthForceDriverId, React.ComponentType<BioTapIconProps>> = {
  "cold-current": DriverColdCurrentIcon,
  "rain-shadow": DriverRainShadowIcon,
  "deep-trench": DriverDeepTrenchIcon,
  "gondwana-relic": DriverGondwanaRelicIcon,
  "sky-island": DriverSkyIslandIcon,
  "arid-belt": DriverAridBeltIcon,
  "equatorial-belt": DriverEquatorialBeltIcon,
  "polar-ice": DriverPolarIceIcon,
  "temperate-boreal": DriverTemperateBorealIcon,
};
export function DriverIcon({ driverId, ...props }: BioTapIconProps & { driverId: EarthForceDriverId }) {
  const Icon = DRIVER_ICON_MAP[driverId] ?? DriverEquatorialBeltIcon;
  return <Icon {...props} />;
}

export const NATURALIST_RANK_CREST_MAP: Record<NaturalistRankId, React.ComponentType<BioTapIconProps>> = {
  "trail-scribe": RankTrailScribeCrest,
  "ridge-scout": RankRidgeScoutCrest,
  "habitat-reader": RankHabitatReaderCrest,
  "biome-cartographer": RankBiomeCartographerCrest,
  "chief-naturalist": RankChiefNaturalistCrest,
};
export function NaturalistRankCrest({ rankId, ...props }: BioTapIconProps & { rankId: NaturalistRankId }) {
  const Crest = NATURALIST_RANK_CREST_MAP[rankId] ?? RankTrailScribeCrest;
  return <Crest {...props} />;
}

export function FieldGuideDiagram({ rule, ...props }: BioTapIconProps & { rule: FieldGuideRuleNumber }) {
  if (rule === 1) return <FieldGuideRule1Diagram {...props} />;
  if (rule === 2) return <FieldGuideRule2Diagram {...props} />;
  return <FieldGuideRule3Diagram {...props} />;
}
