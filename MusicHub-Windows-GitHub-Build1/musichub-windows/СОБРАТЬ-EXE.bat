@echo off
setlocal
title MusicHub EXE Builder
cd /d "%~dp0"

echo.
echo ==========================================
echo          MusicHub - Windows EXE
echo ==========================================
echo.

where node.exe >nul 2>nul
if errorlevel 1 goto no_node

if not exist "package.json" goto wrong_folder

if exist "node_modules" goto build
echo Installing project dependencies...
call npm.cmd install
if errorlevel 1 goto failed

:build
echo.
echo Building Windows installer...
call npm.cmd run build:win
if errorlevel 1 goto failed

if not exist "dist\*.exe" goto no_exe
echo.
echo SUCCESS. Installer is in the dist folder.
start "" "%~dp0dist"
goto done

:no_node
echo ERROR: Node.js is not installed or is not in PATH.
echo Install Node.js LTS from https://nodejs.org/
echo Then close this window, open a new one and run this file again.
goto wait_exit

:wrong_folder
echo ERROR: package.json was not found.
echo Extract the complete project ZIP and run this BAT from the musichub-windows folder.
goto wait_exit

:no_exe
echo Build finished, but no EXE was found in the dist folder.
echo Read the error messages above.
goto wait_exit

:failed
echo.
echo BUILD FAILED. Copy the error messages above and send them to ChatGPT.
goto wait_exit

:wait_exit
echo.
pause

:done
endlocal
