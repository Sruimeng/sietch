import type { CombatUIState } from '@/types/game';
import { Button } from '@sruim/nexus-design';

type CombatCardProps = CombatUIState & {
  onAttack?: () => void;
  onDefend?: () => void;
};

interface CombatBarProps {
  label: string;
  value: number;
  color: 'red' | 'green' | 'blue';
}

function CombatBar({ label, value, color }: CombatBarProps) {
  const colorStyles: Record<string, { bg: string; glow: string }> = {
    red: {
      bg: 'bg-gradient-to-r from-red-700 via-red-500 to-red-600',
      glow: 'shadow-[0_0_16px_rgba(239,68,68,0.6)]',
    },
    green: {
      bg: 'bg-gradient-to-r from-emerald-700 via-emerald-500 to-emerald-600',
      glow: 'shadow-[0_0_16px_rgba(16,185,129,0.6)]',
    },
    blue: {
      bg: 'bg-gradient-to-r from-blue-700 via-blue-500 to-blue-600',
      glow: 'shadow-[0_0_16px_rgba(59,130,246,0.6)]',
    },
  };

  const style = colorStyles[color];

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-xs text-white/60 font-medium tracking-wide">{label}</span>
        <span className="text-xs text-white/80 font-mono">{value}%</span>
      </div>
      <div className="relative h-3 overflow-hidden bar-track rounded-full">
        <div
          className={`absolute inset-y-0 left-0 ${style.bg} ${style.glow} rounded-full transition-all duration-500`}
          style={{ width: `${value}%` }}
        />
        <div
          className="absolute inset-y-0 left-0 rounded-full from-white/25 to-transparent bg-gradient-to-b"
          style={{ width: `${value}%`, height: '50%' }}
        />
      </div>
    </div>
  );
}

export function CombatCard({
  enemyName,
  enemyHp,
  playerHp,
  visible,
  onAttack,
  onDefend,
}: CombatCardProps): React.JSX.Element | null {
  if (!visible) return null;

  return (
    <div className="fixed inset-0 layer-overlay flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

      {/* Card */}
      <div className="animate-scale-in relative w-96 border-2 glass-card border-red-900/30 rounded-3xl p-6">
        {/* Combat Glow Effect */}
        <div className="absolute rounded-3xl from-red-500/20 via-transparent to-orange-500/20 bg-gradient-to-br blur-xl -inset-1 -z-1" />

        {/* Header */}
        <div className="mb-6 text-center">
          <div className="inline-flex items-center gap-2 border border-red-500/20 rounded-full bg-red-950/50 px-4 py-1.5">
            <span className="i-lucide-swords h-4 w-4 text-red-400" />
            <span className="text-sm text-red-400 font-bold tracking-wide">COMBAT</span>
          </div>
          <h2 className="mt-3 text-2xl text-white font-bold">{enemyName}</h2>
        </div>

        {/* Stats */}
        <div className="mb-6 space-y-4">
          <div className="glass-panel rounded-xl p-3">
            <div className="mb-2 flex items-center gap-2">
              <span className="i-lucide-skull h-4 w-4 text-red-400" />
              <span className="text-xs text-white/70">Enemy</span>
            </div>
            <CombatBar label="HP" value={enemyHp} color="red" />
          </div>

          <div className="glass-panel rounded-xl p-3">
            <div className="mb-2 flex items-center gap-2">
              <span className="i-lucide-shield h-4 w-4 text-emerald-400" />
              <span className="text-xs text-white/70">You</span>
            </div>
            <CombatBar label="HP" value={playerHp} color="green" />
          </div>
        </div>

        {/* Actions */}
        <div className="grid grid-cols-2 gap-3">
          <Button variant="solid" onClick={onAttack} className="group relative overflow-hidden">
            <span className="relative z-1 flex items-center justify-center gap-2">
              <span className="i-lucide-sword h-4 w-4" />
              Attack
            </span>
            <span className="absolute inset-0 translate-x-[-100%] from-red-600/0 via-red-500/30 to-red-600/0 bg-gradient-to-r transition-transform duration-500 group-hover:translate-x-[100%]" />
          </Button>
          <Button variant="hollow" onClick={onDefend} className="group relative overflow-hidden">
            <span className="relative z-1 flex items-center justify-center gap-2">
              <span className="i-lucide-shield h-4 w-4" />
              Defend
            </span>
            <span className="absolute inset-0 translate-x-[-100%] from-blue-600/0 via-blue-500/20 to-blue-600/0 bg-gradient-to-r transition-transform duration-500 group-hover:translate-x-[100%]" />
          </Button>
        </div>

        {/* Decorative corners */}
        <div className="absolute left-2 top-2 h-4 w-4 border-l-2 border-t-2 border-red-500/30 rounded-tl" />
        <div className="absolute right-2 top-2 h-4 w-4 border-r-2 border-t-2 border-red-500/30 rounded-tr" />
        <div className="absolute bottom-2 left-2 h-4 w-4 border-b-2 border-l-2 border-red-500/30 rounded-bl" />
        <div className="absolute bottom-2 right-2 h-4 w-4 border-b-2 border-r-2 border-red-500/30 rounded-br" />
      </div>
    </div>
  );
}
