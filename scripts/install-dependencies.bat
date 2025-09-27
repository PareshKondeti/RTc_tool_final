@echo off
REM RTC Tool - Install Dependencies for Persistent Undo/Redo
REM Author: Paresh Kondeti
REM Date: January 2025

echo Installing Yjs dependency for persistent undo/redo...

REM Install Yjs
npm install yjs@^13.6.10

echo Dependencies installed successfully!
echo You can now run 'npm run dev' to test the persistent undo/redo functionality.
pause
