// RTC Tool - Custom Persistent Undo/Redo
// Author: Paresh Kondeti
// Date: January 2025
// Implements custom undo/redo that persists across page refreshes

import { LexicalEditor } from 'lexical';

interface UndoRedoEntry {
  id: string;
  timestamp: number;
  content: string; // Serialized editor state
  action: 'undo' | 'redo';
}

export function createCustomPersistentUndoRedo(editor: LexicalEditor, roomId: string) {
  const STORAGE_KEY = `custom_undo_redo_${roomId}`;
  const MAX_HISTORY = 50; // Limit history size
  
  let undoStack: UndoRedoEntry[] = [];
  let redoStack: UndoRedoEntry[] = [];
  
  // Load history from localStorage
  const loadHistory = () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const data = JSON.parse(saved);
        undoStack = data.undoStack || [];
        redoStack = data.redoStack || [];
        console.log(`🔄 Loaded ${undoStack.length} undo, ${redoStack.length} redo entries`);
      }
    } catch (error) {
      console.error('❌ Failed to load history:', error);
    }
  };
  
  // Save history to localStorage
  const saveHistory = () => {
    try {
      const data = {
        undoStack: undoStack.slice(-MAX_HISTORY), // Keep only recent entries
        redoStack: redoStack.slice(-MAX_HISTORY),
        timestamp: Date.now()
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      console.log('💾 History saved to localStorage');
    } catch (error) {
      console.error('❌ Failed to save history:', error);
    }
  };
  
  // Add current state to undo stack
  const addToUndoStack = () => {
    try {
      const editorState = editor.getEditorState();
      const content = JSON.stringify(editorState.toJSON());
      
      const entry: UndoRedoEntry = {
        id: `undo_${Date.now()}_${Math.random()}`,
        timestamp: Date.now(),
        content,
        action: 'undo'
      };
      
      undoStack.push(entry);
      
      // Clear redo stack when new action is performed
      redoStack = [];
      
      // Limit stack size
      if (undoStack.length > MAX_HISTORY) {
        undoStack = undoStack.slice(-MAX_HISTORY);
      }
      
      saveHistory();
      console.log(`📝 Added to undo stack (${undoStack.length} entries)`);
    } catch (error) {
      console.error('❌ Failed to add to undo stack:', error);
    }
  };
  
  // Custom undo function
  const handleUndo = () => {
    if (undoStack.length === 0) {
      console.log('⚠️ Nothing to undo');
      return;
    }
    
    try {
      // Get current state and add to redo stack
      const currentState = editor.getEditorState();
      const currentContent = JSON.stringify(currentState.toJSON());
      
      const redoEntry: UndoRedoEntry = {
        id: `redo_${Date.now()}_${Math.random()}`,
        timestamp: Date.now(),
        content: currentContent,
        action: 'redo'
      };
      
      redoStack.push(redoEntry);
      
      // Get previous state from undo stack
      const undoEntry = undoStack.pop()!;
      const previousContent = JSON.parse(undoEntry.content);
      
      // Restore the previous state
      editor.update(() => {
        editor.setEditorState(editor.parseEditorState(previousContent));
      });
      
      saveHistory();
      console.log(`↩️ Undo: restored state from ${new Date(undoEntry.timestamp).toLocaleTimeString()}`);
      
    } catch (error) {
      console.error('❌ Undo failed:', error);
    }
  };
  
  // Custom redo function
  const handleRedo = () => {
    if (redoStack.length === 0) {
      console.log('⚠️ Nothing to redo');
      return;
    }
    
    try {
      // Get current state and add to undo stack
      const currentState = editor.getEditorState();
      const currentContent = JSON.stringify(currentState.toJSON());
      
      const undoEntry: UndoRedoEntry = {
        id: `undo_${Date.now()}_${Math.random()}`,
        timestamp: Date.now(),
        content: currentContent,
        action: 'undo'
      };
      
      undoStack.push(undoEntry);
      
      // Get next state from redo stack
      const redoEntry = redoStack.pop()!;
      const nextContent = JSON.parse(redoEntry.content);
      
      // Restore the next state
      editor.update(() => {
        editor.setEditorState(editor.parseEditorState(nextContent));
      });
      
      saveHistory();
      console.log(`↪️ Redo: restored state from ${new Date(redoEntry.timestamp).toLocaleTimeString()}`);
      
    } catch (error) {
      console.error('❌ Redo failed:', error);
    }
  };
  
  // Check if undo/redo is possible
  const canUndo = () => undoStack.length > 0;
  const canRedo = () => redoStack.length > 0;
  
  // Setup auto-save on content changes
  const setupAutoSave = () => {
    const unsubscribe = editor.registerUpdateListener(({ editorState }) => {
      // Debounce: only save after user stops typing for 2 seconds
      clearTimeout((window as any).undoRedoSaveTimeout);
      (window as any).undoRedoSaveTimeout = setTimeout(() => {
        addToUndoStack();
      }, 2000);
    });
    
    return unsubscribe;
  };
  
  // Initialize
  loadHistory();
  
  return {
    handleUndo,
    handleRedo,
    canUndo,
    canRedo,
    setupAutoSave,
    addToUndoStack,
    undoStack: () => undoStack,
    redoStack: () => redoStack
  };
}
