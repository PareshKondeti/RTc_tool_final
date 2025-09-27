// RTC Tool - Simple Autosave Hook
// Author: Paresh Kondeti
// Date: January 2025
// Provides simple autosave functionality for editor state

import { useEffect, useRef } from 'react';
import { LexicalEditor } from 'lexical';

interface UseAutosaveOptions {
  roomId: string;
  userEmail: string;
  intervalMs?: number; // Default 30 seconds
  enabled?: boolean; // Default true
}

export function useAutosave(
  editor: LexicalEditor | null,
  options: UseAutosaveOptions
) {
  const { roomId, userEmail, intervalMs = 60000, enabled = true } = options; // 60 seconds instead of 30
  const lastSavedContent = useRef<string>('');
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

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
          title: 'Autosave', // You might want to get this from somewhere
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

  useEffect(() => {
    if (!editor || !enabled) return;

    // Set up autosave interval
    intervalRef.current = setInterval(saveEditorState, intervalMs);

    // Save on page unload
    const handleBeforeUnload = () => {
      saveEditorState();
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [editor, roomId, userEmail, intervalMs, enabled]);

  return {
    saveEditorState,
  };
}
