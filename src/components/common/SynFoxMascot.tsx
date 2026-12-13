import React, { useState } from 'react';

export type SynFoxMood = 'idle' | 'happy' | 'fever' | 'hurt' | 'studying' | 'greeting';
export type SynFoxProp =
  | 'acorn'
  | 'orb'
  | 'math'
  | 'physics'
  | 'chemistry'
  | 'biology'
  | 'cs'
  | 'typing'
  | 'trophy'
  | 'book'
  | 'none';

interface SynFoxMascotProps {
  mood?: SynFoxMood;
  prop?: SynFoxProp;
  animate?: boolean;
  sizeClass?: string;
  className?: string;
  interactive?: boolean;
  title?: string;
}

export const SynFoxMascot: React.FC<SynFoxMascotProps> = ({
  mood = 'idle',
  prop = 'orb',
  animate = true,
  sizeClass = 'w-11 h-11',
  className = '',
  interactive = false,
  title,
}) => {
  const [burstBoost, setBurstBoost] = useState(false);
  const clickCountRef = React.useRef(0);
  const clickResetTimerRef = React.useRef<number | null>(null);

  const furPrimary =
    mood === 'fever'
      ? '#f59e0b'
      : mood === 'hurt'
      ? '#e11d48'
      : mood === 'happy'
      ? '#fb923c'
      : '#f97316';

  const furDeep =
    mood === 'fever'
      ? '#d97706'
      : mood === 'hurt'
      ? '#be123c'
      : '#ea580c';

  const earTipColor =
    mood === 'hurt' ? '#881337' : '#1e293b';

  const earInnerColor =
    mood === 'fever'
      ? '#fef08a'
      : mood === 'hurt'
      ? '#fecdd3'
      : '#fff7ed';

  const creamWhite =
    mood === 'hurt' ? '#ffe4e6' : '#fffbeb';

  const motionClass =
    mood === 'hurt'
      ? 'typing-shake-x'
      : animate
      ? mood === 'fever' || burstBoost
        ? 'synfox-mascot-fever'
        : 'synfox-mascot-bob'
      : '';

  const triggerJoy = (e: React.MouseEvent) => {
    if (interactive) {
      setBurstBoost(true);
      window.setTimeout(() => setBurstBoost(false), 750);
    }
    clickCountRef.current += 1;
    if (clickResetTimerRef.current) {
      window.clearTimeout(clickResetTimerRef.current);
    }
    if (clickCountRef.current >= 7) {
      e.stopPropagation();
      clickCountRef.current = 0;
      setBurstBoost(true);
      window.setTimeout(() => setBurstBoost(false), 900);
      window.dispatchEvent(new CustomEvent('synapse:open-fox-vault'));
    } else {
      clickResetTimerRef.current = window.setTimeout(() => {
        clickCountRef.current = 0;
      }, 2400);
    }
  };

  return (
    <div
      onClick={triggerJoy}
      title={title}
      className={`relative shrink-0 inline-flex items-center justify-center select-none ${
        interactive ? 'cursor-pointer hover:scale-105 transition-transform' : ''
      } ${sizeClass} ${motionClass} ${className}`}
      aria-hidden={!title}
    >
      <svg viewBox="0 0 72 72" className="w-full h-full drop-shadow-md overflow-visible">
        {/* Fever / Joy Aura Ring */}
        {(mood === 'fever' || burstBoost) && (
          <circle
            cx="37"
            cy="37"
            r="31"
            fill="none"
            stroke="#fbbf24"
            strokeOpacity="0.55"
            strokeWidth="2"
            strokeDasharray="5 4"
          />
        )}

        {/* Bushy Curled Fox Tail with Signature Cream Tip (Animated wag) */}
        <g className={animate ? 'synfox-tail-wag' : ''}>
          <path
            d="M27 52 C10 53, 5 30, 16 19 C22 13, 30 16, 28 24 C26 30, 21 38, 29 45 Z"
            fill={furDeep}
          />
          {/* Iconic White/Cream Fox Tail Tip */}
          <path
            d="M16 19 C20 14, 28 15, 28 23 C25 25, 21 25, 17 28 C14 25, 14 21, 16 19 Z"
            fill={creamWhite}
          />
        </g>

        {/* Large Pointed Triangular Fox Ears (Animated twitch) */}
        <g className={animate ? 'synfox-ear-twitch' : ''}>
          {/* Back Ear */}
          <path d="M29 21 L24 5 L39 15 Z" fill={furDeep} />
          <path d="M24 5 L27 11 L30 9 Z" fill={earTipColor} />
          <path d="M30 18 L27 9.5 L36 15.5 Z" fill={earInnerColor} />

          {/* Front Ear */}
          <path d="M40 19 L46 4 L52 19 Z" fill={furPrimary} />
          <path d="M46 4 L44 9.5 L48.5 9.5 Z" fill={earTipColor} />
          <path d="M42.5 17.5 L46 8.5 L49.5 17.5 Z" fill={earInnerColor} />
        </g>

        {/* Rounded Cute Fox Body */}
        <ellipse cx="38" cy="44" rx="13.8" ry="15" fill={furPrimary} />

        {/* Cream Fox Chest Fluff */}
        <path
          d="M32 36 Q41 34 48 39 Q50 51 41 56 Q33 53 32 36 Z"
          fill={creamWhite}
          fillOpacity="0.96"
        />

        {/* Rounded Fox Head + Distinct Tapered Fox Snout */}
        <ellipse cx="40" cy="26.5" rx="13" ry="11.2" fill={furPrimary} />
        <path
          d="M46 23 Q57 25.5 58 29 Q56 34.5 44 35 Z"
          fill={furPrimary}
        />

        {/* Signature Fox White/Cream Cheek Mask & Snout Underside */}
        <path
          d="M33 28.5 Q40 27 46 28.8 Q53 29 57.5 29.2 Q55.5 35.5 44 36.2 Q34.5 35.5 33 28.5 Z"
          fill={creamWhite}
          fillOpacity="0.96"
        />

        {/* Expressive White Fox Eye + Pupil + Catchlight */}
        <g className={animate ? 'synfox-eye-blink' : ''}>
          <circle cx="43.5" cy="24.2" r="5.1" fill="#ffffff" />
          <circle cx="45.2" cy="24.2" r="2.5" fill="#0f172a" />
          <circle cx="46.1" cy="23.1" r="1.0" fill="#ffffff" />
        </g>

        {/* Cheek Blush, Sleek Fox Button Nose & Smile */}
        <circle cx="38.2" cy="29.8" r="2.0" fill="#fb7185" fillOpacity="0.5" />
        <circle cx="57" cy="28.7" r="2.2" fill="#0f172a" />
        {mood === 'hurt' ? (
          <path d="M47.5 33.2 Q50.2 31.4 52.8 33.2" fill="none" stroke="#0f172a" strokeWidth="1.5" strokeLinecap="round" />
        ) : (
          <path d="M47.5 31.6 Q50.2 34.2 53 31.6" fill="none" stroke="#0f172a" strokeWidth="1.5" strokeLinecap="round" />
        )}

        {/* Cute Paws (Dark-tipped Fox Socks) */}
        <ellipse cx="48.5" cy="43.5" rx="4.2" ry="2.4" transform="rotate(-16 48.5 43.5)" fill={furDeep} />
        <ellipse cx="47.8" cy="48" rx="4" ry="2.3" transform="rotate(10 47.8 48)" fill={furPrimary} />

        {/* Little Fox Feet */}
        <ellipse cx="34" cy="57.5" rx="5.2" ry="2.4" fill={earTipColor} />
        <ellipse cx="45" cy="57.5" rx="5.4" ry="2.5" fill={earTipColor} />

        {/* Subject / Action Prop Held by Fox Paws */}
        {(prop === 'acorn' || prop === 'orb') && (
          <g transform="translate(50, 38)">
            <polygon
              points="6,0 7.8,4.2 12,4.5 8.8,7.4 9.8,11.8 6,9.5 2.2,11.8 3.2,7.4 0,4.5 4.2,4.2"
              fill="#fbbf24"
              stroke="#fef08a"
              strokeWidth="0.9"
            />
          </g>
        )}
        {prop === 'math' && (
          <g transform="translate(49, 37)">
            <polygon points="0,12 12,12 0,0" fill="#38bdf8" fillOpacity="0.9" stroke="#0284c7" strokeWidth="1.2" />
            <polygon points="2.5,9.5 6.5,9.5 2.5,5.5" fill="#0f172a" fillOpacity="0.45" />
          </g>
        )}
        {prop === 'physics' && (
          <g transform="translate(49, 36)">
            <circle cx="6" cy="7" r="2.2" fill="#fbbf24" />
            <ellipse cx="6" cy="7" rx="6.5" ry="2.6" transform="rotate(30 6 7)" fill="none" stroke="#38bdf8" strokeWidth="1.2" />
            <ellipse cx="6" cy="7" rx="6.5" ry="2.6" transform="rotate(-30 6 7)" fill="none" stroke="#a78bfa" strokeWidth="1.2" />
          </g>
        )}
        {prop === 'chemistry' && (
          <g transform="translate(50, 36)">
            <path d="M4,1 L8,1 L8,5 L11.5,12 Q12,13.5 10.5,13.5 L1.5,13.5 Q0,13.5 0.5,12 L4,5 Z" fill="#10b981" fillOpacity="0.85" stroke="#ecfdf5" strokeWidth="1.1" />
            <circle cx="5.5" cy="10" r="1" fill="#a7f3d0" />
            <circle cx="7.5" cy="8.5" r="0.8" fill="#a7f3d0" />
          </g>
        )}
        {prop === 'biology' && (
          <g transform="translate(50, 37)">
            <path d="M1,12 Q2,2 11,1 Q11,10 1,12 Z" fill="#10b981" stroke="#a7f3d0" strokeWidth="1" />
            <path d="M1,12 Q5.5,7 9.5,2.5" fill="none" stroke="#ecfdf5" strokeWidth="1" strokeLinecap="round" />
          </g>
        )}
        {prop === 'cs' && (
          <g transform="translate(48, 38)">
            <rect x="0" y="0" width="14" height="10" rx="2" fill="#0f172a" stroke="#34d399" strokeWidth="1.3" />
            <path d="M4.5,3 L2.5,5 L4.5,7 M9.5,3 L11.5,5 L9.5,7" fill="none" stroke="#34d399" strokeWidth="1.2" strokeLinecap="round" />
          </g>
        )}
        {prop === 'typing' && (
          <g transform="translate(48, 39)">
            <rect x="0" y="1" width="15" height="9" rx="2" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.2" />
            <rect x="2.2" y="3.2" width="2.2" height="2" rx="0.5" fill="#38bdf8" />
            <rect x="5.4" y="3.2" width="2.2" height="2" rx="0.5" fill="#34d399" />
            <rect x="8.6" y="3.2" width="2.2" height="2" rx="0.5" fill="#fbbf24" />
            <rect x="11.6" y="3.2" width="1.6" height="2" rx="0.5" fill="#38bdf8" />
            <rect x="3.5" y="6.4" width="8" height="1.8" rx="0.5" fill="#38bdf8" />
          </g>
        )}
        {prop === 'trophy' && (
          <g transform="translate(50, 36)">
            <path d="M2,2 L10,2 L9,8 Q6,11 3,8 Z" fill="#fbbf24" stroke="#fef08a" strokeWidth="1" />
            <line x1="6" y1="9.5" x2="6" y2="12.5" stroke="#fbbf24" strokeWidth="1.8" />
            <rect x="3" y="12.5" width="6" height="1.8" rx="0.6" fill="#d97706" />
          </g>
        )}
        {prop === 'book' && (
          <g transform="translate(49, 38)">
            <path d="M1,2 L6,3.5 L11,2 L11,10.5 L6,12 L1,10.5 Z" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="1" />
            <line x1="6" y1="3.5" x2="6" y2="12" stroke="#0f172a" strokeWidth="1" />
          </g>
        )}
      </svg>
    </div>
  );
};
