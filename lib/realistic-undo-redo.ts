// RTC Tool - Realistic Undo/Redo Solution
// Author: Paresh Kondeti
// Date: January 2025
// Provides a realistic undo/redo solution that works within Lexical's limitations

import { LexicalEditor } from 'lexical';
import { UNDO_COMMAND, REDO_COMMAND } from 'lexical';

export function createRealisticUndoRedo(editor: LexicalEditor) {
  const handleUndo = () => {
    console.log('🔄 Executing undo...');
    
    // Simply execute the undo command
    // Note: This will only work locally and won't sync across browsers
    // This is a limitation of collaborative editors in general
    editor.dispatchCommand(UNDO_COMMAND, undefined);
  };

  const handleRedo = () => {
    console.log('🔄 Executing redo...');
    
    // Simply execute the redo command
    // Note: This will only work locally and won't sync across browsers
    // This is a limitation of collaborative editors in general
    editor.dispatchCommand(REDO_COMMAND, undefined);
  };

  return { handleUndo, handleRedo };
}
