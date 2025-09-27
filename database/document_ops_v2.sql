-- RTC Tool - Persistent Undo/Redo Database Setup
-- Author: Paresh Kondeti
-- Date: January 2025
-- Creates document_ops_v2 table for storing undo/redo operations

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

-- Indexes for performance
CREATE INDEX idx_document_ops_v2_room ON document_ops_v2(room_id);
CREATE INDEX idx_document_ops_v2_user ON document_ops_v2(user_email);
CREATE INDEX idx_document_ops_v2_created ON document_ops_v2(created_at);

-- Optional: Add foreign key constraint to documents table
-- ALTER TABLE document_ops_v2 
-- ADD CONSTRAINT fk_document_ops_v2_room 
-- FOREIGN KEY (room_id) REFERENCES documents(room_id) ON DELETE CASCADE;
