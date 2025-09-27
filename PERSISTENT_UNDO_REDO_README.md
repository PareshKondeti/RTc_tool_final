# Persistent Undo/Redo Implementation for RTC Tool

## Overview

This implementation adds persistent, cross-session, and real-time synchronized undo/redo functionality to the RTC Tool using Yjs, Liveblocks, and Supabase.

## Features

✅ **Persistent Undo/Redo**: Operations persist across browser sessions  
✅ **Real-time Synchronization**: Undo/redo operations sync across all connected users  
✅ **Cross-session Restoration**: Undo/redo stacks rebuild on page reload  
✅ **Operation Grouping**: Typing bursts are grouped into single undo operations  
✅ **Fallback Support**: Falls back to standard Lexical undo/redo if persistent system fails  

## Architecture

### Components

1. **Database Table**: `document_ops_v2` - Stores undo/redo operation pairs
2. **API Endpoints**: `/api/ops-v2` - Handles operation storage and retrieval
3. **Persistent Manager**: `lib/persistent-undo-redo.ts` - Core undo/redo logic
4. **Enhanced Toolbar**: `components/editor/plugins/PersistentToolbarPlugin.tsx` - UI integration
5. **Y.Doc Access**: `lib/use-liveblocks-ydoc.ts` - Liveblocks integration

### Data Flow

```
User Edit → Yjs UndoManager → Capture Operation → Store in Database
     ↓
Page Reload → Fetch Operations → Rebuild Stacks → Restore Functionality
     ↓
Undo/Redo → Apply Yjs Update → Broadcast via Liveblocks → Sync to All Users
```

## Installation

### 1. Database Setup

Run the SQL script to create the `document_ops_v2` table:

```sql
-- Run this in your Supabase SQL editor
CREATE TABLE document_ops_v2 (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id TEXT NOT NULL,
  user_email TEXT NOT NULL,
  client_id BIGINT NOT NULL,
  group_id UUID NOT NULL,
  redo_update BYTEA NOT NULL,
  undo_update BYTEA NOT NULL,
  meta JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_document_ops_v2_room ON document_ops_v2(room_id);
CREATE INDEX idx_document_ops_v2_user ON document_ops_v2(user_email);
CREATE INDEX idx_document_ops_v2_created ON document_ops_v2(created_at);
```

### 2. Install Dependencies

Run the installation script:

```bash
# Windows
scripts/install-dependencies.bat

# Or manually install Yjs
npm install yjs@^13.6.10
```

### 3. Update Editor

The editor has been updated to use `PersistentToolbarPlugin` instead of the standard `ToolbarPlugin`.

## Usage

### For Users

1. **Normal Editing**: Type and edit as usual - operations are automatically captured
2. **Undo/Redo**: Use the toolbar buttons or keyboard shortcuts (Ctrl+Z/Ctrl+Y)
3. **Cross-session**: Undo/redo works even after refreshing the page
4. **Collaboration**: Undo/redo operations sync to all connected users

### For Developers

#### Accessing the Manager

```typescript
import { PersistentUndoRedoManager } from '@/lib/persistent-undo-redo';

// Initialize manager
const manager = new PersistentUndoRedoManager(ydoc, roomId, userEmail);
await manager.initializeStacks();

// Apply undo/redo
await manager.applyUndo();
await manager.applyRedo();

// Check states
const { canUndo, canRedo } = manager.getStackStates();
```

#### API Endpoints

- `POST /api/ops-v2` - Store operation pair
- `GET /api/ops-v2?room_id=...&user_email=...` - Retrieve operations
- `DELETE /api/ops-v2?room_id=...&user_email=...&older_than_days=30` - Cleanup

## Configuration

### Operation Grouping

Operations are automatically grouped within 1.5 seconds to prevent excessive undo steps:

```typescript
const undoManager = new Y.UndoManager(yroot, {
  trackedOrigins: new Set([LOCAL_ORIGIN]),
  captureTimeout: 1500, // 1.5 seconds
});
```

### Cleanup

Old operations are automatically cleaned up. Configure the retention period:

```typescript
// Clean up operations older than 30 days
await manager.cleanupOldOperations(30);
```

## Testing

### Manual Testing

1. **Basic Functionality**:
   - Open editor, type some text
   - Use undo/redo buttons
   - Verify operations work

2. **Persistence Testing**:
   - Make edits and undo/redo operations
   - Refresh the page
   - Verify undo/redo still works

3. **Collaboration Testing**:
   - Open multiple browser tabs/users
   - Make edits in one tab
   - Use undo/redo in another tab
   - Verify operations sync across users

### Debug Information

Check browser console for debug logs:

```javascript
// Check operation counts
console.log(manager.getOperationCounts());
// { undo: 5, redo: 2, total: 7 }
```

## Troubleshooting

### Common Issues

1. **"Y.Doc not available"**: Ensure Liveblocks is properly initialized
2. **"Operations not persisting"**: Check Supabase connection and table setup
3. **"Undo/redo not syncing"**: Verify Liveblocks real-time connection

### Debug Steps

1. Check browser console for errors
2. Verify database table exists and has correct structure
3. Test API endpoints directly
4. Check network tab for failed requests

### Fallback Behavior

If the persistent system fails, the toolbar automatically falls back to standard Lexical undo/redo to ensure basic functionality is maintained.

## Performance Considerations

- **Operation Storage**: Each operation pair is stored as byte arrays
- **Memory Usage**: Undo/redo stacks are kept in memory for fast access
- **Network**: Operations are stored asynchronously to avoid blocking UI
- **Cleanup**: Old operations are automatically pruned to prevent database bloat

## Security

- Operations are user-scoped (only user's own operations are retrieved)
- Room access is validated through existing Liveblocks permissions
- No sensitive data is stored in operation metadata

## Future Enhancements

- **Selective Undo**: Undo specific operations, not just last N
- **Operation Types**: Track different types of operations (insert, delete, format)
- **Conflict Resolution**: Handle undo/redo conflicts in collaborative editing
- **Visual History**: Show undo/redo history in UI

## Support

For issues or questions:

1. Check the browser console for error messages
2. Verify all dependencies are installed
3. Ensure database table is created correctly
4. Test API endpoints independently

The system is designed to be robust with fallback mechanisms, so basic undo/redo functionality should always work even if the persistent features fail.
