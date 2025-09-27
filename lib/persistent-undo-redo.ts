// RTC Tool - Persistent Undo/Redo Operations Manager
// Author: Paresh Kondeti
// Date: January 2025
// Handles Yjs UndoManager integration and operation capture for persistent undo/redo

import * as Y from 'yjs'

export interface UndoRedoOperation {
  id: string
  room_id: string
  user_email: string
  client_id: number
  group_id: string
  redo_update: number[]
  undo_update: number[]
  meta: Record<string, any>
  created_at: string
}

export interface UndoRedoStack {
  undoStack: UndoRedoOperation[]
  redoStack: UndoRedoOperation[]
}

// Local origin symbol for tracking user-initiated changes
const LOCAL_ORIGIN = Symbol('local')

export class PersistentUndoRedoManager {
  private ydoc: Y.Doc
  private yroot: Y.XmlFragment
  private undoManager: Y.UndoManager
  private roomId: string
  private userEmail: string
  private undoStack: UndoRedoOperation[] = []
  private redoStack: UndoRedoOperation[] = []
  private isInitialized = false

  constructor(ydoc: Y.Doc, roomId: string, userEmail: string) {
    this.ydoc = ydoc
    this.roomId = roomId
    this.userEmail = userEmail
    this.yroot = ydoc.getXmlFragment('root')

    // Create UndoManager tracking only local origin changes
    this.undoManager = new Y.UndoManager(this.yroot, {
      trackedOrigins: new Set([LOCAL_ORIGIN]),
      captureTimeout: 1500, // Group typing bursts within 1.5 seconds
    })

    this.setupEventListeners()
  }

  private setupEventListeners() {
    // Listen for new undo stack items to capture operations
    this.undoManager.on('stack-item-added', async () => {
      try {
        await this.captureOperation()
      } catch (error) {
        console.error('Failed to capture undo operation:', error)
      }
    })
  }

  private async captureOperation() {
    try {
      // Clone the document for shadow computations
      const shadow = this.ydoc.clone()
      
      // Get the current state as redo update
      const redoUpdate = Y.encodeStateAsUpdateV2(this.ydoc)
      
      // Apply redo update to shadow and undo once to get inverse
      Y.applyUpdateV2(shadow, redoUpdate)
      const undoManagerShadow = new Y.UndoManager(shadow.getXmlFragment('root'))
      undoManagerShadow.undo()
      const undoUpdate = Y.encodeStateAsUpdateV2(shadow)

      // Convert to arrays for JSON transport
      const redoBytes = Array.from(new Uint8Array(redoUpdate))
      const undoBytes = Array.from(new Uint8Array(undoUpdate))

      // Create operation metadata
      const operation = {
        room_id: this.roomId,
        user_email: this.userEmail,
        client_id: this.ydoc.clientID,
        group_id: crypto.randomUUID(),
        redo_update: redoBytes,
        undo_update: undoBytes,
        meta: { 
          kind: 'typing',
          timestamp: Date.now()
        }
      }

      // Store operation in database
      await this.storeOperation(operation)

    } catch (error) {
      console.error('Operation capture failed:', error)
    }
  }

  private async storeOperation(operation: Omit<UndoRedoOperation, 'id' | 'created_at'>) {
    try {
      const response = await fetch('/api/ops-v2', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(operation)
      })

      if (!response.ok) {
        throw new Error(`Failed to store operation: ${response.statusText}`)
      }

      console.log('Operation stored successfully')
    } catch (error) {
      console.error('Failed to store operation:', error)
    }
  }

  // Initialize undo/redo stacks from stored operations
  async initializeStacks(): Promise<void> {
    if (this.isInitialized) return

    try {
      const response = await fetch(`/api/ops-v2?room_id=${this.roomId}&user_email=${this.userEmail}`)
      const data = await response.json()

      if (data.ops && Array.isArray(data.ops)) {
        this.undoStack = data.ops.map((op: any) => ({
          ...op,
          redo_update: Uint8Array.from(op.redo_update),
          undo_update: Uint8Array.from(op.undo_update),
        }))
        this.redoStack = []
        this.isInitialized = true
        console.log(`Initialized undo/redo stacks with ${this.undoStack.length} operations`)
      }
    } catch (error) {
      console.error('Failed to initialize undo/redo stacks:', error)
    }
  }

  // Apply undo operation
  async applyUndo(): Promise<boolean> {
    if (this.undoStack.length === 0) return false

    try {
      const operation = this.undoStack.pop()!
      
      // Apply undo update to document with local origin
      Y.transact(this.ydoc, () => {
        Y.applyUpdateV2(this.ydoc, operation.undo_update)
      }, LOCAL_ORIGIN)
      
      // Move to redo stack
      this.redoStack.push(operation)
      
      // Broadcast the change to other clients
      this.broadcastChange()
      
      console.log('Undo applied successfully')
      return true
    } catch (error) {
      console.error('Failed to apply undo:', error)
      return false
    }
  }

  // Apply redo operation
  async applyRedo(): Promise<boolean> {
    if (this.redoStack.length === 0) return false

    try {
      const operation = this.redoStack.pop()!
      
      // Apply redo update to document with local origin
      Y.transact(this.ydoc, () => {
        Y.applyUpdateV2(this.ydoc, operation.redo_update)
      }, LOCAL_ORIGIN)
      
      // Move back to undo stack
      this.undoStack.push(operation)
      
      // Broadcast the change to other clients
      this.broadcastChange()
      
      console.log('Redo applied successfully')
      return true
    } catch (error) {
      console.error('Failed to apply redo:', error)
      return false
    }
  }

  // Get current stack states
  getStackStates(): { canUndo: boolean; canRedo: boolean } {
    return {
      canUndo: this.undoStack.length > 0,
      canRedo: this.redoStack.length > 0
    }
  }

  // Wrap editor mutations with local origin
  withLocalOrigin<T>(fn: () => T): T {
    return Y.transact(this.ydoc, fn, LOCAL_ORIGIN)
  }

  // Clean up old operations (maintenance)
  async cleanupOldOperations(olderThanDays: number = 30): Promise<void> {
    try {
      const response = await fetch(`/api/ops-v2?room_id=${this.roomId}&user_email=${this.userEmail}&older_than_days=${olderThanDays}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        console.log('Old operations cleaned up successfully')
      }
    } catch (error) {
      console.error('Failed to cleanup old operations:', error)
    }
  }

  // Get operation counts for debugging
  getOperationCounts(): { undo: number; redo: number; total: number } {
    return {
      undo: this.undoStack.length,
      redo: this.redoStack.length,
      total: this.undoStack.length + this.redoStack.length
    }
  }

  // Broadcast changes to other clients via Liveblocks
  private broadcastChange() {
    try {
      // Force a sync by triggering a small update
      // This ensures Liveblocks picks up the Y.Doc changes
      const root = this.ydoc.getXmlFragment('root');
      root.emit('update', [this.ydoc, new Y.Uint8Array()]);
      
      console.log('Change broadcasted to other clients');
    } catch (error) {
      console.error('Failed to broadcast change:', error);
    }
  }
}

// Utility function to create and initialize the manager
export async function createPersistentUndoRedoManager(
  ydoc: Y.Doc, 
  roomId: string, 
  userEmail: string
): Promise<PersistentUndoRedoManager> {
  const manager = new PersistentUndoRedoManager(ydoc, roomId, userEmail)
  await manager.initializeStacks()
  return manager
}
