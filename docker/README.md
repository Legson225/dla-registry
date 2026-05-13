# 🐳 DLA Registry - Configuration Docker

Ce dossier contient toutes les configurations Docker pour le développement et la production de DLA Registry.

---

## 📁 Fichiers Disponibles

```
docker/
├── docker-compose.dev.yml     # Environnement développement
├── docker-compose.prod.yml    # Environnement production
├── init-db.sql                # Script initialisation PostgreSQL
├── .env.example               # Template variables production
└── README.md                  # Ce fichier
```

---

## 🚀 Démarrage Rapide

### Développement

```bash
# Démarrer PostgreSQL + Redis
docker-compose -f docker/docker-compose.dev.yml up -d

# Vérifier que les services sont démarrés
docker-compose -f docker/docker-compose.dev.yml ps

# Voir les logs
docker-compose -f docker/docker-compose.dev.yml logs -f

# Arrêter les services
docker-compose -f docker/docker-compose.dev.yml down
```

### Production

```bash
# 1. Créer le fichier .env
cd docker
cp .env.example .env
nano .env  # Configurez vos variables

# 2. Construire et démarrer
docker-compose -f docker/docker-compose.prod.yml up -d --build

# 3. Vérifier les services
docker-compose -f docker/docker-compose.prod.yml ps

# 4. Voir les logs
docker-compose -f docker/docker-compose.prod.yml logs -f backend
```

---

## 🛠️ Services Disponibles

### Environnement Développement

| Service | Port | Description | Accès |
|---------|------|-------------|-------|
| **PostgreSQL** | 5432 | Base de données principale | `localhost:5432` |
| **Redis** | 6379 | Cache et sessions | `localhost:6379` |
| **pgAdmin** | 5050 | Interface PostgreSQL (optionnel) | `http://localhost:5050` |
| **Redis Commander** | 8081 | Interface Redis (optionnel) | `http://localhost:8081` |
| **MailHog** | 8025 | Serveur SMTP test (optionnel) | `http://localhost:8025` |

### Environnement Production

| Service | Port | Description |
|---------|------|-------------|
| **Backend** | 3000 | API Node.js |
| **Frontend** | 80, 443 | Application React |
| **PostgreSQL** | - | Base de données (non exposé) |
| **Redis** | - | Cache (non exposé) |

---

## 🔧 Configuration Détaillée

### docker-compose.dev.yml

**Services principaux :**
- ✅ PostgreSQL 15 avec base `dla_registry_dev`
- ✅ Redis 7 avec persistence
- ✅ Health checks automatiques
- ✅ Network isolé `dla-network`

**Services optionnels (profiles) :**
```bash
# Démarrer avec pgAdmin
docker-compose -f docker/docker-compose.dev.yml --profile admin up -d

# Démarrer avec MailHog
docker-compose -f docker/docker-compose.dev.yml --profile mail up -d

# Démarrer avec tous les services
docker-compose -f docker/docker-compose.dev.yml --profile admin --profile mail up -d
```

**Identifiants par défaut :**
- PostgreSQL : `postgres` / `postgres`
- Redis : Password `dev_redis_password`
- pgAdmin : `admin@djologbaha.com` / `admin`
- Redis Commander : `admin` / `admin`

### docker-compose.prod.yml

**Services :**
- ✅ Backend API (construit depuis ../backend/Dockerfile)
- ✅ Frontend React (construit depuis ../frontend/Dockerfile)
- ✅ PostgreSQL (données persistées)
- ✅ Redis (données persistées)
- ✅ Backup automatique (optionnel)

**Sécurité :**
- 🔒 PostgreSQL et Redis non exposés publiquement
- 🔒 Variables d'environnement sécurisées
- 🔒 SSL/TLS configuré pour HTTPS
- 🔒 Health checks actifs

---

## 📊 Gestion des Données

### Volumes Créés

**Développement :**
```bash
dla-registry-postgres-data-dev    # Données PostgreSQL
dla-registry-redis-data-dev       # Données Redis
dla-registry-pgadmin-data-dev     # Configuration pgAdmin
```

**Production :**
```bash
dla-registry-postgres-data-prod   # Données PostgreSQL
dla-registry-postgres-backup-prod # Backups PostgreSQL
dla-registry-redis-data-prod      # Données Redis
dla-registry-nginx-logs-prod      # Logs Nginx
```

### Sauvegardes

**Backup manuel :**
```bash
# PostgreSQL
docker exec dla-registry-postgres-prod pg_dump -U postgres dla_registry > backup.sql

# Restaurer
docker exec -i dla-registry-postgres-prod psql -U postgres dla_registry < backup.sql
```

**Backup automatique (production) :**
```bash
# Activer le service de backup
docker-compose -f docker/docker-compose.prod.yml --profile backup up -d
```

---

## 🔍 Commandes Utiles

### Gestion des Conteneurs

```bash
# Lister les conteneurs
docker-compose -f docker/docker-compose.dev.yml ps

# Voir les logs
docker-compose -f docker/docker-compose.dev.yml logs -f postgres
docker-compose -f docker/docker-compose.dev.yml logs -f redis

# Redémarrer un service
docker-compose -f docker/docker-compose.dev.yml restart postgres

# Arrêter un service spécifique
docker-compose -f docker/docker-compose.dev.yml stop postgres

# Supprimer les conteneurs et volumes
docker-compose -f docker/docker-compose.dev.yml down -v
```

### Accès aux Conteneurs

```bash
# Shell PostgreSQL
docker exec -it dla-registry-postgres-dev psql -U postgres -d dla_registry_dev

# Shell Redis
docker exec -it dla-registry-redis-dev redis-cli -a dev_redis_password

# Shell conteneur
docker exec -it dla-registry-postgres-dev sh
```

### Maintenance

```bash
# Nettoyer les volumes inutilisés
docker volume prune

# Nettoyer les images inutilisées
docker image prune -a

# Voir l'utilisation disque
docker system df

# Tout nettoyer (⚠️ ATTENTION)
docker system prune -a --volumes
```

---

## 🐛 Debugging

### PostgreSQL ne démarre pas

```bash
# Voir les logs détaillés
docker logs dla-registry-postgres-dev

# Vérifier les permissions des volumes
docker volume inspect dla-registry-postgres-data-dev

# Recréer le conteneur
docker-compose -f docker/docker-compose.dev.yml up -d --force-recreate postgres
```

### Redis ne se connecte pas

```bash
# Tester la connexion
docker exec -it dla-registry-redis-dev redis-cli -a dev_redis_password ping

# Voir les logs
docker logs dla-registry-redis-dev

# Vérifier la configuration
docker exec -it dla-registry-redis-dev redis-cli -a dev_redis_password CONFIG GET "*"
```

### Problèmes de réseau

```bash
# Vérifier le réseau
docker network ls
docker network inspect dla-registry-network-dev

# Recréer le réseau
docker-compose -f docker/docker-compose.dev.yml down
docker-compose -f docker/docker-compose.dev.yml up -d
```

---

## 🔐 Sécurité Production

### Checklist avant déploiement :

- [ ] ✅ Changez TOUS les mots de passe dans `.env`
- [ ] ✅ Utilisez des secrets forts (min 32 caractères)
- [ ] ✅ Configurez SSL/TLS (Let's Encrypt recommandé)
- [ ] ✅ Limitez l'accès réseau (firewall)
- [ ] ✅ Configurez les backups automatiques
- [ ] ✅ Activez les health checks
- [ ] ✅ Configurez monitoring (Prometheus/Grafana)
- [ ] ✅ Testez la restauration des backups
- [ ] ✅ Documentez les procédures d'urgence

### Recommandations :

1. **Secrets Management :** Utilisez Docker Secrets ou HashiCorp Vault
2. **SSL/TLS :** Utilisez Let's Encrypt avec Certbot
3. **Monitoring :** Ajoutez Prometheus + Grafana
4. **Logs :** Centralisez avec ELK Stack ou Loki
5. **Updates :** Automatisez avec Watchtower ou Renovate

---

## 📈 Monitoring

### Health Checks

Tous les services ont des health checks configurés :

```bash
# Vérifier l'état de santé
docker-compose -f docker/docker-compose.dev.yml ps

# Exemple de sortie :
# NAME                    STATUS                   PORTS
# postgres                Up (healthy)             5432/tcp
# redis                   Up (healthy)             6379/tcp
```

### Métriques

```bash
# Stats en temps réel
docker stats

# Stats d'un conteneur spécifique
docker stats dla-registry-postgres-dev
```

---

## 🚢 Déploiement

### Développement Local

```bash
# 1. Démarrer les services
docker-compose -f docker/docker-compose.dev.yml up -d

# 2. Attendre que les services soient healthy
docker-compose -f docker/docker-compose.dev.yml ps

# 3. Exécuter les migrations (depuis backend/)
cd ../backend
npx sequelize-cli db:migrate

# 4. Démarrer l'app
npm run dev
```

### Production (VPS/Cloud)

```bash
# 1. Cloner le projet
git clone https://github.com/votre-org/dla-registry.git
cd dla-registry/docker

# 2. Configurer l'environnement
cp .env.example .env
nano .env  # Éditer les variables

# 3. Construire et démarrer
docker-compose -f docker-compose.prod.yml up -d --build

# 4. Exécuter les migrations
docker-compose -f docker-compose.prod.yml exec backend npx sequelize-cli db:migrate

# 5. Vérifier les logs
docker-compose -f docker-compose.prod.yml logs -f
```

---

## 📝 Notes

### Ports Utilisés

**Développement :**
- 5432 : PostgreSQL
- 6379 : Redis
- 5050 : pgAdmin
- 8081 : Redis Commander
- 8025 : MailHog Web UI
- 1025 : MailHog SMTP

**Production :**
- 80 : HTTP (Frontend)
- 443 : HTTPS (Frontend)
- 3000 : Backend API

### Persistance des Données

Les données sont persistées dans des volumes Docker nommés. Même si vous supprimez les conteneurs, les données restent :

```bash
# Supprimer conteneurs mais garder les données
docker-compose -f docker/docker-compose.dev.yml down

# Supprimer conteneurs ET données (⚠️ ATTENTION)
docker-compose -f docker/docker-compose.dev.yml down -v
```

---

## 🆘 Support

Si vous rencontrez des problèmes :

1. Consultez les logs : `docker-compose logs -f`
2. Vérifiez les health checks : `docker-compose ps`
3. Consultez la documentation Docker : https://docs.docker.com
4. Créez une issue sur GitHub

---

**Dernière mise à jour : Janvier 2025**
**Version : 2.2.9**