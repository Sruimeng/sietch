import type { PlayerUIState } from '@/types/game';
import { Avatar } from '@sruim/nexus-design';
import { useEffect, useState } from 'react';

function usePrevious<T>(value: T): T | undefined {
  const [tuple, setTuple] = useState<[T | undefined, T]>([undefined, value]);

  if (tuple[1] !== value) {
    setTuple([tuple[1], value]);
  }

  return tuple[0];
}
interface PlayerHUDProps {
  state: PlayerUIState;
}

interface StatBarProps {
  label: string;
  current: number;
  max: number;
  colorClass: string;
  glowColor: string;
  showGhost?: boolean;
  prevValue?: number;
}

function StatBar({
  label,
  current,
  max,
  colorClass,
  glowColor,
  showGhost,
  prevValue,
}: StatBarProps) {
  const percent = (current / max) * 100;
  const [ghostPercent, setGhostPercent] = useState<number | null>(null);

  useEffect(() => {
    if (!showGhost || prevValue === undefined || prevValue <= current) return;
    const prevPercent = (prevValue / max) * 100;

    // Avoid synchronous setState in effect
    const rafId = requestAnimationFrame(() => {
      setGhostPercent(prevPercent);
    });

    const timer = setTimeout(() => setGhostPercent(null), 300);
    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timer);
    };
  }, [current, prevValue, max, showGhost]);

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-white/60 font-medium tracking-wide">{label}</span>
        <span className="text-white/80 font-mono tabular-nums">
          {current}
          <span className="text-white/40">/{max}</span>
        </span>
      </div>
      <div className="relative h-2.5 overflow-hidden bar-track rounded-full">
        {/* Ghost bar for damage */}
        {ghostPercent !== null && (
          <div
            className="animate-ghost-shrink absolute inset-y-0 left-0 rounded-full bg-white/60"
            style={{ width: `${ghostPercent}%` }}
          />
        )}
        {/* Main bar */}
        <div
          className={`absolute inset-y-0 left-0 ${colorClass} rounded-full transition-all duration-300`}
          style={{
            width: `${percent}%`,
            boxShadow: `0 0 12px ${glowColor}`,
          }}
        />
        {/* Shine effect */}
        <div
          className="absolute inset-y-0 left-0 rounded-full from-white/20 to-transparent bg-gradient-to-b"
          style={{ width: `${percent}%`, height: '50%' }}
        />
      </div>
    </div>
  );
}

export function PlayerHUD({ state }: PlayerHUDProps): React.JSX.Element {
  const prevHp = usePrevious(state.hp);

  return (
    <div className="fixed left-4 top-4 layer-ui w-72">
      <div className="glass-card glass-card-hover rounded-2xl p-4 space-y-4">
        {/* Header: Avatar + Level + Gold */}
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="absolute rounded-full from-amber-500/30 to-purple-500/30 bg-gradient-to-br blur-sm -inset-1" />
            <Avatar className="relative ring-2 ring-white/10">
              <Avatar.Image src={state.avatar} alt="Player" />
              <Avatar.Fallback className="bg-slate-800 text-white/80">
                {state.level}
              </Avatar.Fallback>
            </Avatar>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-sm text-white/90 font-bold">Lv.{state.level}</span>
              <div className="h-px flex-1 from-white/20 to-transparent bg-gradient-to-r" />
            </div>
            <div className="flex items-center gap-1 text-sm text-amber-400/90">
              <span className="i-lucide-coins h-3.5 w-3.5" />
              <span className="font-mono">{state.gold.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Stat Bars */}
        <div className="space-y-3">
          <StatBar
            label="HP"
            current={state.hp}
            max={state.hpMax}
            colorClass="bg-gradient-to-r from-red-600 via-red-500 to-rose-500"
            glowColor="rgba(239, 68, 68, 0.5)"
            showGhost
            prevValue={prevHp}
          />
          <StatBar
            label="MP"
            current={state.mp}
            max={state.mpMax}
            colorClass="bg-gradient-to-r from-blue-600 via-blue-500 to-cyan-500"
            glowColor="rgba(59, 130, 246, 0.5)"
          />
        </div>

        {/* Status Effects (placeholder) */}
        <div className="flex flex-wrap gap-1.5 empty:hidden">
          {/* Status icons would go here */}
        </div>
      </div>
    </div>
  );
}
