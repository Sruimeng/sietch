import { useEffect, useRef, useState } from 'react';

interface BackgroundStageProps {
  url: string;
  timeOfDay?: 'day' | 'night' | 'dusk';
  mood?: 'calm' | 'tense' | 'mystical';
}

const CROSSFADE_DURATION_MS = 1000;

export function BackgroundStage({
  url,
  timeOfDay = 'day',
  mood = 'calm',
}: BackgroundStageProps): React.JSX.Element {
  const [currentUrl, setCurrentUrl] = useState(url);
  const [prevUrl, setPrevUrl] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Time of day color overlays
  const timeOverlay: Record<string, string> = {
    day: 'bg-transparent',
    night: 'bg-slate-950/40',
    dusk: 'bg-gradient-to-b from-orange-950/20 via-purple-950/30 to-slate-950/50',
  };

  // Mood-based ambient effects
  const moodGradient: Record<string, string> = {
    calm: 'from-slate-950/0 via-slate-950/20 to-slate-950/60',
    tense: 'from-red-950/10 via-slate-950/30 to-slate-950/70',
    mystical: 'from-purple-950/20 via-blue-950/30 to-slate-950/60',
  };

  useEffect(() => {
    if (url === currentUrl) return;

    const img = new Image();
    img.src = url;
    img.onload = () => {
      setPrevUrl(currentUrl);
      setCurrentUrl(url);
      setTimeout(() => setPrevUrl(null), CROSSFADE_DURATION_MS);
    };
  }, [url, currentUrl]);

  // Particle effect for mystical mood
  useEffect(() => {
    if (mood !== 'mystical' || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const particles: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      size: number;
      alpha: number;
    }> = [];
    const particleCount = 50;

    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.5,
        vy: -Math.random() * 0.5 - 0.2,
        size: Math.random() * 2 + 1,
        alpha: Math.random() * 0.5 + 0.2,
      });
    }

    let animationId: number;
    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;

        if (p.y < 0) {
          p.y = canvas.height;
          p.x = Math.random() * canvas.width;
        }
        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(147, 197, 253, ${p.alpha})`;
        ctx.fill();
      });

      animationId = requestAnimationFrame(animate);
    };

    animate();
    return () => cancelAnimationFrame(animationId);
  }, [mood]);

  return (
    <div className="fixed inset-0 layer-background overflow-hidden">
      {/* L0: Base Image Layer */}
      {prevUrl && (
        <img
          src={prevUrl}
          className="absolute inset-0 h-full w-full animate-fade-out object-cover"
          alt=""
        />
      )}
      <img
        src={currentUrl}
        className="absolute inset-0 h-full w-full animate-fade-in object-cover"
        alt=""
      />

      {/* L1: Time of Day Overlay */}
      <div
        className={`absolute inset-0 ${timeOverlay[timeOfDay]} transition-colors duration-1000`}
      />

      {/* L2: Mood Gradient Overlay */}
      <div
        className={`absolute inset-0 bg-gradient-to-t ${moodGradient[mood]} transition-all duration-1000`}
      />

      {/* L3: Vignette Effect */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(2,6,23,0.4)_70%,rgba(2,6,23,0.8)_100%)]" />

      {/* L4: Particle Canvas (for mystical mood) */}
      {mood === 'mystical' && (
        <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 layer-particles" />
      )}

      {/* L5: Scanline Effect (subtle) */}
      <div className="bg-scanlines pointer-events-none absolute inset-0 opacity-[0.02]" />

      {/* L6: Grain Texture */}
      <div className="bg-noise pointer-events-none absolute inset-0 opacity-[0.03] mix-blend-overlay" />
    </div>
  );
}
