#!/bin/bash

# =====================================================
# Script d'initialisation de la base de données
# DJOLOGBAHA™ License & Agent Registry v2.2.9
# =====================================================

set -e  # Arrêter en cas d'erreur

# Couleurs pour l'affichage
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
DB_NAME="djologbaha-registry.db"
DB_DIR="$(pwd)"
MIGRATIONS_DIR="$(pwd)/database/migrations"
SEEDS_DIR="$(pwd)/database/seeds"
SCHEMA_FILE="$(pwd)/database/schema.sql"

# Bannière
echo -e "${BLUE}"
echo "=========================================="
echo "  DJOLOGBAHA™ Registry Database Setup"
echo "  Version 2.2.9"
echo "=========================================="
echo -e "${NC}"

# Vérifier si sqlite3 est installé
if ! command -v sqlite3 &> /dev/null; then
    echo -e "${RED}❌ Erreur: sqlite3 n'est pas installé${NC}"
    echo "Installation:"
    echo "  - Ubuntu/Debian: sudo apt-get install sqlite3"
    echo "  - macOS: brew install sqlite3"
    echo "  - Windows: Télécharger depuis https://www.sqlite.org/download.html"
    exit 1
fi

echo -e "${GREEN}✓ sqlite3 détecté${NC}"

# Menu principal
echo ""
echo "Choisissez une option:"
echo "  1) Installation complète (schéma + données de test)"
echo "  2) Installation du schéma uniquement"
echo "  3) Installation par migrations"
echo "  4) Ajouter uniquement les données de test"
echo "  5) Réinitialiser la base de données"
echo "  6) Vérifier l'intégrité de la base"
echo "  7) Sauvegarder la base de données"
echo "  8) Quitter"
echo ""
read -p "Votre choix [1-8]: " choice

case $choice in
    1)
        echo -e "${YELLOW}Installation complète en cours...${NC}"
        
        # Supprimer l'ancienne base si elle existe
        if [ -f "$DB_DIR/$DB_NAME" ]; then
            read -p "La base de données existe déjà. La supprimer? [o/N]: " confirm
            if [[ $confirm == [oO] ]]; then
                rm "$DB_DIR/$DB_NAME"
                echo -e "${GREEN}✓ Ancienne base supprimée${NC}"
            else
                echo -e "${RED}❌ Installation annulée${NC}"
                exit 1
            fi
        fi
        
        # Créer la base avec le schéma complet
        echo -e "${BLUE}Création du schéma...${NC}"
        sqlite3 "$DB_DIR/$DB_NAME" < "$SCHEMA_FILE"
        echo -e "${GREEN}✓ Schéma créé${NC}"
        
        # Ajouter les données de test
        echo -e "${BLUE}Ajout des données de test...${NC}"
        sqlite3 "$DB_DIR/$DB_NAME" < "$SEEDS_DIR/licenses.sql"
        echo -e "${GREEN}✓ Licences de test ajoutées${NC}"
        sqlite3 "$DB_DIR/$DB_NAME" < "$SEEDS_DIR/api_keys.sql"
        echo -e "${GREEN}✓ Clés API de test ajoutées${NC}"
        
        echo -e "${GREEN}✅ Installation complète terminée!${NC}"
        ;;
        
    2)
        echo -e "${YELLOW}Installation du schéma uniquement...${NC}"
        
        if [ -f "$DB_DIR/$DB_NAME" ]; then
            read -p "La base de données existe déjà. La supprimer? [o/N]: " confirm
            if [[ $confirm == [oO] ]]; then
                rm "$DB_DIR/$DB_NAME"
                echo -e "${GREEN}✓ Ancienne base supprimée${NC}"
            else
                echo -e "${RED}❌ Installation annulée${NC}"
                exit 1
            fi
        fi
        
        echo -e "${BLUE}Création du schéma...${NC}"
        sqlite3 "$DB_DIR/$DB_NAME" < "$SCHEMA_FILE"
        echo -e "${GREEN}✅ Schéma créé avec succès!${NC}"
        ;;
        
    3)
        echo -e "${YELLOW}Installation par migrations...${NC}"
        
        if [ -f "$DB_DIR/$DB_NAME" ]; then
            read -p "La base de données existe déjà. La supprimer? [o/N]: " confirm
            if [[ $confirm == [oO] ]]; then
                rm "$DB_DIR/$DB_NAME"
                echo -e "${GREEN}✓ Ancienne base supprimée${NC}"
            else
                echo -e "${RED}❌ Installation annulée${NC}"
                exit 1
            fi
        fi
        
        # Créer la base de données vide
        sqlite3 "$DB_DIR/$DB_NAME" "SELECT 1;"
        
        # Appliquer chaque migration
        for migration in "$MIGRATIONS_DIR"/*.sql; do
            migration_name=$(basename "$migration")
            echo -e "${BLUE}Application de $migration_name...${NC}"
            sqlite3 "$DB_DIR/$DB_NAME" < "$migration"
            echo -e "${GREEN}✓ $migration_name appliquée${NC}"
        done
        
        echo -e "${GREEN}✅ Toutes les migrations ont été appliquées!${NC}"
        ;;
        
    4)
        echo -e "${YELLOW}Ajout des données de test...${NC}"
        
        if [ ! -f "$DB_DIR/$DB_NAME" ]; then
            echo -e "${RED}❌ Erreur: La base de données n'existe pas${NC}"
            echo "Veuillez d'abord créer la base de données (option 1, 2 ou 3)"
            exit 1
        fi
        
        sqlite3 "$DB_DIR/$DB_NAME" < "$SEEDS_DIR/licenses.sql"
        echo -e "${GREEN}✓ Licences de test ajoutées${NC}"
        sqlite3 "$DB_DIR/$DB_NAME" < "$SEEDS_DIR/api_keys.sql"
        echo -e "${GREEN}✓ Clés API de test ajoutées${NC}"
        echo -e "${GREEN}✅ Données de test ajoutées!${NC}"
        ;;
        
    5)
        echo -e "${RED}⚠️  ATTENTION: Cette opération supprimera toutes les données!${NC}"
        read -p "Êtes-vous sûr de vouloir réinitialiser? [o/N]: " confirm
        if [[ $confirm == [oO] ]]; then
            rm -f "$DB_DIR/$DB_NAME"
            echo -e "${GREEN}✓ Base de données supprimée${NC}"
            
            sqlite3 "$DB_DIR/$DB_NAME" < "$SCHEMA_FILE"
            echo -e "${GREEN}✓ Schéma recréé${NC}"
            
            read -p "Ajouter les données de test? [o/N]: " add_seeds
            if [[ $add_seeds == [oO] ]]; then
                sqlite3 "$DB_DIR/$DB_NAME" < "$SEEDS_DIR/licenses.sql"
                sqlite3 "$DB_DIR/$DB_NAME" < "$SEEDS_DIR/api_keys.sql"
                echo -e "${GREEN}✓ Données de test ajoutées${NC}"
            fi
            
            echo -e "${GREEN}✅ Base de données réinitialisée!${NC}"
        else
            echo -e "${YELLOW}Réinitialisation annulée${NC}"
        fi
        ;;
        
    6)
        echo -e "${YELLOW}Vérification de l'intégrité...${NC}"
        
        if [ ! -f "$DB_DIR/$DB_NAME" ]; then
            echo -e "${RED}❌ Erreur: La base de données n'existe pas${NC}"
            exit 1
        fi
        
        # Vérifier l'intégrité
        result=$(sqlite3 "$DB_DIR/$DB_NAME" "PRAGMA integrity_check;")
        if [ "$result" == "ok" ]; then
            echo -e "${GREEN}✅ La base de données est intègre${NC}"
        else
            echo -e "${RED}❌ Problèmes détectés:${NC}"
            echo "$result"
        fi
        
        # Statistiques
        echo ""
        echo -e "${BLUE}Statistiques:${NC}"
        sqlite3 "$DB_DIR/$DB_NAME" << EOF
.mode column
.headers on
SELECT 
    name as Table,
    (SELECT COUNT(*) FROM sqlite_master WHERE type='index' AND tbl_name=m.name) as Indexes
FROM sqlite_master m
WHERE type='table' AND name NOT LIKE 'sqlite_%'
ORDER BY name;
EOF
        ;;
        
    7)
        echo -e "${YELLOW}Sauvegarde de la base de données...${NC}"
        
        if [ ! -f "$DB_DIR/$DB_NAME" ]; then
            echo -e "${RED}❌ Erreur: La base de données n'existe pas${NC}"
            exit 1
        fi
        
        BACKUP_NAME="$DB_NAME.backup-$(date +%Y%m%d-%H%M%S)"
        cp "$DB_DIR/$DB_NAME" "$DB_DIR/$BACKUP_NAME"
        
        # Créer aussi un dump SQL
        DUMP_NAME="$DB_NAME.dump-$(date +%Y%m%d-%H%M%S).sql"
        sqlite3 "$DB_DIR/$DB_NAME" .dump > "$DB_DIR/$DUMP_NAME"
        
        echo -e "${GREEN}✅ Sauvegarde créée:${NC}"
        echo "  - Fichier binaire: $BACKUP_NAME"
        echo "  - Dump SQL: $DUMP_NAME"
        ;;
        
    8)
        echo -e "${YELLOW}Au revoir!${NC}"
        exit 0
        ;;
        
    *)
        echo -e "${RED}❌ Option invalide${NC}"
        exit 1
        ;;
esac

# Afficher des informations utiles
echo ""
echo -e "${BLUE}ℹ️  Informations:${NC}"
echo "  Base de données: $DB_DIR/$DB_NAME"
echo ""
echo "Commandes utiles:"
echo "  - Ouvrir la base: sqlite3 $DB_NAME"
echo "  - Sauvegarder: ./init-db.sh (option 7)"
echo "  - Vérifier: ./init-db.sh (option 6)"
echo ""
echo -e "${GREEN}✅ Terminé!${NC}"