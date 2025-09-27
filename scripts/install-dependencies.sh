#!/bin/bash

# RTC Tool - Install Dependencies for Persistent Undo/Redo
# Author: Paresh Kondeti
# Date: January 2025

echo "Installing Yjs dependency for persistent undo/redo..."

# Install Yjs
npm install yjs@^13.6.10

echo "Dependencies installed successfully!"
echo "You can now run 'npm run dev' to test the persistent undo/redo functionality."
