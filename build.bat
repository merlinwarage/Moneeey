@echo off
rem Kiadas: dist\moneeey.exe + dist\public (a dist\data mappat az exe hozza letre)
cd /d "%~dp0"
where bun >nul 2>nul || (
    winget install Oven-sh.Bun
    echo A Bun telepitve. Nyiss uj parancssort, majd futtasd ujra ezt a fajlt.
    pause
    exit /b 1
)
bun install
if not exist dist\data mkdir dist\data
rem /MIR: a dist\public pontos masolata (a torolt fajlok is eltunnek), kerdes nelkul
robocopy public dist\public /MIR /NFL /NDL /NJH /NJS /NP >nul
bun build --compile --minify --windows-hide-console server/server.ts --outfile dist/moneeey.exe
