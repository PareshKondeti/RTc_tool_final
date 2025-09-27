// RTC Tool - Persistent History
// Author: Paresh Kondeti
// Date: January 2025
// Saves and restores undo/redo history across page refreshes

import { LexicalEditor } from 'lexical';

interface HistoryState {
  undoStack: any[];
  redoStack: any[];
  timestamp: number;
}

export function createPersistentHistory(editor: LexicalEditor, roomId: string) {
  const STORAGE_KEY = `lexical_history_${roomId}`;
  
  // Save current history state
  const saveHistory = () => {
    try {
      const editorState = editor.getEditorState();
      const historyState = editorState._historyState;
      
      if (historyState) {
        const state: HistoryState = {
          undoStack: historyState.undoStack || [],
          redoStack: historyState.redoStack || [],
          timestamp: Date.now()
        };
        
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        console.log('💾 History state saved');
      }
    } catch (error) {
      console.error('❌ Failed to save history:', error);
    }
  };
  
  // Restore history state
  const restoreHistory = () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const state: HistoryState = JSON.parse(saved);
        
        // Only restore if it's recent (within 1 hour)
        const isRecent = Date.now() - state.timestamp < 3600000; // 1 hour
        
        if (isRecent && (state.undoStack.length > 0 || state.redoStack.length > 0)) {
          console.log('🔄 Restoring history state...');
          
          // Note: Lexical doesn't provide a direct way to restore history
          // This is a limitation of the current approach
          console.log('⚠️ History restoration not fully supported by Lexical');
        }
      }
    } catch (error) {
      console.error('❌ Failed to restore history:', error);
    }
  };
  
  // Save history periodically and on page unload
  const setupHistoryPersistence = () => {
    // Save every 30 seconds
    const interval = setInterval(saveHistory, 30000);
    
    // Save on page unload
    const handleBeforeUnload = () => {
      saveHistory();
    };
    
    window.addEventListener('beforeunload', handleBeforeUnload);
    
    return () => {
      clearInterval(interval);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  };
  
  return {
    saveHistory,
    restoreHistory,
    setupHistoryPersistence
  };
}
