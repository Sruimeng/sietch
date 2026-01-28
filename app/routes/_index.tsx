import { useCreateSession, useSessions } from '@/hooks/useSession';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

export default function Index() {
  const { t } = useTranslation('common');
  const navigate = useNavigate();
  const { create, creating } = useCreateSession();
  const { sessions, loading } = useSessions();

  const handleNewGame = async () => {
    const id = await create(t('game.new_adventure'));
    navigate(`/game?session=${id}`);
  };

  const handleContinue = (id: string) => {
    navigate(`/game?session=${id}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="flex flex-col items-center gap-4">
          <div className="h-8 w-8 animate-spin border-2 border-white/20 border-t-white/80 rounded-full" />
          <p className="text-sm text-white/50">{t('common.loading')}</p>
        </div>
      </div>
    );
  }

  const saveCount = sessions.length;

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden bg-slate-950 p-4">
      {/* Background Effects */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(59,130,246,0.1)_0%,transparent_50%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom,rgba(139,92,246,0.1)_0%,transparent_50%)]" />
      <div className="bg-noise pointer-events-none absolute inset-0 opacity-[0.02]" />

      {/* Main Card */}
      <div className="animate-scale-in relative max-w-md w-full glass-card rounded-3xl p-8 space-y-8">
        {/* Decorative glow */}
        <div className="absolute rounded-3xl from-blue-500/10 via-transparent to-purple-500/10 bg-gradient-to-br blur-xl -inset-1 -z-1" />

        {/* Header */}
        <div className="text-center space-y-2">
          <div className="mb-4 h-16 w-16 inline-flex items-center justify-center border border-white/10 rounded-2xl from-blue-500/20 to-purple-500/20 bg-gradient-to-br">
            <span className="i-lucide-castle h-8 w-8 text-white/80" />
          </div>
          <h1 className="text-3xl text-white font-bold tracking-wide">{t('game.title')}</h1>
          <p className="text-sm text-white/40">Infinite stories await</p>
        </div>

        {/* Actions */}
        <div className="space-y-4">
          {/* New Game Button */}
          <button
            onClick={handleNewGame}
            disabled={creating}
            className="group relative w-full overflow-hidden border border-white/10 rounded-xl from-blue-600/30 to-purple-600/30 bg-gradient-to-r px-6 py-4 transition-all duration-300 active:scale-[0.98] hover:scale-[1.02] disabled:cursor-not-allowed hover:border-white/20 hover:from-blue-600/40 hover:to-purple-600/40 disabled:opacity-50"
          >
            <div className="relative z-1 flex items-center justify-center gap-3">
              <span className="i-lucide-sparkles h-5 w-5 text-white/80 group-hover:animate-pulse" />
              <span className="text-lg text-white font-semibold">{t('game.new_adventure')}</span>
            </div>
            {/* Shimmer effect */}
            <span className="absolute inset-0 from-transparent via-white/10 to-transparent bg-gradient-to-r transition-transform duration-700 -translate-x-full group-hover:translate-x-full" />
          </button>

          {/* Saves Section */}
          {saveCount > 0 && (
            <div className="pt-2 space-y-3">
              <div className="flex items-center justify-between px-1 text-sm">
                <span className="text-white/50 font-medium">{t('game.continue')}</span>
                <span className="text-xs text-white/30">
                  {t('game.saves_count', { count: saveCount })}
                </span>
              </div>

              <div className="scrollbar-glass max-h-56 overflow-y-auto pr-1 space-y-2">
                {sessions.map((session, index) => (
                  <button
                    key={session.id}
                    onClick={() => handleContinue(session.id)}
                    className="group w-full glass-panel rounded-xl px-4 py-3 text-left transition-all duration-200 active:scale-[0.98] hover:border-white/10 hover:bg-white/[0.06]"
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0 flex items-center gap-3">
                        <div className="h-8 w-8 flex shrink-0 items-center justify-center rounded-lg bg-slate-800/80">
                          <span className="i-lucide-scroll h-4 w-4 text-white/50" />
                        </div>
                        <span className="truncate text-white/80 font-medium transition-colors group-hover:text-white">
                          {session.title}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="rounded-full bg-slate-800/60 px-2 py-0.5 text-xs text-white/40 font-mono">
                          T{session.turn_count}
                        </span>
                        <span className="i-lucide-chevron-right h-4 w-4 text-white/20 transition-all group-hover:translate-x-0.5 group-hover:text-white/50" />
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* No Saves */}
          {saveCount === 0 && (
            <div className="glass-panel rounded-xl px-4 py-6 text-center">
              <span className="i-lucide-book-open mx-auto mb-2 h-8 w-8 text-white/20" />
              <p className="text-sm text-white/40">{t('game.no_saves')}</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="pt-2 text-center">
          <p className="text-xs text-white/20">v0.1.0 Alpha</p>
        </div>
      </div>
    </div>
  );
}
