@echo off
rem Kiadas: dist\moneeey.exe + dist\public (a dist\data mappat az exe hozza letre)
cd /d "%~dp0"
where bun >nul 2>nul || (
    winget install Oven-sh.Bun
    echo A Bun telepitve. Nyiss uj parancssort, majd futtasd ujra ezt a fajlt.
    pause
    exit /b 1
)

rem Futo exe mellett a Windows zarolja a fajlt, igy a build nem tudna felulirni
tasklist /FI "IMAGENAME eq moneeey.exe" 2>nul | find /I "moneeey.exe" >nul && (
    echo HIBA: a Moneeey fut. Zard be az ablakat, varj par masodpercet, majd futtasd ujra.
    pause
    exit /b 1
)

call bun install || goto :fail
if not exist dist\data mkdir dist\data
rem /MIR: a dist\public pontos masolata (a torolt fajlok is eltunnek), kerdes nelkul
robocopy public dist\public /MIR /NFL /NDL /NJH /NJS /NP >nul
rem robocopy: 0-7 siker, 8 vagy tobb hiba
if errorlevel 8 goto :fail
call bun build --compile --minify --windows-hide-console server/server.ts --outfile dist/moneeey.exe || goto :fail

echo.
echo Kesz: dist\moneeey.exe
pause
exit /b 0

:fail
echo.
echo HIBA: a build nem sikerult, a dist\moneeey.exe NEM frissult. Lasd a fenti uzenetet.
pause
exit /b 1
