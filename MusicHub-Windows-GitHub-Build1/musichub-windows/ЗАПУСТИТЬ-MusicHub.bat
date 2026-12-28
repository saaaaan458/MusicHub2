@echo off
setlocal
title MusicHub Launcher
cd /d "%~dp0"
where node.exe >nul 2>nul
if errorlevel 1 goto no_node
if not exist "package.json" goto wrong_folder
if exist "node_modules" goto run_app
echo Installing dependencies...
call npm.cmd install
if errorlevel 1 goto failed
:run_app
call npm.cmd start
if errorlevel 1 goto failed
goto done
:no_node
echo Node.js is missing. Install Node.js LTS from https://nodejs.org/
goto wait_exit
:wrong_folder
echo package.json not found. Run this BAT inside the musichub-windows project folder.
goto wait_exit
:failed
echo Launch failed. Copy the error text above and send it to ChatGPT.
:wait_exit
pause
:done
endlocal
