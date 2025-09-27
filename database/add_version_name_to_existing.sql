-- RTC Tool - Add version_name column to existing document_versions table
-- Author: Paresh Kondeti
-- Date: January 2025
-- This script adds version_name column to your existing document_versions table

-- Add version_name column to existing document_versions table
ALTER TABLE document_versions 
ADD COLUMN IF NOT EXISTS version_name TEXT DEFAULT NULL;

-- Update existing records to have default version names (optional)
-- This will set version_name to 'v1', 'v2', etc. for existing versions
UPDATE document_versions 
SET version_name = 'v' || version::text 
WHERE version_name IS NULL;

-- Create indexes for better search performance
CREATE INDEX IF NOT EXISTS idx_document_versions_name ON document_versions(version_name);
CREATE INDEX IF NOT EXISTS idx_document_versions_name_lower ON document_versions(lower(version_name));

-- Verify the column was added successfully
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'document_versions' 
AND column_name = 'version_name';
