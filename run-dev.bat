@echo off
rem Fejlesztoi futtatas: az adatbazis a projekt data\ mappajaba kerul
cd /d "%~dp0"
where bun >nul 2>nul || (
    winget install Oven-sh.Bun
    echo A Bun telepitve. Nyiss uj parancssort, majd futtasd ujra ezt a fajlt.
    pause
    exit /b 1
)
bun install
bun --watch server/server.ts
