import type { NarrativeMessage } from '@/types/game';
import { useEffect, useRef, useState, type FormEvent } from 'react';

interface NarrativeConsoleProps {
  messages: NarrativeMessage[];
  onInput: (text: string) => void;
  locked: boolean;
}

const speakerColors: Record<string, string> = {
  system: 'text-slate-400',
  narrator: 'text-purple-400',
  npc: 'text-amber-400',
  player: 'text-cyan-400',
  enemy: 'text-red-400',
};

function MessageBubble({ msg }: { msg: NarrativeMessage }) {
  const colorClass = msg.speaker
    ? speakerColors[msg.speaker.toLowerCase()] || 'text-amber-400'
    : '';

  return (
    <div className="group animate-fade-in">
      <div className="flex items-start gap-2">
        {msg.speaker && (
          <span className={`${colorClass} font-semibold text-sm shrink-0`}>{msg.speaker}:</span>
        )}
        <span className="text-white/85 leading-relaxed">{msg.text}</span>
      </div>
    </div>
  );
}

export function NarrativeConsole({
  messages,
  onInput,
  locked,
}: NarrativeConsoleProps): React.JSX.Element {
  const [input, setInput] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    }
  }, [messages]);

  const handleSubmit = (e: FormEvent): void => {
    e.preventDefault();
    if (!input.trim() || locked) return;

    onInput(input);
    setInput('');
  };

  return (
    <div className="fixed bottom-4 left-1/2 layer-ui max-w-2xl w-full px-4 -translate-x-1/2">
      <div
        className={`glass-card rounded-2xl overflow-hidden transition-all duration-300 ${isFocused ? 'ring-1 ring-white/20' : ''}`}
      >
        {/* Message Area */}
        <div ref={scrollRef} className="h-52 overflow-y-auto p-4 scrollbar-thin space-y-3">
          {messages.length === 0 ? (
            <div className="h-full flex items-center justify-center">
              <span className="text-sm text-white/30">Your adventure awaits...</span>
            </div>
          ) : (
            messages.map((msg) => <MessageBubble key={msg.id} msg={msg} />)
          )}

          {/* Typing indicator when locked */}
          {locked && (
            <div className="flex items-center gap-2 text-white/40">
              <div className="flex gap-1">
                <span
                  className="h-1.5 w-1.5 animate-bounce rounded-full bg-white/40"
                  style={{ animationDelay: '0ms' }}
                />
                <span
                  className="h-1.5 w-1.5 animate-bounce rounded-full bg-white/40"
                  style={{ animationDelay: '150ms' }}
                />
                <span
                  className="h-1.5 w-1.5 animate-bounce rounded-full bg-white/40"
                  style={{ animationDelay: '300ms' }}
                />
              </div>
              <span className="text-xs">Processing...</span>
            </div>
          )}
        </div>

        {/* Input Area */}
        <form onSubmit={handleSubmit} className="relative">
          <div className="absolute inset-x-0 top-0 h-px from-transparent via-white/10 to-transparent bg-gradient-to-r" />
          <div className="flex items-center gap-3 p-3">
            <span className="shrink-0 text-sm text-white/30">{'>'}</span>
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              disabled={locked}
              placeholder={locked ? 'Waiting for response...' : 'What do you do?'}
              className="flex-1 bg-transparent text-sm text-white/90 outline-none placeholder:text-white/30"
            />
            <button
              type="submit"
              disabled={locked || !input.trim()}
              className="rounded-lg bg-white/5 p-2 transition-colors hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-white/5"
            >
              <span className="i-lucide-send-horizontal h-4 w-4 text-white/70" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
