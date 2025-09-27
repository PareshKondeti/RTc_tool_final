// RTC Tool - Simple Autosave Hook (Yjs-Compatible)
// Author: Paresh Kondeti
// Date: January 2025
// Provides simple autosave that doesn't interfere with Yjs/Liveblocks

import { useEffect, useRef } from 'react';
import { LexicalEditor } from 'lexical';

interface UseYjsPersistenceOptions {
  roomId: string;
  userEmail: string;
  intervalMs?: number; // Default 60 seconds
  enabled?: boolean; // Default true
}

export function useYjsPersistence(
  editor: LexicalEditor | null,
  options: UseYjsPersistenceOptions
) {
  const { roomId, userEmail, intervalMs = 60000, enabled = true } = options;
  const lastSavedContent = useRef<string>('');
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const isInitialized = useRef<boolean>(false);

  const saveEditorState = async () => {
    if (!editor || !enabled) return;

    try {
      const editorState = editor.getEditorState();
      const contentJson = JSON.stringify(editorState.toJSON());
      
      // Only save if content has actually changed
      if (contentJson === lastSavedContent.current) {
        return;
      }

      console.log('💾 Autosaving editor state...');
      
      const response = await fetch('/api/versions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          roomId,
          authorEmail: userEmail,
          content: contentJson,
          title: 'Autosave',
        }),
      });

      if (response.ok) {
        lastSavedContent.current = contentJson;
        console.log('✅ Autosave successful');
      } else {
        console.error('❌ Autosave failed:', response.statusText);
      }
    } catch (error) {
      console.error('❌ Autosave error:', error);
    }
  };

  // Initialize autosave after a delay to let Yjs initialize
  useEffect(() => {
    if (!editor || !enabled || isInitialized.current) return;

    // Wait for Yjs to initialize and sync
    const initTimer = setTimeout(() => {
      console.log('🔄 Initializing autosave...');
      isInitialized.current = true;
      
      // Set up autosave interval
      intervalRef.current = setInterval(saveEditorState, intervalMs);
    }, 3000); // Wait 3 seconds for Yjs to fully initialize

    // Save on page unload
    const handleBeforeUnload = () => {
      saveEditorState();
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      clearTimeout(initTimer);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [editor, roomId, userEmail, intervalMs, enabled]);

  return {
    saveEditorState,
    isInitialized: isInitialized.current,
  };
}
