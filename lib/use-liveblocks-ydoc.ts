// RTC Tool - Liveblocks Y.Doc Access Hook
// Author: Paresh Kondeti
// Date: January 2025
// Provides access to Y.Doc from Liveblocks for persistent undo/redo

import { useEffect, useState } from 'react';
import { useRoom } from '@liveblocks/react';
import * as Y from 'yjs';

export function useLiveblocksYDoc() {
  const [ydoc, setYdoc] = useState<Y.Doc | null>(null);
  const [isReady, setIsReady] = useState(false);
  const room = useRoom();

  useEffect(() => {
    const initializeYDoc = () => {
      try {
        // Access the Y.Doc from Liveblocks room
        if (room && (room as any).ydoc) {
          const doc = (room as any).ydoc;
          setYdoc(doc);
          setIsReady(true);
          console.log('Y.Doc accessed from Liveblocks for persistent undo/redo');
        } else {
          // Fallback: create a new Y.Doc and sync with Liveblocks
          const doc = new Y.Doc();
          
          // Try to get the Liveblocks provider to sync
          if (room && (room as any).provider) {
            const provider = (room as any).provider;
            provider.connect();
            provider.on('sync', () => {
              console.log('Liveblocks Y.Doc synced');
            });
          }
          
          setYdoc(doc);
          setIsReady(true);
          console.log('Y.Doc created as fallback for persistent undo/redo');
        }
      } catch (error) {
        console.error('Failed to initialize Y.Doc:', error);
        // Create fallback Y.Doc
        const doc = new Y.Doc();
        setYdoc(doc);
        setIsReady(true);
      }
    };

    if (room) {
      initializeYDoc();
    }
  }, [room]);

  return { ydoc, isReady };
}
