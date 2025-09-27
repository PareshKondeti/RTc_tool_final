-- RTC Tool - Update Document Versions Table
-- Author: Paresh Kondeti
-- Date: January 2025
-- Adds version_name column to document_versions table

-- Add version_name column to document_versions table
ALTER TABLE document_versions 
ADD COLUMN IF NOT EXISTS version_name TEXT DEFAULT NULL;

-- Update existing records to have default version names
UPDATE document_versions 
SET version_name = 'v' || version::text 
WHERE version_name IS NULL;

-- Create index for version_name for better search performance
CREATE INDEX IF NOT EXISTS idx_document_versions_name ON document_versions(version_name);

-- Create index for searching version names (case-insensitive)
CREATE INDEX IF NOT EXISTS idx_document_versions_name_lower ON document_versions(lower(version_name));
