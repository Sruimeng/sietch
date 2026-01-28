import type {
  ArchiveEvent,
  DungeonRequest,
  DungeonSSEHandlers,
  ErrorEvent,
  StateDiffEvent,
  StreamEndEvent,
  StreamEvent,
} from '@/types/api';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

interface DungeonClientConfig {
  baseUrl?: string;
  timeout?: number;
  maxRetries?: number;
  retryDelay?: number;
}

export class DungeonClient {
  private baseUrl: string;
  private timeout: number;
  private maxRetries: number;
  private retryDelay: number;
  private abortController: AbortController | null = null;
  private retryCount = 0;

  constructor(config: DungeonClientConfig = {}) {
    this.baseUrl = config.baseUrl ?? API_BASE_URL;
    this.timeout = config.timeout ?? 30000;
    this.maxRetries = config.maxRetries ?? 3;
    this.retryDelay = config.retryDelay ?? 1000;
  }

  async submitAction(request: DungeonRequest, handlers: DungeonSSEHandlers): Promise<void> {
    this.abortController = new AbortController();
    this.retryCount = 0;

    await this.executeRequest(request, handlers);
  }

  private async executeRequest(
    request: DungeonRequest,
    handlers: DungeonSSEHandlers,
  ): Promise<void> {
    const timeoutId = setTimeout(() => {
      this.abortController?.abort();
    }, this.timeout);

    try {
      const response = await fetch(`${this.baseUrl}/api/v1/dungeon/turn`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
        },
        body: JSON.stringify(request),
        signal: this.abortController?.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      if (!response.body) {
        throw new Error('Response body is null');
      }

      await this.processStream(response.body, handlers);
      handlers.onComplete();
    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof DOMException && error.name === 'AbortError') {
        handlers.onError({ agent: 'client', error: 'Request timeout' });
        return;
      }

      // Retry logic
      if (this.retryCount < this.maxRetries) {
        this.retryCount++;
        const delay = this.retryDelay * Math.pow(2, this.retryCount - 1);
        await new Promise((resolve) => setTimeout(resolve, delay));
        await this.executeRequest(request, handlers);
        return;
      }

      handlers.onError({
        agent: 'client',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  private async processStream(
    body: ReadableStream<Uint8Array>,
    handlers: DungeonSSEHandlers,
  ): Promise<void> {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        let currentEvent = '';
        let currentData = '';

        for (const line of lines) {
          if (line.startsWith('event:')) {
            currentEvent = line.slice(6).trim();
          } else if (line.startsWith('data:')) {
            currentData = line.slice(5).trim();
          } else if (line === '' && currentEvent && currentData) {
            this.handleEvent(currentEvent, currentData, handlers);
            currentEvent = '';
            currentData = '';
          }
        }
      }
    } finally {
      reader.releaseLock();
    }
  }

  private handleEvent(event: string, data: string, handlers: DungeonSSEHandlers): void {
    try {
      const parsed = JSON.parse(data);

      switch (event) {
        case 'state_diff':
          handlers.onStateDiff(parsed as StateDiffEvent);
          break;
        case 'stream':
          handlers.onStream(parsed as StreamEvent);
          break;
        case 'stream_end':
          handlers.onStreamEnd(parsed as StreamEndEvent);
          break;
        case 'archive':
          handlers.onArchive(parsed as ArchiveEvent);
          break;
        case 'error':
          handlers.onError(parsed as ErrorEvent);
          break;
        default:
        // Unknown event type - ignored per protocol spec
      }
    } catch {
      handlers.onError({ agent: 'client', error: 'Failed to parse SSE data' });
    }
  }

  abort(): void {
    this.abortController?.abort();
    this.abortController = null;
  }
}

// Singleton instance
let clientInstance: DungeonClient | null = null;

export function getDungeonClient(config?: DungeonClientConfig): DungeonClient {
  if (!clientInstance) {
    clientInstance = new DungeonClient(config);
  }
  return clientInstance;
}
