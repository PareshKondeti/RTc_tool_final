// RTC Tool - Sync-Aware Undo/Redo
// Author: Paresh Kondeti
// Date: January 2025
// Ensures undo/redo operations sync across browsers

import { LexicalEditor } from 'lexical';
import { UNDO_COMMAND, REDO_COMMAND } from 'lexical';

export function createSyncAwareUndoRedo(editor: LexicalEditor) {
  const handleUndo = () => {
    console.log('🔄 Executing sync-aware undo...');
    
    // Execute the undo command normally
    // Liveblocks will automatically sync the content changes
    editor.dispatchCommand(UNDO_COMMAND, undefined);
  };

  const handleRedo = () => {
    console.log('🔄 Executing sync-aware redo...');
    
    // Execute the redo command normally
    // Liveblocks will automatically sync the content changes
    editor.dispatchCommand(REDO_COMMAND, undefined);
  };

  return { handleUndo, handleRedo };
}
