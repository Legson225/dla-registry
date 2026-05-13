#!/bin/bash

# =============================================================================
# DLA Registry - Script de Restauration PostgreSQL
# =============================================================================
# Ce script restaure une base de données PostgreSQL à partir d'un backup
# Usage: ./restore.sh [backup_file.sql.gz]
# =============================================================================

set -e

# Configuration
BACKUP_DIR="/backups"

# Couleurs pour les logs
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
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

log_question() {
    echo -e "${BLUE}[QUESTION]${NC} $1"
}

# Vérifier que les variables d'environnement sont définies
if [ -z "$PGHOST" ] || [ -z "$PGDATABASE" ] || [ -z "$PGUSER" ]; then
    log_error "Variables d'environnement manquantes (PGHOST, PGDATABASE, PGUSER)"
    exit 1
fi

# Fonction pour lister les backups disponibles
list_backups() {
    log_info "Backups disponibles dans $BACKUP_DIR:"
    ls -lht "$BACKUP_DIR"/dla_registry_backup_*.sql.gz 2>/dev/null | nl || {
        log_error "Aucun backup trouvé dans $BACKUP_DIR"
        exit 1
    }
}

# Déterminer le fichier de backup à utiliser
if [ -z "$1" ]; then
    list_backups
    log_question "Entrez le numéro du backup à restaurer (ou 0 pour le plus récent):"
    read -r BACKUP_NUM
    
    if [ "$BACKUP_NUM" = "0" ]; then
        BACKUP_FILE=$(ls -t "$BACKUP_DIR"/dla_registry_backup_*.sql.gz 2>/dev/null | head -1)
    else
        BACKUP_FILE=$(ls -t "$BACKUP_DIR"/dla_registry_backup_*.sql.gz 2>/dev/null | sed -n "${BACKUP_NUM}p")
    fi
else
    BACKUP_FILE="$1"
fi

# Vérifier que le fichier existe
if [ ! -f "$BACKUP_FILE" ]; then
    log_error "Fichier de backup introuvable: $BACKUP_FILE"
    exit 1
fi

log_info "Fichier de backup sélectionné: $BACKUP_FILE"
log_info "Taille: $(du -h "$BACKUP_FILE" | cut -f1)"

# Confirmation
log_warning "⚠️  ATTENTION: Cette opération va ÉCRASER la base de données $PGDATABASE!"
log_question "Êtes-vous sûr de vouloir continuer? (yes/no):"
read -r CONFIRMATION

if [ "$CONFIRMATION" != "yes" ]; then
    log_info "Restauration annulée"
    exit 0
fi

# Créer un backup de sécurité avant la restauration
log_info "Création d'un backup de sécurité avant restauration..."
SAFETY_BACKUP="$BACKUP_DIR/safety_backup_$(date +%Y%m%d_%H%M%S).sql.gz"
if pg_dump -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" -d "$PGDATABASE" | gzip > "$SAFETY_BACKUP"; then
    log_info "Backup de sécurité créé: $SAFETY_BACKUP"
else
    log_warning "Impossible de créer le backup de sécurité, mais on continue..."
fi

# Déconnecter tous les utilisateurs
log_info "Déconnexion de tous les utilisateurs de la base de données..."
psql -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" -d postgres -c "
    SELECT pg_terminate_backend(pg_stat_activity.pid)
    FROM pg_stat_activity
    WHERE pg_stat_activity.datname = '$PGDATABASE'
      AND pid <> pg_backend_pid();
" || log_warning "Impossible de déconnecter certains utilisateurs"

# Supprimer et recréer la base de données
log_info "Suppression de la base de données $PGDATABASE..."
psql -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" -d postgres -c "DROP DATABASE IF EXISTS $PGDATABASE;"

log_info "Création de la base de données $PGDATABASE..."
psql -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" -d postgres -c "CREATE DATABASE $PGDATABASE;"

# Restaurer le backup
log_info "Restauration du backup..."
if gunzip -c "$BACKUP_FILE" | psql -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" -d "$PGDATABASE" > /dev/null 2>&1; then
    log_info "Restauration terminée avec succès!"
    
    # Vérifier la restauration
    log_info "Vérification de la restauration..."
    TABLE_COUNT=$(psql -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" -d "$PGDATABASE" -t -c "
        SELECT COUNT(*)
        FROM information_schema.tables
        WHERE table_schema = 'public';
    " | tr -d ' ')
    
    log_info "Nombre de tables restaurées: $TABLE_COUNT"
    
    if [ "$TABLE_COUNT" -gt 0 ]; then
        log_info "====================================="
        log_info "✅ Restauration réussie!"
        log_info "====================================="
        
        # Supprimer le backup de sécurité si tout s'est bien passé
        log_question "Voulez-vous supprimer le backup de sécurité? (yes/no):"
        read -r DELETE_SAFETY
        if [ "$DELETE_SAFETY" = "yes" ]; then
            rm -f "$SAFETY_BACKUP"
            log_info "Backup de sécurité supprimé"
        else
            log_info "Backup de sécurité conservé: $SAFETY_BACKUP"
        fi
    else
        log_warning "La restauration semble avoir échoué (0 tables trouvées)"
        log_info "Backup de sécurité conservé: $SAFETY_BACKUP"
    fi
else
    log_error "Échec de la restauration!"
    log_info "Backup de sécurité conservé: $SAFETY_BACKUP"
    exit 1
fi

exit 0