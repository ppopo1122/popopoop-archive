@echo off
setlocal
cd /d "%~dp0"
set "PATH=C:\Users\user\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin;C:\Users\user\.cache\codex-runtimes\codex-primary-runtime\dependencies\native\git\cmd;%PATH%"
node --test tests/*.test.mjs
if errorlevel 1 goto failed
node scripts/build.mjs
if errorlevel 1 goto failed
node scripts/publish.mjs
if errorlevel 1 goto failed
echo GitHub Pages update started.
pause
exit /b 0
:failed
echo Publishing failed. Check GitHub login and the message above.
pause
exit /b 1
