# 🐳 Configuration Docker Complète - DLA Registry v2.2.9

## ✅ TOUS LES FICHIERS DOCKER CRÉÉS AVEC SUCCÈS !

---

## 📦 Fichiers Créés (8 fichiers)

### 🚀 Fichiers Principaux

1. **docker-compose.dev.yml** ⭐
   - Configuration développement complète
   - PostgreSQL 15 + Redis 7
   - pgAdmin et Redis Commander (optionnels)
   - MailHog pour tester les emails (optionnel)
   - Health checks automatiques
   - Network isolé

2. **docker-compose.prod.yml**
   - Configuration production complète
   - Backend + Frontend + PostgreSQL + Redis
   - Multi-stage builds optimisés
   - SSL/TLS ready
   - Backup automatique (optionnel)
   - Services non exposés publiquement
   - Health checks production

3. **init-db.sql**
   - Script d'initialisation PostgreSQL
   - Crée les bases dev + test
   - Active les extensions (uuid-ossp, pgcrypto)
   - Exécuté automatiquement au premier démarrage

### ⚙️ Configuration

4. **.env.example**
   - Template complet des variables production
   - Toutes les variables nécessaires
   - Commentaires explicatifs
   - Sections organisées par service

### 📖 Documentation

5. **README.md** (Complet - 350+ lignes)
   - Guide complet Docker
   - Tous les services expliqués
   - Commandes utiles
   - Debugging
   - Sécurité
   - Monitoring
   - Backup/Restore

6. **QUICKSTART.md**
   - Démarrage en 3 commandes
   - Scénarios d'utilisation
   - Commandes essentielles
   - Résolution de problèmes
   - Exemples pratiques

### 🛠️ Scripts Utilitaires

7. **scripts/backup.sh**
   - Backup automatique PostgreSQL
   - Compression gzip
   - Rétention 7 jours
   - Logs colorés
   - Vérification taille

8. **scripts/restore.sh**
   - Restauration interactive
   - Backup de sécurité avant restauration
   - Vérification post-restauration
   - Confirmation utilisateur
   - Gestion des erreurs

---

## 🎯 DÉMARRAGE ULTRA-RAPIDE

### En 1 Commande !

```bash
docker-compose -f docker/docker-compose.dev.yml up -d
```

**C'est tout ! Vous avez maintenant :**
- ✅ PostgreSQL sur le port 5432
- ✅ Redis sur le port 6379
- ✅ Tous les services prêts à l'emploi

---

## 📊 Services Disponibles

### Développement (docker-compose.dev.yml)

| Service | Port | Identifiants | Description |
|---------|------|--------------|-------------|
| **PostgreSQL** | 5432 | postgres / postgres | Base de données |
| **Redis** | 6379 | Password: dev_redis_password | Cache |
| **pgAdmin** | 5050 | admin@djologbaha.com / admin | Interface PostgreSQL (optionnel) |
| **Redis Commander** | 8081 | admin / admin | Interface Redis (optionnel) |
| **MailHog** | 8025 | - | Serveur SMTP test (optionnel) |

### Production (docker-compose.prod.yml)

| Service | Port | Description |
|---------|------|-------------|
| **Frontend** | 80, 443 | Application React + Nginx |
| **Backend** | 3000 | API Node.js/Express |
| **PostgreSQL** | - | Base de données (non exposé) |
| **Redis** | - | Cache (non exposé) |
| **Backup** | - | Service backup auto (optionnel) |

---

## 🚀 Cas d'Usage

### Cas 1 : Développement Simple

**Besoin :** Juste PostgreSQL et Redis

```bash
docker-compose -f docker/docker-compose.dev.yml up -d
```

### Cas 2 : Développement avec Interfaces Graphiques

**Besoin :** PostgreSQL + Redis + pgAdmin + Redis Commander

```bash
docker-compose -f docker/docker-compose.dev.yml --profile admin up -d
```

Accès :
- pgAdmin : http://localhost:5050
- Redis Commander : http://localhost:8081

### Cas 3 : Test des Emails

**Besoin :** PostgreSQL + Redis + MailHog

```bash
docker-compose -f docker/docker-compose.dev.yml --profile mail up -d
```

Accès :
- MailHog Web : http://localhost:8025
- SMTP : localhost:1025

### Cas 4 : Production Locale

**Besoin :** Tester en production localement

```bash
# 1. Configurer
cd docker
cp .env.example .env
nano .env

# 2. Démarrer
docker-compose -f docker-compose.prod.yml up -d --build
```

---

## 🔧 Commandes Essentielles

```bash
# Démarrer
docker-compose -f docker/docker-compose.dev.yml up -d

# Voir l'état
docker-compose -f docker/docker-compose.dev.yml ps

# Voir les logs
docker-compose -f docker/docker-compose.dev.yml logs -f

# Arrêter
docker-compose -f docker/docker-compose.dev.yml down

# Arrêter ET supprimer les données
docker-compose -f docker/docker-compose.dev.yml down -v
```

---

## 💾 Backup & Restore

### Backup Manuel

```bash
docker exec dla-registry-postgres-dev pg_dump -U postgres dla_registry_dev > backup.sql
```

### Restauration

```bash
docker exec -i dla-registry-postgres-dev psql -U postgres dla_registry_dev < backup.sql
```

### Backup Automatique (Production)

```bash
# Activer le service de backup
docker-compose -f docker-compose.prod.yml --profile backup up -d

# Le backup s'exécute automatiquement chaque jour
# Les backups sont conservés 7 jours
```

---

## 🔍 Accès aux Services

### PostgreSQL

```bash
# Ligne de commande
docker exec -it dla-registry-postgres-dev psql -U postgres -d dla_registry_dev

# Via une app externe
Host: localhost
Port: 5432
Database: dla_registry_dev
User: postgres
Password: postgres
```

### Redis

```bash
# Redis CLI
docker exec -it dla-registry-redis-dev redis-cli -a dev_redis_password

# Via une app externe
Host: localhost
Port: 6379
Password: dev_redis_password
```

---

## 🐛 Résolution de Problèmes

### Port déjà utilisé

**Erreur :** `Bind for 0.0.0.0:5432 failed: port is already allocated`

**Solution :** Changez le port dans docker-compose.dev.yml
```yaml
ports:
  - "5433:5432"  # Au lieu de 5432:5432
```

### Service ne démarre pas

```bash
# Voir les logs
docker logs dla-registry-postgres-dev

# Redémarrer
docker-compose -f docker/docker-compose.dev.yml restart postgres

# Recréer complètement
docker-compose -f docker/docker-compose.dev.yml down -v
docker-compose -f docker/docker-compose.dev.yml up -d
```

---

## ✅ Checklist de Vérification

Vérifiez que tout fonctionne :

```bash
# 1. Services démarrés
docker-compose -f docker/docker-compose.dev.yml ps

# Doit afficher :
# NAME                    STATUS
# postgres                Up (healthy)
# redis                   Up (healthy)

# 2. Connexion PostgreSQL
docker exec -it dla-registry-postgres-dev psql -U postgres -c "SELECT version();"

# 3. Connexion Redis
docker exec -it dla-registry-redis-dev redis-cli -a dev_redis_password PING
# Doit afficher : PONG
```

---

## 📚 Documentation

- **QUICKSTART.md** - Démarrage rapide (8 Ko)
- **README.md** - Documentation complète (10 Ko)
- Consultez ces fichiers pour plus de détails

---

## 🎓 Exemples d'Utilisation

### Créer une base de test

```bash
docker exec dla-registry-postgres-dev createdb -U postgres test_db
```

### Exécuter un script SQL

```bash
docker exec -i dla-registry-postgres-dev psql -U postgres dla_registry_dev < schema.sql
```

### Vider Redis

```bash
docker exec dla-registry-redis-dev redis-cli -a dev_redis_password FLUSHALL
```

---

## 🔒 Sécurité Production

**Avant de déployer en production :**

- [ ] Changez TOUS les mots de passe dans `.env`
- [ ] Configurez SSL/TLS
- [ ] N'exposez PAS PostgreSQL et Redis publiquement
- [ ] Activez les backups automatiques
- [ ] Configurez le firewall
- [ ] Testez la restauration des backups

---

## 🎉 CONCLUSION

Vous disposez maintenant d'une **configuration Docker complète et production-ready** pour DLA Registry !

### Ce que vous avez :

✅ **2 environnements** (dev + prod)
✅ **8 fichiers** configurés
✅ **5 services** dockerisés
✅ **Documentation complète**
✅ **Scripts automatisés**
✅ **Backup/Restore** ready
✅ **Health checks**
✅ **Security best practices**

### Prochaines étapes :

1. **Testez en développement**
   ```bash
   docker-compose -f docker/docker-compose.dev.yml up -d
   ```

2. **Explorez les interfaces** (optionnel)
   ```bash
   docker-compose -f docker/docker-compose.dev.yml --profile admin up -d
   ```

3. **Préparez la production**
   - Configurez `.env`
   - Testez localement
   - Déployez !

---

**Tous les fichiers sont dans le dossier `/docker` de votre projet !**

**Bon développement ! 🚀**