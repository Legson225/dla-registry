# =====================================================
# Script d'initialisation de la base de données (Windows)
# DJOLOGBAHA™ License & Agent Registry v2.2.9
# =====================================================

# Configuration
$ErrorActionPreference = "Stop"
$DB_NAME = "djologbaha-registry.db"
$DB_DIR = Get-Location
$MIGRATIONS_DIR = Join-Path $DB_DIR "database\migrations"
$SEEDS_DIR = Join-Path $DB_DIR "database\seeds"
$SCHEMA_FILE = Join-Path $DB_DIR "database\schema.sql"

# Fonction pour afficher les messages colorés
function Write-ColorOutput {
    param(
        [string]$Message,
        [string]$Color = "White"
    )
    Write-Host $Message -ForegroundColor $Color
}

# Bannière
Write-ColorOutput "`n==========================================" "Cyan"
Write-ColorOutput "  DJOLOGBAHA™ Registry Database Setup" "Cyan"
Write-ColorOutput "  Version 2.2.9" "Cyan"
Write-ColorOutput "==========================================`n" "Cyan"

# Vérifier si sqlite3.exe est disponible
$sqlite3Path = $null
$possiblePaths = @(
    "sqlite3.exe",
    "C:\sqlite\sqlite3.exe",
    "$env:ProgramFiles\SQLite\sqlite3.exe",
    "$env:LOCALAPPDATA\Programs\SQLite\sqlite3.exe"
)

foreach ($path in $possiblePaths) {
    if (Get-Command $path -ErrorAction SilentlyContinue) {
        $sqlite3Path = $path
        break
    }
}

if (-not $sqlite3Path) {
    Write-ColorOutput "❌ Erreur: sqlite3.exe n'est pas trouvé" "Red"
    Write-ColorOutput "`nTéléchargement:" "Yellow"
    Write-ColorOutput "  1. Visitez: https://www.sqlite.org/download.html" "White"
    Write-ColorOutput "  2. Téléchargez 'sqlite-tools-win32-x86-*.zip'" "White"
    Write-ColorOutput "  3. Extrayez sqlite3.exe dans un dossier" "White"
    Write-ColorOutput "  4. Ajoutez ce dossier au PATH ou placez-le dans ce répertoire" "White"
    exit 1
}

Write-ColorOutput "✓ sqlite3 détecté: $sqlite3Path" "Green"

# Menu principal
Write-Host "`nChoisissez une option:"
Write-Host "  1) Installation complète (schéma + données de test)"
Write-Host "  2) Installation du schéma uniquement"
Write-Host "  3) Installation par migrations"
Write-Host "  4) Ajouter uniquement les données de test"
Write-Host "  5) Réinitialiser la base de données"
Write-Host "  6) Vérifier l'intégrité de la base"
Write-Host "  7) Sauvegarder la base de données"
Write-Host "  8) Quitter"
Write-Host ""

$choice = Read-Host "Votre choix [1-8]"

switch ($choice) {
    1 {
        Write-ColorOutput "`nInstallation complète en cours..." "Yellow"
        
        $dbPath = Join-Path $DB_DIR $DB_NAME
        if (Test-Path $dbPath) {
            $confirm = Read-Host "La base de données existe déjà. La supprimer? [o/N]"
            if ($confirm -eq "o" -or $confirm -eq "O") {
                Remove-Item $dbPath
                Write-ColorOutput "✓ Ancienne base supprimée" "Green"
            } else {
                Write-ColorOutput "❌ Installation annulée" "Red"
                exit 1
            }
        }
        
        Write-ColorOutput "Création du schéma..." "Cyan"
        Get-Content $SCHEMA_FILE | & $sqlite3Path $dbPath
        Write-ColorOutput "✓ Schéma créé" "Green"
        
        Write-ColorOutput "Ajout des données de test..." "Cyan"
        Get-Content (Join-Path $SEEDS_DIR "licenses.sql") | & $sqlite3Path $dbPath
        Write-ColorOutput "✓ Licences de test ajoutées" "Green"
        Get-Content (Join-Path $SEEDS_DIR "api_keys.sql") | & $sqlite3Path $dbPath
        Write-ColorOutput "✓ Clés API de test ajoutées" "Green"
        
        Write-ColorOutput "`n✅ Installation complète terminée!" "Green"
    }
    
    2 {
        Write-ColorOutput "`nInstallation du schéma uniquement..." "Yellow"
        
        $dbPath = Join-Path $DB_DIR $DB_NAME
        if (Test-Path $dbPath) {
            $confirm = Read-Host "La base de données existe déjà. La supprimer? [o/N]"
            if ($confirm -eq "o" -or $confirm -eq "O") {
                Remove-Item $dbPath
                Write-ColorOutput "✓ Ancienne base supprimée" "Green"
            } else {
                Write-ColorOutput "❌ Installation annulée" "Red"
                exit 1
            }
        }
        
        Write-ColorOutput "Création du schéma..." "Cyan"
        Get-Content $SCHEMA_FILE | & $sqlite3Path $dbPath
        Write-ColorOutput "`n✅ Schéma créé avec succès!" "Green"
    }
    
    3 {
        Write-ColorOutput "`nInstallation par migrations..." "Yellow"
        
        $dbPath = Join-Path $DB_DIR $DB_NAME
        if (Test-Path $dbPath) {
            $confirm = Read-Host "La base de données existe déjà. La supprimer? [o/N]"
            if ($confirm -eq "o" -or $confirm -eq "O") {
                Remove-Item $dbPath
                Write-ColorOutput "✓ Ancienne base supprimée" "Green"
            } else {
                Write-ColorOutput "❌ Installation annulée" "Red"
                exit 1
            }
        }
        
        # Créer la base de données vide
        & $sqlite3Path $dbPath "SELECT 1;"
        
        # Appliquer chaque migration
        $migrations = Get-ChildItem -Path $MIGRATIONS_DIR -Filter "*.sql" | Sort-Object Name
        foreach ($migration in $migrations) {
            Write-ColorOutput "Application de $($migration.Name)..." "Cyan"
            Get-Content $migration.FullName | & $sqlite3Path $dbPath
            Write-ColorOutput "✓ $($migration.Name) appliquée" "Green"
        }
        
        Write-ColorOutput "`n✅ Toutes les migrations ont été appliquées!" "Green"
    }
    
    4 {
        Write-ColorOutput "`nAjout des données de test..." "Yellow"
        
        $dbPath = Join-Path $DB_DIR $DB_NAME
        if (-not (Test-Path $dbPath)) {
            Write-ColorOutput "❌ Erreur: La base de données n'existe pas" "Red"
            Write-ColorOutput "Veuillez d'abord créer la base de données (option 1, 2 ou 3)" "Yellow"
            exit 1
        }
        
        Get-Content (Join-Path $SEEDS_DIR "licenses.sql") | & $sqlite3Path $dbPath
        Write-ColorOutput "✓ Licences de test ajoutées" "Green"
        Get-Content (Join-Path $SEEDS_DIR "api_keys.sql") | & $sqlite3Path $dbPath
        Write-ColorOutput "✓ Clés API de test ajoutées" "Green"
        Write-ColorOutput "`n✅ Données de test ajoutées!" "Green"
    }
    
    5 {
        Write-ColorOutput "`n⚠️  ATTENTION: Cette opération supprimera toutes les données!" "Red"
        $confirm = Read-Host "Êtes-vous sûr de vouloir réinitialiser? [o/N]"
        
        if ($confirm -eq "o" -or $confirm -eq "O") {
            $dbPath = Join-Path $DB_DIR $DB_NAME
            if (Test-Path $dbPath) {
                Remove-Item $dbPath
                Write-ColorOutput "✓ Base de données supprimée" "Green"
            }
            
            Get-Content $SCHEMA_FILE | & $sqlite3Path $dbPath
            Write-ColorOutput "✓ Schéma recréé" "Green"
            
            $addSeeds = Read-Host "Ajouter les données de test? [o/N]"
            if ($addSeeds -eq "o" -or $addSeeds -eq "O") {
                Get-Content (Join-Path $SEEDS_DIR "licenses.sql") | & $sqlite3Path $dbPath
                Get-Content (Join-Path $SEEDS_DIR "api_keys.sql") | & $sqlite3Path $dbPath
                Write-ColorOutput "✓ Données de test ajoutées" "Green"
            }
            
            Write-ColorOutput "`n✅ Base de données réinitialisée!" "Green"
        } else {
            Write-ColorOutput "Réinitialisation annulée" "Yellow"
        }
    }
    
    6 {
        Write-ColorOutput "`nVérification de l'intégrité..." "Yellow"
        
        $dbPath = Join-Path $DB_DIR $DB_NAME
        if (-not (Test-Path $dbPath)) {
            Write-ColorOutput "❌ Erreur: La base de données n'existe pas" "Red"
            exit 1
        }
        
        $result = & $sqlite3Path $dbPath "PRAGMA integrity_check;"
        if ($result -eq "ok") {
            Write-ColorOutput "`n✅ La base de données est intègre" "Green"
        } else {
            Write-ColorOutput "`n❌ Problèmes détectés:" "Red"
            Write-Host $result
        }
        
        Write-ColorOutput "`nStatistiques:" "Cyan"
        & $sqlite3Path $dbPath ".mode column" ".headers on" @"
SELECT 
    name as [Table],
    (SELECT COUNT(*) FROM sqlite_master WHERE type='index' AND tbl_name=m.name) as [Indexes]
FROM sqlite_master m
WHERE type='table' AND name NOT LIKE 'sqlite_%'
ORDER BY name;
"@
    }
    
    7 {
        Write-ColorOutput "`nSauvegarde de la base de données..." "Yellow"
        
        $dbPath = Join-Path $DB_DIR $DB_NAME
        if (-not (Test-Path $dbPath)) {
            Write-ColorOutput "❌ Erreur: La base de données n'existe pas" "Red"
            exit 1
        }
        
        $timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
        $backupName = "$DB_NAME.backup-$timestamp"
        $dumpName = "$DB_NAME.dump-$timestamp.sql"
        
        Copy-Item $dbPath (Join-Path $DB_DIR $backupName)
        & $sqlite3Path $dbPath ".dump" | Out-File -FilePath (Join-Path $DB_DIR $dumpName) -Encoding UTF8
        
        Write-ColorOutput "`n✅ Sauvegarde créée:" "Green"
        Write-Host "  - Fichier binaire: $backupName"
        Write-Host "  - Dump SQL: $dumpName"
    }
    
    8 {
        Write-ColorOutput "`nAu revoir!" "Yellow"
        exit 0
    }
    
    default {
        Write-ColorOutput "`n❌ Option invalide" "Red"
        exit 1
    }
}

# Afficher des informations utiles
Write-ColorOutput "`nℹ️  Informations:" "Cyan"
Write-Host "  Base de données: $(Join-Path $DB_DIR $DB_NAME)"
Write-Host "`nCommandes utiles:"
Write-Host "  - Ouvrir la base: sqlite3 $DB_NAME"
Write-Host "  - Sauvegarder: .\init-db.ps1 (option 7)"
Write-Host "  - Vérifier: .\init-db.ps1 (option 6)"
Write-ColorOutput "`n✅ Terminé!" "Green"