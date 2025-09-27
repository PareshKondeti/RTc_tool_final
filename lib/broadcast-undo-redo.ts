// RTC Tool - Broadcast Undo/Redo
// Author: Paresh Kondeti
// Date: January 2025
// Broadcasts undo/redo content changes across browsers

import { LexicalEditor } from 'lexical';
import { UNDO_COMMAND, REDO_COMMAND } from 'lexical';

export function createBroadcastUndoRedo(editor: LexicalEditor) {
  const handleUndo = () => {
    console.log('🔄 Executing broadcast undo...');
    
    // Get current content before undo
    const beforeContent = editor.getEditorState().toJSON();
    
    // Execute the undo command
    editor.dispatchCommand(UNDO_COMMAND, undefined);
    
    // Get content after undo
    setTimeout(() => {
      const afterContent = editor.getEditorState().toJSON();
      
      // If content actually changed, force a sync
      if (JSON.stringify(beforeContent) !== JSON.stringify(afterContent)) {
        console.log('📡 Content changed from undo, forcing sync...');
        
        // Force Liveblocks to sync by making a small update
        editor.update(() => {
          // This will trigger Liveblocks to broadcast the change
          const root = editor.getEditorState()._nodeMap.get('root');
          if (root) {
            root.markDirty();
          }
        });
      }
    }, 50);
  };

  const handleRedo = () => {
    console.log('🔄 Executing broadcast redo...');
    
    // Get current content before redo
    const beforeContent = editor.getEditorState().toJSON();
    
    // Execute the redo command
    editor.dispatchCommand(REDO_COMMAND, undefined);
    
    // Get content after redo
    setTimeout(() => {
      const afterContent = editor.getEditorState().toJSON();
      
      // If content actually changed, force a sync
      if (JSON.stringify(beforeContent) !== JSON.stringify(afterContent)) {
        console.log('📡 Content changed from redo, forcing sync...');
        
        // Force Liveblocks to sync by making a small update
        editor.update(() => {
          // This will trigger Liveblocks to broadcast the change
          const root = editor.getEditorState()._nodeMap.get('root');
          if (root) {
            root.markDirty();
          }
        });
      }
    }, 50);
  };

  return { handleUndo, handleRedo };
}
