# 🚀 Démarrage Rapide avec Docker - DLA Registry

## ⚡ En 3 Commandes !

### Pour le Développement

```bash
# 1. Démarrer PostgreSQL + Redis
docker-compose -f docker/docker-compose.dev.yml up -d

# 2. Vérifier que tout fonctionne
docker-compose -f docker/docker-compose.dev.yml ps

# 3. Vous êtes prêt ! Les services sont disponibles :
# - PostgreSQL: localhost:5432
# - Redis: localhost:6379
```

---

## 📋 Checklist Avant de Commencer

- [ ] Docker est installé : `docker --version`
- [ ] Docker Compose est installé : `docker-compose --version`
- [ ] Vous êtes dans le dossier du projet

---

## 🎯 Scénarios d'Utilisation

### Scénario 1 : Développement Simple

**Besoins :** Juste PostgreSQL et Redis pour développer

```bash
# Démarrer
docker-compose -f docker/docker-compose.dev.yml up -d

# Arrêter
docker-compose -f docker/docker-compose.dev.yml down
```

### Scénario 2 : Développement Complet

**Besoins :** PostgreSQL + Redis + Interface graphique

```bash
# Démarrer avec pgAdmin et Redis Commander
docker-compose -f docker/docker-compose.dev.yml --profile admin up -d

# Accès aux interfaces :
# - pgAdmin: http://localhost:5050 (admin@djologbaha.com / admin)
# - Redis Commander: http://localhost:8081 (admin / admin)
```

### Scénario 3 : Test des Emails

**Besoins :** PostgreSQL + Redis + MailHog (serveur SMTP test)

```bash
# Démarrer avec MailHog
docker-compose -f docker/docker-compose.dev.yml --profile mail up -d

# Accès :
# - Interface Web: http://localhost:8025
# - SMTP Server: localhost:1025
```

### Scénario 4 : Production Locale

**Besoins :** Tester l'environnement de production en local

```bash
# 1. Créer le fichier .env
cd docker
cp .env.example .env
nano .env  # Configurer les variables

# 2. Construire et démarrer
docker-compose -f docker-compose.prod.yml up -d --build

# 3. Accès :
# - Frontend: http://localhost
# - Backend API: http://localhost:3000
```

---

## 🔧 Commandes Essentielles

### Démarrage et Arrêt

```bash
# Démarrer en mode détaché (background)
docker-compose -f docker/docker-compose.dev.yml up -d

# Démarrer en mode interactif (voir les logs)
docker-compose -f docker/docker-compose.dev.yml up

# Arrêter les services
docker-compose -f docker/docker-compose.dev.yml down

# Arrêter ET supprimer les données (⚠️ ATTENTION)
docker-compose -f docker/docker-compose.dev.yml down -v
```

### Monitoring

```bash
# Voir l'état des services
docker-compose -f docker/docker-compose.dev.yml ps

# Voir les logs en temps réel
docker-compose -f docker/docker-compose.dev.yml logs -f

# Voir les logs d'un service spécifique
docker-compose -f docker/docker-compose.dev.yml logs -f postgres
docker-compose -f docker/docker-compose.dev.yml logs -f redis
```

### Maintenance

```bash
# Redémarrer un service
docker-compose -f docker/docker-compose.dev.yml restart postgres

# Reconstruire les images
docker-compose -f docker/docker-compose.dev.yml build

# Reconstruire et redémarrer
docker-compose -f docker/docker-compose.dev.yml up -d --build
```

---

## 🔍 Accès aux Services

### PostgreSQL

```bash
# Ligne de commande psql
docker exec -it dla-registry-postgres-dev psql -U postgres -d dla_registry_dev

# Quelques commandes utiles :
# \l              # Lister les bases de données
# \c nom_db       # Se connecter à une base
# \dt             # Lister les tables
# \d nom_table    # Décrire une table
# \q              # Quitter
```

**Connexion externe :**
- Host: `localhost`
- Port: `5432`
- Database: `dla_registry_dev`
- User: `postgres`
- Password: `postgres`

### Redis

```bash
# Redis CLI
docker exec -it dla-registry-redis-dev redis-cli -a dev_redis_password

# Quelques commandes utiles :
# PING            # Tester la connexion
# KEYS *          # Lister toutes les clés
# GET cle         # Obtenir une valeur
# SET cle valeur  # Définir une valeur
# FLUSHALL        # Supprimer toutes les données (⚠️)
# EXIT            # Quitter
```

**Connexion externe :**
- Host: `localhost`
- Port: `6379`
- Password: `dev_redis_password`

---

## 🐛 Résolution de Problèmes

### Erreur : "Port already allocated"

**Problème :** Le port 5432 ou 6379 est déjà utilisé

**Solution :**
```bash
# Trouver quel processus utilise le port
sudo lsof -i :5432
sudo lsof -i :6379

# Ou modifier le port dans docker-compose.dev.yml
ports:
  - "5433:5432"  # Au lieu de 5432:5432
```

### Erreur : "Cannot connect to database"

**Solution :**
```bash
# 1. Vérifier que le conteneur est démarré
docker-compose -f docker/docker-compose.dev.yml ps

# 2. Vérifier les logs
docker-compose -f docker/docker-compose.dev.yml logs postgres

# 3. Attendre le health check
# Le service doit afficher "healthy"

# 4. Redémarrer le service
docker-compose -f docker/docker-compose.dev.yml restart postgres
```

### Erreur : Permission denied sur les volumes

**Solution :**
```bash
# Sur Linux, ajouter votre utilisateur au groupe docker
sudo usermod -aG docker $USER

# Puis déconnectez-vous et reconnectez-vous
```

### Conteneur qui redémarre en boucle

**Solution :**
```bash
# Voir les logs détaillés
docker logs --tail 100 dla-registry-postgres-dev

# Supprimer les données et recommencer
docker-compose -f docker/docker-compose.dev.yml down -v
docker-compose -f docker/docker-compose.dev.yml up -d
```

---

## 💾 Sauvegarde et Restauration

### Backup Manuel

```bash
# Backup PostgreSQL
docker exec dla-registry-postgres-dev pg_dump -U postgres dla_registry_dev > backup_$(date +%Y%m%d).sql

# Backup compressé
docker exec dla-registry-postgres-dev pg_dump -U postgres dla_registry_dev | gzip > backup_$(date +%Y%m%d).sql.gz
```

### Restauration

```bash
# Depuis un fichier .sql
docker exec -i dla-registry-postgres-dev psql -U postgres dla_registry_dev < backup.sql

# Depuis un fichier .sql.gz
gunzip -c backup.sql.gz | docker exec -i dla-registry-postgres-dev psql -U postgres dla_registry_dev
```

### Backup Automatique (Production)

```bash
# Utiliser le script fourni
docker exec dla-registry-backup-prod /backup.sh

# Ou activer le service de backup
docker-compose -f docker-compose.prod.yml --profile backup up -d
```

---

## 🔒 Sécurité

### Développement

- ✅ Mots de passe simples OK (dev_redis_password, postgres)
- ✅ Ports exposés OK (5432, 6379)
- ✅ Pas de SSL requis

### Production

- 🔒 CHANGEZ tous les mots de passe dans `.env`
- 🔒 N'exposez PAS PostgreSQL et Redis publiquement
- 🔒 Utilisez SSL/TLS
- 🔒 Configurez le firewall
- 🔒 Activez les backups automatiques

---

## 📚 Ressources

### Documentation
- [README Docker complet](./README.md)
- [Documentation PostgreSQL](https://www.postgresql.org/docs/)
- [Documentation Redis](https://redis.io/docs/)
- [Documentation Docker Compose](https://docs.docker.com/compose/)

### Interfaces Web (Développement)
- **pgAdmin** : http://localhost:5050
- **Redis Commander** : http://localhost:8081
- **MailHog** : http://localhost:8025

---

## ✅ Checklist de Vérification

Avant de développer, vérifiez que :

- [ ] Les conteneurs sont "Up" : `docker-compose ps`
- [ ] PostgreSQL est "healthy"
- [ ] Redis est "healthy"
- [ ] Vous pouvez vous connecter à PostgreSQL
- [ ] Vous pouvez vous connecter à Redis
- [ ] Les migrations ont été exécutées (depuis le backend)

---

## 🎓 Exemples Pratiques

### Créer une base de données de test

```bash
docker exec -it dla-registry-postgres-dev psql -U postgres -c "CREATE DATABASE test_db;"
```

### Exécuter un script SQL

```bash
docker exec -i dla-registry-postgres-dev psql -U postgres dla_registry_dev < schema.sql
```

### Vider la base Redis

```bash
docker exec -it dla-registry-redis-dev redis-cli -a dev_redis_password FLUSHALL
```

### Exporter/Importer des données

```bash
# Export
docker exec dla-registry-postgres-dev pg_dump -U postgres -t users dla_registry_dev > users.sql

# Import
docker exec -i dla-registry-postgres-dev psql -U postgres dla_registry_dev < users.sql
```

---

**Bon développement ! 🚀**