@echo off
chcp 65001 > nul
title DLA REGISTRY - Push GitHub

echo.
echo ================================================
echo    DLA REGISTRY v2.2.9 - Push GitHub
echo    Compte : Legson225
echo ================================================
echo.

where git > nul 2>&1
if %errorlevel% neq 0 (
    echo ERREUR : Git n'est pas installe.
    pause & exit /b 1
)

for /f "tokens=*" %%v in ('git --version') do echo OK : %%v
echo.

set GITHUB_USER=Legson225
set REPO_NAME=dla-registry
echo Depot cible : %GITHUB_USER%/%REPO_NAME%
echo.

echo Collez votre GitHub Personal Access Token :
echo (Clic droit pour coller, puis Entree)
echo.
set /p GITHUB_TOKEN=Token :

if "%GITHUB_TOKEN%"=="" (
    echo ERREUR : Token vide.
    pause & exit /b 1
)

echo.
echo Etape 1/4 : Creation du depot sur GitHub...
powershell -NoProfile -Command ^
    "$h = @{Authorization='token %GITHUB_TOKEN%'; 'Content-Type'='application/json'; 'User-Agent'='DLA-REGISTRY'};" ^
    "$b = '{\"name\":\"dla-registry\",\"description\":\"DLA Registry v2.2.9 - LMaaS - DJOLOGBAHA\",\"private\":false}';" ^
    "try { $r = Invoke-RestMethod -Uri 'https://api.github.com/user/repos' -Method POST -Headers $h -Body $b; Write-Host 'Depot cree :' $r.html_url } catch { Write-Host 'Depot existe deja - on continue...' }"
echo.

echo Etape 2/4 : Reinitialisation Git propre...
if exist ".git" (
    rmdir /s /q .git
    echo OK : Ancien historique supprime.
)
git init
git config user.name "%GITHUB_USER%"
git config user.email "%GITHUB_USER%@users.noreply.github.com"
echo OK : Git reinitialise.
echo.

echo Etape 3/4 : Configuration remote...
git remote add origin https://%GITHUB_USER%:%GITHUB_TOKEN%@github.com/%GITHUB_USER%/%REPO_NAME%.git
echo OK : Remote configure.
echo.

echo Etape 4/4 : Verification securite et push...
git add -A

echo.
echo Fichiers qui seront envoyes sur GitHub :
git status --short
echo.

git ls-files | findstr /R "^\.env" > nul 2>&1
if %errorlevel% equ 0 (
    echo ALERTE : Fichier .env detecte dans le commit !
    git rm --cached .env* > nul 2>&1
    echo Retire. Verifiez votre .gitignore puis relancez.
    pause & exit /b 1
)

echo OK : Aucun fichier .env sensible dans le commit.
echo.

set COMMIT_MSG=feat: DLA Registry v2.2.9 - Migration GDL - DJOLOGBAHA
set /p CUSTOM_MSG=Message de commit (Entree = message par defaut) :
if not "%CUSTOM_MSG%"=="" set COMMIT_MSG=%CUSTOM_MSG%

git commit -m "%COMMIT_MSG%"
git branch -M main
git push -u origin main

if %errorlevel% equ 0 (
    echo.
    echo ================================================
    echo  SUCCES ! Code pousse sur GitHub.
    echo  URL : https://github.com/%GITHUB_USER%/%REPO_NAME%
    echo.
    echo  Proteges en local uniquement :
    echo  - .env / .env.local / .env.production
    echo  - .env.development / .env.test
    echo ================================================
) else (
    echo.
    echo ERREUR : Le push a echoue.
    echo Essayez : git push origin main --force
)

set GITHUB_TOKEN=
set COMMIT_MSG=
set CUSTOM_MSG=
echo.
echo Token efface de la memoire.
echo.
pause
