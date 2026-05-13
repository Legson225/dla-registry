-- Script d'initialisation de la base de données DLA Registry
-- Exécuté automatiquement au premier démarrage du conteneur PostgreSQL

-- Créer la base de données principale (déjà créée par POSTGRES_DB)
-- CREATE DATABASE dla_registry_dev;

-- Créer une base de données de test
CREATE DATABASE dla_registry_test;

-- Créer un utilisateur supplémentaire (optionnel)
-- CREATE USER dla_user WITH PASSWORD 'dla_password';
-- GRANT ALL PRIVILEGES ON DATABASE dla_registry_dev TO dla_user;
-- GRANT ALL PRIVILEGES ON DATABASE dla_registry_test TO dla_user;

-- Se connecter à la base de données principale
\c dla_registry_dev;

-- Créer les extensions nécessaires
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Se connecter à la base de données de test
\c dla_registry_test;

-- Créer les extensions pour la base de test
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Message de confirmation
SELECT 'DLA Registry Database initialized successfully!' as status;