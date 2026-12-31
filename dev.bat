@echo off
rem Prepare le projet, lance les tests, puis demarre l'API et React.
rem Le resultat est garde dans backend\storage\logs\dev.log
setlocal
set "ROOT=%~dp0"
set "LOG=%ROOT%backend\storage\logs\dev.log"
echo Debut : %DATE% %TIME% > "%LOG%"

cd /d "%ROOT%backend"

rem composer install seulement si composer.lock a change
fc /b composer.lock vendor\composer.lock.ok >nul 2>&1
if not errorlevel 1 goto migrations
echo [1/4] Installation PHP, ne pas fermer cette fenetre...
call composer install --no-interaction >> "%LOG%" 2>&1
if errorlevel 1 goto erreur
copy /y composer.lock vendor\composer.lock.ok >nul

:migrations
echo [2/4] Base de donnees...
php artisan migrate --force >> "%LOG%" 2>&1
if errorlevel 1 goto erreur

echo [3/4] Tests...
php artisan test >> "%LOG%" 2>&1
if errorlevel 1 goto erreur
echo       Tests OK

cd /d "%ROOT%frontend"
call npm ls >nul 2>&1
if not errorlevel 1 goto serveurs
echo       Installation React...
call npm ci >> "%LOG%" 2>&1
if errorlevel 1 goto erreur

:serveurs
echo [4/4] Demarrage...
netstat -an | findstr /c:":8000 " | findstr LISTENING >nul
if errorlevel 1 start "API Laravel" /d "%ROOT%backend" cmd /k php artisan serve
netstat -an | findstr /c:":5173 " | findstr LISTENING >nul
if errorlevel 1 start "React" /d "%ROOT%frontend" cmd /k npm run dev
timeout /t 6 /nobreak >nul
start "" http://localhost:5173
echo RESULTAT : OK >> "%LOG%"
echo Termine. L'application est sur http://localhost:5173
pause
exit /b 0

:erreur
echo RESULTAT : ERREUR >> "%LOG%"
echo.
echo ERREUR. Details dans backend\storage\logs\dev.log
pause
exit /b 1
