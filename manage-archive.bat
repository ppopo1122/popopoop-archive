@echo off
setlocal
cd /d "%~dp0"
set "PATH=C:\Users\user\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin;C:\Users\user\.cache\codex-runtimes\codex-primary-runtime\dependencies\native\git\cmd;%PATH%"
start "" http://127.0.0.1:8791
node scripts/manage.mjs
pause
