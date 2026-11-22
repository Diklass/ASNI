@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist node_modules (
  call npm install
  if errorlevel 1 goto :failed
)
if not exist apps\web\dist\index.html (
  call npm run setup
  if errorlevel 1 goto :failed
)
if not exist .env (
  call npm run setup
  if errorlevel 1 goto :failed
)
echo АСНИ: после сообщения сервера откройте http://127.0.0.1:3001
echo Для завершения нажмите Ctrl+C. Данные останутся в .local.
call npm start
if errorlevel 1 goto :failed
exit /b 0
:failed
echo Не удалось запустить АСНИ. Скопируйте сообщение об ошибке выше.
pause
exit /b 1
