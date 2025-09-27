// RTC Tool - Simple Working Persistence
// Author: Paresh Kondeti
// Date: January 2025
// Provides simple autosave without complex undo/redo persistence

import { useEffect, useRef } from 'react';
import { LexicalEditor } from 'lexical';

interface SimplePersistenceOptions {
  roomId: string;
  userEmail: string;
  intervalMs?: number; // Default 60 seconds
  enabled?: boolean; // Default true
}

export function useSimplePersistence(
  editor: LexicalEditor | null,
  options: SimplePersistenceOptions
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

  // Initialize autosave after a delay
  useEffect(() => {
    if (!editor || !enabled || isInitialized.current) return;

    // Wait for editor to be fully initialized
    const initTimer = setTimeout(() => {
      console.log('🔄 Initializing simple autosave...');
      isInitialized.current = true;
      
      // Set up autosave interval
      intervalRef.current = setInterval(saveEditorState, intervalMs);
    }, 2000); // Wait 2 seconds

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
