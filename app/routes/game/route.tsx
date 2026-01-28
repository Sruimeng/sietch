import { BackgroundStage } from '@/components/game/background-stage';
import { CombatCard } from '@/components/game/combat-card';
import { LoadingScreen, NoSessionError, SessionNotFound } from '@/components/game/error-screens';
import { NarrativeConsole } from '@/components/game/narrative-console';
import { PlayerHUD } from '@/components/game/player-hud';
import { SystemMenu } from '@/components/game/system-menu';
import { useDungeon } from '@/hooks/useDungeon';
import { useSession } from '@/hooks/useSession';
import { useSessionSync } from '@/hooks/useSessionSync';
import type { CombatUIState, NarrativeMessage, PlayerUIState } from '@/types/game';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';

import type { Session } from '@/types';

interface GameMainProps {
  sessionId: string;
  session: Session;
}

function GameMain({ sessionId, session }: GameMainProps): React.JSX.Element {
  const { state, submitAction } = useDungeon(sessionId, {
    initialState: {
      gameState: session.game_state,
      chatHistory: session.chat_history ?? [],
    },
  });

  useSessionSync({ sessionId, state });

  const [menuOpen, setMenuOpen] = useState(false);

  // Keyboard shortcut for menu
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Convert API state to UI state
  const playerUI: PlayerUIState = useMemo(
    () => ({
      hp: state.gameState.player.hp,
      hpMax: state.gameState.player.max_hp,
      mp: state.gameState.player.mp,
      mpMax: state.gameState.player.max_mp,
      gold: 0,
      level: 1,
      avatar: '/images/default-avatar.png',
    }),
    [state.gameState.player],
  );

  // Convert narrative buffer + chat history to messages
  const messages: NarrativeMessage[] = useMemo(() => {
    const msgs: NarrativeMessage[] = [];

    // Add chat history
    state.chatHistory.forEach((msg, i) => {
      if (msg.role === 'system') {
        msgs.push({
          id: `history-${i}`,
          text: msg.content,
          speaker: 'System',
        });
      } else if (msg.role === 'user') {
        msgs.push({
          id: `history-${i}`,
          text: msg.content,
          speaker: 'You',
        });
      } else {
        msgs.push({
          id: `history-${i}`,
          text: msg.content,
          speaker: 'Narrator',
        });
      }
    });

    // Add current streaming buffer
    if (state.narrativeBuffer) {
      msgs.push({
        id: 'streaming',
        text: state.narrativeBuffer,
        speaker: 'Narrator',
      });
    }

    return msgs;
  }, [state.chatHistory, state.narrativeBuffer]);

  // Combat UI state
  const combat: CombatUIState = useMemo(
    () => ({
      visible: state.gameState.combat !== null,
      enemyName: state.gameState.combat?.enemy_name || 'Unknown',
      enemyHp: state.gameState.combat
        ? Math.round(
            (state.gameState.combat.enemy_hp / (state.gameState.combat.enemy_max_hp || 100)) * 100,
          )
        : 0,
      playerHp: Math.round((state.gameState.player.hp / state.gameState.player.max_hp) * 100),
    }),
    [state.gameState.combat, state.gameState.player],
  );

  // Determine background based on location
  const bgUrl = useMemo(() => {
    const location = state.gameState.player.location.toLowerCase();
    if (location.includes('森林') || location.includes('forest')) {
      return '/images/bg-forest.jpg';
    }
    if (location.includes('洞穴') || location.includes('cave')) {
      return '/images/bg-cave.jpg';
    }
    if (location.includes('城镇') || location.includes('town')) {
      return '/images/bg-town.jpg';
    }
    return '/images/bg-guild.jpg';
  }, [state.gameState.player.location]);

  // Determine mood based on combat state
  const mood = state.gameState.combat ? 'tense' : 'calm';

  const handleInput = async (text: string): Promise<void> => {
    await submitAction(text);
  };

  return (
    <div className="relative h-screen w-full overflow-hidden">
      <BackgroundStage url={bgUrl} mood={mood} />
      <PlayerHUD state={playerUI} />
      <NarrativeConsole messages={messages} onInput={handleInput} locked={state.isStreaming} />
      <CombatCard {...combat} />

      {/* Menu button */}
      <button
        onClick={() => setMenuOpen(true)}
        className="fixed right-4 top-4 layer-ui glass-card rounded-xl p-3 transition-colors hover:bg-white/10"
        aria-label="Open menu"
      >
        <span className="i-lucide-menu h-5 w-5 text-white/70" />
      </button>

      {/* Action Options */}
      {!state.isStreaming && state.nextOptions.length > 0 && (
        <div className="fixed bottom-72 left-1/2 layer-ui max-w-2xl flex flex-wrap justify-center gap-2 px-4 -translate-x-1/2">
          {state.nextOptions.slice(0, 5).map((option, i) => (
            <button
              key={i}
              onClick={() => submitAction(option)}
              className="glass-panel rounded-full px-4 py-2 text-sm text-white/80 transition-all hover:bg-white/10 hover:text-white"
            >
              {option}
            </button>
          ))}
        </div>
      )}

      {/* Error display */}
      {state.error && (
        <div className="animate-slide-down fixed left-1/2 top-20 layer-modal border border-red-500/30 rounded-lg bg-red-950/80 px-4 py-2 text-sm text-red-300 -translate-x-1/2">
          {state.error}
        </div>
      )}

      <SystemMenu sessionId={sessionId} open={menuOpen} onClose={() => setMenuOpen(false)} />
    </div>
  );
}

export default function GameRoute(): React.JSX.Element {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const sessionId = params.get('session');

  const { session, loading } = useSession(sessionId || '');

  if (!sessionId) {
    return <NoSessionError onBack={() => navigate('/')} />;
  }

  if (loading) {
    return <LoadingScreen />;
  }

  if (!session) {
    return <SessionNotFound onBack={() => navigate('/')} />;
  }

  return <GameMain sessionId={sessionId} session={session} />;
}
