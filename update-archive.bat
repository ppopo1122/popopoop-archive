@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  set "PATH=C:\Users\user\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin;%PATH%"
)
node --test tests/*.test.mjs
if errorlevel 1 goto failed
node scripts/build.mjs
if errorlevel 1 goto failed
echo Archive updated. Public files are ready in docs.
pause
exit /b 0
:failed
echo Archive update failed. Existing broadcast data was not changed.
pause
exit /b 1
