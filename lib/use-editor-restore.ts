// RTC Tool - Editor State Restore Hook
// Author: Paresh Kondeti
// Date: January 2025
// Restores editor state from saved versions (DISABLED to avoid Yjs conflicts)

import { useEffect, useState } from 'react';
import { LexicalEditor } from 'lexical';

interface UseEditorRestoreOptions {
  roomId: string;
  enabled?: boolean; // Default false to avoid Yjs conflicts
}

export function useEditorRestore(
  editor: LexicalEditor | null,
  options: UseEditorRestoreOptions
) {
  const { roomId, enabled = false } = options; // Disabled by default
  const [isRestored, setIsRestored] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const restoreEditorState = async () => {
    if (!editor || !enabled || isRestored) return;

    setIsLoading(true);
    
    try {
      console.log('🔄 Restoring editor state from saved version...');
      
      // Get the latest version
      const response = await fetch(`/api/versions?roomId=${roomId}`);
      const data = await response.json();

      if (data.ok && data.versions && data.versions.length > 0) {
        // Get the latest version content
        const latestVersion = data.versions[0];
        const versionResponse = await fetch(`/api/versions?versionId=${latestVersion.id}`);
        const versionData = await versionResponse.json();

        if (versionData.ok && versionData.version && versionData.version.content_json) {
          const savedContent = versionData.version.content_json;
          
          // Apply the saved state to the editor
          editor.update(() => {
            try {
              const editorState = editor.parseEditorState(savedContent);
              editor.setEditorState(editorState);
              console.log('✅ Editor state restored successfully');
              setIsRestored(true);
            } catch (error) {
              console.error('❌ Failed to parse saved editor state:', error);
            }
          });
        } else {
          console.log('📭 No saved content found');
          setIsRestored(true);
        }
      } else {
        console.log('📭 No saved versions found');
        setIsRestored(true);
      }
    } catch (error) {
      console.error('❌ Failed to restore editor state:', error);
      setIsRestored(true);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (editor && enabled && !isRestored) {
      // Small delay to ensure editor is fully initialized
      const timer = setTimeout(restoreEditorState, 100);
      return () => clearTimeout(timer);
    }
  }, [editor, roomId, enabled, isRestored]);

  return {
    isRestored,
    isLoading,
    restoreEditorState,
  };
}
