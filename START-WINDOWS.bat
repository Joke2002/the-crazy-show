@echo off
chcp 65001 >nul
cd /d "%~dp0"
title THE CRAZY SHOW
where node >nul 2>nul || (echo Node.js tabylgan jok. https://nodejs.org saitynan LTS versiyasyn ornot. & pause & exit /b 1)
if not exist node_modules (echo Ornotulup jatat, 1-3 munot... & call npm install || (pause & exit /b 1))
if not exist out\index.html (echo Kurulup jatat... & call npm run build || (pause & exit /b 1))
start "" cmd /c "timeout /t 5 >nul & start http://localhost:3000/host"
call npm start
pause
