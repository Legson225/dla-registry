#!/bin/bash

# =============================================================================
# DLA Registry - Script de Backup PostgreSQL
# =============================================================================
# Ce script effectue un backup complet de la base de données PostgreSQL
# et conserve les 7 derniers backups
# =============================================================================

set -e

# Configuration
BACKUP_DIR="/backups"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="$BACKUP_DIR/dla_registry_backup_$TIMESTAMP.sql.gz"
RETENTION_DAYS=7

# Couleurs pour les logs
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Fonction de log
log_info() {
    echo -e "${GREEN}[INFO]${NC} $(date '+%Y-%m-%d %H:%M:%S') - $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $(date '+%Y-%m-%d %H:%M:%S') - $1" >&2
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $(date '+%Y-%m-%d %H:%M:%S') - $1"
}

# Vérifier que les variables d'environnement sont définies
if [ -z "$PGHOST" ] || [ -z "$PGDATABASE" ] || [ -z "$PGUSER" ]; then
    log_error "Variables d'environnement manquantes (PGHOST, PGDATABASE, PGUSER)"
    exit 1
fi

# Créer le répertoire de backup s'il n'existe pas
mkdir -p "$BACKUP_DIR"

log_info "Démarrage du backup de la base de données $PGDATABASE"

# Effectuer le backup
log_info "Création du backup: $BACKUP_FILE"
if pg_dump -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" -d "$PGDATABASE" | gzip > "$BACKUP_FILE"; then
    log_info "Backup créé avec succès: $BACKUP_FILE"
    
    # Vérifier la taille du fichier
    SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
    log_info "Taille du backup: $SIZE"
else
    log_error "Échec de la création du backup"
    exit 1
fi

# Nettoyer les anciens backups
log_info "Nettoyage des backups de plus de $RETENTION_DAYS jours"
DELETED_COUNT=$(find "$BACKUP_DIR" -name "dla_registry_backup_*.sql.gz" -type f -mtime +$RETENTION_DAYS -delete -print | wc -l)

if [ "$DELETED_COUNT" -gt 0 ]; then
    log_info "$DELETED_COUNT ancien(s) backup(s) supprimé(s)"
else
    log_info "Aucun ancien backup à supprimer"
fi

# Lister les backups existants
log_info "Backups actuels:"
ls -lh "$BACKUP_DIR"/dla_registry_backup_*.sql.gz 2>/dev/null || log_warning "Aucun backup trouvé"

# Statistiques
TOTAL_BACKUPS=$(ls "$BACKUP_DIR"/dla_registry_backup_*.sql.gz 2>/dev/null | wc -l)
TOTAL_SIZE=$(du -sh "$BACKUP_DIR" 2>/dev/null | cut -f1)

log_info "====================================="
log_info "Backup terminé avec succès!"
log_info "Total de backups: $TOTAL_BACKUPS"
log_info "Espace utilisé: $TOTAL_SIZE"
log_info "====================================="

exit 0