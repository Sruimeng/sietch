import { useEffect } from 'react';

interface DamageFloatProps {
  damage: number;
  onComplete: () => void;
}

export function DamageFloat({ damage, onComplete }: DamageFloatProps): React.JSX.Element {
  useEffect(() => {
    const timer = setTimeout(onComplete, 1000);
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <span className="animate-damage-float pointer-events-none absolute text-2xl text-red-500 font-mono text-stroke-white">
      -{damage}
    </span>
  );
}
