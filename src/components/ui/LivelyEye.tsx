import React, { useId } from 'react';
import './LivelyEye.css';

const IRIS = [
  { light: '#d9a45c', mid: '#8a5426', dark: '#3b1f0c' }, // brown
  { light: '#a8e0ff', mid: '#2f86d6', dark: '#0d3566' }, // blue
  { light: '#c4ec9a', mid: '#3d9a5f', dark: '#12452c' }, // green
  { light: '#f1d27a', mid: '#9a8a2e', dark: '#41400f' }, // hazel
];

const OUTLINE = 'M2 21C13 4 51 4 62 21C51 36 13 36 2 21Z';
const FIBRES = Array.from({ length: 28 }, (_, i) => (i * 360) / 28);

/**
 * Points the iris of every eye inside `target` towards the pointer.
 * Writes CSS variables directly, so moving the mouse never re-renders React.
 */
export const lookAtPointer = (event: React.PointerEvent<HTMLElement>) => {
  const eye = event.currentTarget.querySelector('.lively-eye');
  if (!eye) return;
  const box = eye.getBoundingClientRect();
  const clamp = (n: number) => Math.max(-1, Math.min(1, n));
  event.currentTarget.style.setProperty('--look-x', `${clamp((event.clientX - box.left - box.width / 2) / 160) * 8}px`);
  event.currentTarget.style.setProperty('--look-y', `${clamp((event.clientY - box.top - box.height / 2) / 160) * 4}px`);
};

export const lookAhead = (event: React.PointerEvent<HTMLElement>) => {
  event.currentTarget.style.removeProperty('--look-x');
  event.currentTarget.style.removeProperty('--look-y');
};

/** A decorative, life-like eye. Blinks while a parent with the `group` class is hovered. */
const LivelyEye: React.FC<{ colour?: number; className?: string }> = ({ colour = 0, className = '' }) => {
  const id = useId().replace(/:/g, '');
  const iris = IRIS[colour % IRIS.length];

  return (
    <svg viewBox="0 0 64 40" className={`lively-eye ${className}`} aria-hidden focusable="false">
      <defs>
        <clipPath id={`${id}-clip`}>
          <path d={OUTLINE} />
        </clipPath>
        <radialGradient id={`${id}-white`} cx="50%" cy="55%" r="55%">
          <stop offset="55%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#d8c3c0" />
        </radialGradient>
        <radialGradient id={`${id}-iris`}>
          <stop offset="25%" stopColor={iris.light} />
          <stop offset="68%" stopColor={iris.mid} />
          <stop offset="100%" stopColor={iris.dark} />
        </radialGradient>
      </defs>

      <g className="lively-eye-lids">
        <g clipPath={`url(#${id}-clip)`}>
          <rect width="64" height="40" fill={`url(#${id}-white)`} />
          <g className="lively-eye-iris">
            <circle cx="32" cy="20" r="11.5" fill={`url(#${id}-iris)`} stroke={iris.dark} strokeWidth="1" />
            {FIBRES.map((angle) => (
              <line key={angle} x1="32" y1="14.5" x2="32" y2="10" stroke={iris.light} strokeWidth="0.45" opacity="0.65" transform={`rotate(${angle} 32 20)`} />
            ))}
            <circle cx="32" cy="20" r="5" fill="#0b0708" />
            <circle cx="35.6" cy="16.4" r="2.4" fill="#fff" />
            <circle cx="28.6" cy="23.4" r="1" fill="#fff" opacity="0.8" />
          </g>
          {/* Shadow cast by the upper lid */}
          <path d="M2 21C13 4 51 4 62 21C51 10 13 10 2 21Z" fill="#3a1f1a" opacity="0.28" />
        </g>
        <path d="M2 21C13 36 51 36 62 21" fill="none" stroke="#8d5f55" strokeWidth="1" />
        <path d="M2 21C13 4 51 4 62 21" fill="none" stroke="#1d1112" strokeWidth="2.4" strokeLinecap="round" />
        {/* Lashes and lid crease */}
        <path
          d="M9 14.5 5.5 11M16 10.500 13.500 6M24 8.400 23 3.500M32 7.800V2.500M40 8.400 41 3.500M48 10.500 50.500 6M55 14.500 59 11"
          fill="none"
          stroke="#1d1112"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
};

export default LivelyEye;
