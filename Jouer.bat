@echo off
rem PLASMODE - lanceur. Double-clique pour jouer.
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js est introuvable. Installe-le depuis https://nodejs.org puis relance.
  pause
  exit /b 1
)
start "PLASMODE-serveur" /min node server.js
ping -n 2 127.0.0.1 >nul
set "URL=http://127.0.0.1:47821/"
rem "Jouer.bat test" : lancement muet, pour les essais automatiques
if /i "%~1"=="test" set "URL=http://127.0.0.1:47821/?mute=1"
set "CHROME=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
set "CHROME86=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
set "EDGE=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
set "FLAGS=--app=%URL% --start-fullscreen --user-data-dir="%~dp0.profil" --no-first-run --no-default-browser-check --autoplay-policy=no-user-gesture-required --disable-features=Translate --force_high_performance_gpu"
if exist "%CHROME%" ( start "" "%CHROME%" %FLAGS% & exit /b 0 )
if exist "%CHROME86%" ( start "" "%CHROME86%" %FLAGS% & exit /b 0 )
if exist "%EDGE%" ( start "" "%EDGE%" %FLAGS% & exit /b 0 )
start "" "%URL%"
