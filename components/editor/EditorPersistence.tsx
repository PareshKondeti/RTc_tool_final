// RTC Tool - Editor Persistence Component
// Author: Paresh Kondeti
// Date: January 2025
// Handles simple autosave functionality

import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { useSimplePersistence } from '@/lib/simple-working-persistence';

interface EditorPersistenceProps {
  roomId: string;
  userEmail: string;
}

export function EditorPersistence({ roomId, userEmail }: EditorPersistenceProps) {
  const [editor] = useLexicalComposerContext();

  // Set up simple autosave (every 60 seconds)
  useSimplePersistence(editor, {
    roomId,
    userEmail,
    intervalMs: 60000,
    enabled: true,
  });

  return null; // This component doesn't render anything
}
