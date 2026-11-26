@echo off
title Plataforma de Practicas Profesionales - IU Digital
echo ============================================================
echo   SISTEMA DE GESTION Y SEGUIMIENTO DE PRACTICAS PROFESIONALES
echo            IU Digital de Antioquia
echo ============================================================
echo.

echo Comprobando si el backend ya esta disponible...
curl.exe --silent --fail --max-time 1 http://127.0.0.1:5000/health >nul
if not errorlevel 1 goto backend_ready

echo Iniciando Servidor Backend (Node.js + Express en puerto 5000)...
start "Backend - Practicas IUD" cmd /k "cd /d ""%~dp0backend"" && npm start"

echo Esperando a que el backend este listo...
for /L %%i in (1,1,20) do (
  curl.exe --silent --fail --max-time 1 http://127.0.0.1:5000/health >nul
  if not errorlevel 1 goto backend_ready
  timeout /t 1 /nobreak >nul
)

echo ERROR: El backend no respondio despues de 20 segundos.
echo Revisa la ventana "Backend - Practicas IUD" para ver el error de inicio.
echo La interfaz no se abrira para evitar errores de conexion al iniciar sesion.
pause
exit /b 1

:backend_ready
echo Backend disponible. Iniciando el frontend...

echo Iniciando Cliente Frontend (React + Vite en puerto 5173)...
start "Frontend - Practicas IUD" cmd /k "cd /d ""%~dp0frontend"" && npm run dev"

echo.
echo ============================================================
echo   Servicios en ejecucion:
echo   - Backend API REST : http://localhost:5000/api/v1
echo   - Frontend Web App : http://localhost:5173
echo ============================================================
echo.
echo Abriendo el navegador...
timeout /t 1 /nobreak >nul
start http://localhost:5173

pause
