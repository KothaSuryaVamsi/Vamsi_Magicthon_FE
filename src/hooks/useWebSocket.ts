import { useEffect, useRef, useCallback, useState } from "react";
import { WS_BASE_URL, WS_RECONNECT_DELAYS_MS } from "../constants";

interface WSMessage {
  type: string;
  reaction_type: string;
  all_reactions: Record<string, number>;
}

export function useWebSocket(shareId: string | null, onMessage: (msg: WSMessage) => void) {
  const wsRef = useRef<WebSocket | null>(null);
  const retriesRef = useRef(0);
  const [connected, setConnected] = useState(false);

  const connect = useCallback(() => {
    if (!shareId) return;

    const ws = new WebSocket(`${WS_BASE_URL}/ws/memes/${shareId}/`);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      retriesRef.current = 0;
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as WSMessage;
        onMessage(data);
      } catch {
        // Ignore malformed messages
      }
    };

    ws.onclose = () => {
      setConnected(false);
      const delay = WS_RECONNECT_DELAYS_MS[
        Math.min(retriesRef.current, WS_RECONNECT_DELAYS_MS.length - 1)
      ];
      retriesRef.current += 1;
      setTimeout(connect, delay);
    };

    ws.onerror = () => ws.close();
  }, [shareId, onMessage]);

  useEffect(() => {
    connect();
    return () => {
      wsRef.current?.close();
    };
  }, [connect]);

  return { connected };
}
