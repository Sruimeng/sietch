export type BroadcastMessage =
  | { type: 'DB_UPDATED'; sessionId: string }
  | { type: 'SESSION_LOCKED'; sessionId: string }
  | { type: 'SESSION_UNLOCKED'; sessionId: string };

type MessageCallback = (msg: BroadcastMessage) => void;

class SessionBroadcast {
  private channel: BroadcastChannel;
  private listeners = new Map<string, MessageCallback>();

  constructor() {
    this.channel = new BroadcastChannel('dungeon-session');
    this.channel.onmessage = (e) => this.handleMessage(e.data);
  }

  notify(message: BroadcastMessage): void {
    this.channel.postMessage(message);
  }

  subscribe(id: string, callback: MessageCallback): () => void {
    this.listeners.set(id, callback);
    return () => this.listeners.delete(id);
  }

  private handleMessage(msg: BroadcastMessage): void {
    this.listeners.forEach((callback) => callback(msg));
  }

  destroy(): void {
    this.channel.close();
  }
}

export const sessionBroadcast = new SessionBroadcast();
