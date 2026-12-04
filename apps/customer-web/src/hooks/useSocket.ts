import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:5000';

export function useSocket(room?: string) {
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    const socket = io(SOCKET_URL, { transports: ['websocket', 'polling'] });
    socketRef.current = socket;

    if (room) {
      socket.emit('join:room', room);
    }

    return () => {
      socket.disconnect();
    };
  }, [room]);

  return socketRef;
}
