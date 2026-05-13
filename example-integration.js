/**
 * DJOLOGBAHA™ License & Agent Registry v2.2.9
 * Exemple d'intégration Node.js avec better-sqlite3
 * 
 * Installation: npm install better-sqlite3
 */

const Database = require('better-sqlite3');
const crypto = require('crypto');

// =====================================================
// Configuration de la base de données
// =====================================================

class RegistryDatabase {
    constructor(dbPath = 'djologbaha-registry.db') {
        this.db = new Database(dbPath, {
            verbose: console.log, // Logger les requêtes
            fileMustExist: false
        });

        // Configuration optimale
        this.db.pragma('journal_mode = WAL');
        this.db.pragma('synchronous = NORMAL');
        this.db.pragma('foreign_keys = ON');
        this.db.pragma('temp_store = MEMORY');
        this.db.pragma('cache_size = -64000'); // 64MB

        console.log('✓ Base de données connectée');
    }

    // Fermer la connexion
    close() {
        this.db.close();
        console.log('✓ Base de données fermée');
    }

    // =====================================================
    // Gestion des Licences
    // =====================================================

    /**
     * Créer une nouvelle licence
     */
    createLicense(data) {
        const stmt = this.db.prepare(`
            INSERT INTO licenses (
                license_key,
                license_type,
                user_email,
                user_name,
                organization,
                max_agents,
                max_mining_power,
                features,
                status,
                expires_at,
                metadata
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        try {
            const result = stmt.run(
                data.license_key,
                data.license_type,
                data.user_email,
                data.user_name || null,
                data.organization || null,
                data.max_agents || 1,
                data.max_mining_power || 100,
                JSON.stringify(data.features || []),
                data.status || 'PENDING',
                data.expires_at || null,
                JSON.stringify(data.metadata || {})
            );

            return {
                success: true,
                license_id: result.lastInsertRowid
            };
        } catch (error) {
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Valider une licence
     */
    validateLicense(licenseKey, hardwareId = null) {
        // Récupérer la licence
        const license = this.db.prepare(`
            SELECT * FROM licenses 
            WHERE license_key = ? 
            AND status = 'ACTIVE'
        `).get(licenseKey);

        if (!license) {
            this.logValidation(null, licenseKey, 'CHECK', 'FAILED', hardwareId, 'INVALID');
            return {
                valid: false,
                reason: 'License not found or inactive'
            };
        }

        // Vérifier l'expiration
        if (license.expires_at) {
            const expiresAt = new Date(license.expires_at);
            if (expiresAt < new Date()) {
                this.logValidation(license.id, licenseKey, 'CHECK', 'FAILED', hardwareId, 'EXPIRED');
                return {
                    valid: false,
                    reason: 'License expired'
                };
            }
        }

        // Logger la validation réussie
        this.logValidation(license.id, licenseKey, 'CHECK', 'SUCCESS', hardwareId, 'VALID');

        return {
            valid: true,
            license: {
                type: license.license_type,
                max_agents: license.max_agents,
                max_mining_power: license.max_mining_power,
                features: JSON.parse(license.features || '[]')
            }
        };
    }

    /**
     * Logger une validation
     */
    logValidation(licenseId, licenseKey, type, status, hardwareId, resultCode) {
        const stmt = this.db.prepare(`
            INSERT INTO validations (
                license_id,
                license_key,
                validation_type,
                validation_status,
                hardware_id,
                result_code
            ) VALUES (?, ?, ?, ?, ?, ?)
        `);

        stmt.run(licenseId, licenseKey, type, status, hardwareId, resultCode);
    }

    /**
     * Obtenir les licences actives
     */
    getActiveLicenses(type = null) {
        let query = 'SELECT * FROM active_licenses';
        let params = [];

        if (type) {
            query += ' WHERE license_type = ?';
            params.push(type);
        }

        return this.db.prepare(query).all(...params);
    }

    // =====================================================
    // Gestion des Clés API
    // =====================================================

    /**
     * Générer une nouvelle clé API
     */
    generateApiKey(data) {
        const apiKey = `DJOLO_API_${crypto.randomBytes(16).toString('hex').toUpperCase()}`;
        const apiSecret = crypto.randomBytes(32).toString('hex');
        const hashedSecret = crypto.createHash('sha256').update(apiSecret).digest('hex');

        const stmt = this.db.prepare(`
            INSERT INTO api_keys (
                api_key,
                api_secret,
                owner_type,
                owner_name,
                owner_email,
                permissions,
                rate_limit,
                daily_limit,
                monthly_limit,
                status,
                description
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        try {
            stmt.run(
                apiKey,
                hashedSecret,
                data.owner_type,
                data.owner_name,
                data.owner_email || null,
                JSON.stringify(data.permissions || []),
                data.rate_limit || 100,
                data.daily_limit || 1000,
                data.monthly_limit || 30000,
                'ACTIVE',
                data.description || null
            );

            return {
                success: true,
                api_key: apiKey,
                api_secret: apiSecret, // À donner à l'utilisateur UNE FOIS
                message: 'IMPORTANT: Stockez le secret en lieu sûr, il ne sera plus affiché'
            };
        } catch (error) {
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Vérifier une clé API
     */
    verifyApiKey(apiKey, providedSecret) {
        const key = this.db.prepare(`
            SELECT * FROM api_keys 
            WHERE api_key = ? 
            AND status = 'ACTIVE'
        `).get(apiKey);

        if (!key) {
            return { valid: false, reason: 'API key not found or inactive' };
        }

        // Vérifier le secret
        const providedHash = crypto.createHash('sha256').update(providedSecret).digest('hex');
        const isValid = crypto.timingSafeEqual(
            Buffer.from(providedHash),
            Buffer.from(key.api_secret)
        );

        if (!isValid) {
            return { valid: false, reason: 'Invalid secret' };
        }

        // Vérifier l'expiration
        if (key.expires_at) {
            const expiresAt = new Date(key.expires_at);
            if (expiresAt < new Date()) {
                return { valid: false, reason: 'API key expired' };
            }
        }

        return {
            valid: true,
            permissions: JSON.parse(key.permissions || '[]'),
            rate_limit: key.rate_limit,
            owner: key.owner_name
        };
    }

    /**
     * Logger l'utilisation d'une clé API
     */
    logApiUsage(apiKey, endpoint, method, statusCode, responseTime, success = true) {
        const key = this.db.prepare('SELECT id FROM api_keys WHERE api_key = ?').get(apiKey);
        
        if (!key) return;

        const stmt = this.db.prepare(`
            INSERT INTO api_key_usage (
                api_key_id,
                api_key,
                endpoint,
                method,
                status_code,
                response_time_ms,
                success
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
        `);

        stmt.run(key.id, apiKey, endpoint, method, statusCode, responseTime, success ? 1 : 0);

        // Mettre à jour les statistiques de la clé
        this.db.prepare(`
            UPDATE api_keys 
            SET total_requests = total_requests + 1,
                successful_requests = successful_requests + ?,
                failed_requests = failed_requests + ?,
                last_used_at = CURRENT_TIMESTAMP
            WHERE id = ?
        `).run(success ? 1 : 0, success ? 0 : 1, key.id);
    }

    // =====================================================
    // Gestion des Logs d'Agents
    // =====================================================

    /**
     * Logger une activité d'agent
     */
    logAgentActivity(data) {
        const stmt = this.db.prepare(`
            INSERT INTO agent_logs (
                agent_id,
                agent_name,
                agent_type,
                license_key,
                log_level,
                log_category,
                log_message,
                log_details,
                status,
                hashrate,
                cpu_usage,
                memory_usage
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        try {
            stmt.run(
                data.agent_id,
                data.agent_name || null,
                data.agent_type || 'MINING',
                data.license_key || null,
                data.log_level || 'INFO',
                data.log_category || null,
                data.log_message,
                JSON.stringify(data.log_details || {}),
                data.status || 'RUNNING',
                data.hashrate || null,
                data.cpu_usage || null,
                data.memory_usage || null
            );

            return { success: true };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    /**
     * Obtenir la santé des agents
     */
    getAgentHealth() {
        return this.db.prepare('SELECT * FROM agent_health').all();
    }

    /**
     * Obtenir les erreurs critiques
     */
    getCriticalErrors(limit = 50) {
        return this.db.prepare(`
            SELECT * FROM critical_errors 
            ORDER BY logged_at DESC 
            LIMIT ?
        `).all(limit);
    }

    // =====================================================
    // Statistiques et Reporting
    // =====================================================

    /**
     * Obtenir les statistiques globales
     */
    getGlobalStats() {
        const stats = {
            licenses: this.db.prepare(`
                SELECT 
                    license_type,
                    COUNT(*) as count,
                    SUM(CASE WHEN status = 'ACTIVE' THEN 1 ELSE 0 END) as active
                FROM licenses
                GROUP BY license_type
            `).all(),

            validations_today: this.db.prepare(`
                SELECT 
                    validation_status,
                    COUNT(*) as count
                FROM validations
                WHERE date(validated_at) = date('now')
                GROUP BY validation_status
            `).all(),

            api_calls_today: this.db.prepare(`
                SELECT 
                    COUNT(*) as total,
                    SUM(CASE WHEN success = 1 THEN 1 ELSE 0 END) as successful
                FROM api_key_usage
                WHERE date(used_at) = date('now')
            `).get(),

            active_agents: this.db.prepare(`
                SELECT COUNT(DISTINCT agent_id) as count
                FROM agent_logs
                WHERE datetime(logged_at) > datetime('now', '-1 hour')
            `).get()
        };

        return stats;
    }

    /**
     * Détecter les activités suspectes
     */
    getSuspiciousActivities() {
        return this.db.prepare('SELECT * FROM suspicious_activities').all();
    }

    // =====================================================
    // Maintenance
    // =====================================================

    /**
     * Nettoyer les anciens logs
     */
    cleanupOldLogs(days = 90) {
        const result = {
            agent_logs: this.db.prepare(`
                DELETE FROM agent_logs 
                WHERE datetime(logged_at) < datetime('now', '-' || ? || ' days')
            `).run(days).changes,

            validations: this.db.prepare(`
                DELETE FROM validations 
                WHERE datetime(validated_at) < datetime('now', '-' || ? || ' days')
            `).run(days * 2).changes, // Conserver plus longtemps

            api_usage: this.db.prepare(`
                DELETE FROM api_key_usage 
                WHERE datetime(used_at) < datetime('now', '-' || ? || ' days')
            `).run(days / 3).changes // Nettoyer plus souvent
        };

        // Vacuum pour récupérer l'espace
        this.db.prepare('VACUUM').run();

        return result;
    }

    /**
     * Optimiser la base de données
     */
    optimize() {
        this.db.prepare('ANALYZE').run();
        this.db.prepare('REINDEX').run();
        console.log('✓ Base de données optimisée');
    }

    /**
     * Vérifier l'intégrité
     */
    checkIntegrity() {
        const result = this.db.prepare('PRAGMA integrity_check').get();
        return result.integrity_check === 'ok';
    }
}

// =====================================================
// Exemples d'utilisation
// =====================================================

// Initialisation
const registry = new RegistryDatabase();

// Exemple 1: Créer une licence
const newLicense = registry.createLicense({
    license_key: 'DJOLO-TEST-2025-EXAMPLE',
    license_type: 'PREMIUM',
    user_email: 'user@example.com',
    user_name: 'John Doe',
    max_agents: 5,
    max_mining_power: 500,
    features: ['advanced_mining', 'pool_mining', 'ai_optimization'],
    status: 'ACTIVE',
    expires_at: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
    metadata: {
        plan: 'premium_yearly',
        source: 'api_integration'
    }
});

console.log('Nouvelle licence:', newLicense);

// Exemple 2: Valider une licence
const validation = registry.validateLicense('DJOLO-TEST-2025-EXAMPLE', 'HW-12345');
console.log('Validation:', validation);

// Exemple 3: Générer une clé API
const newApiKey = registry.generateApiKey({
    owner_type: 'DEVELOPER',
    owner_name: 'Test Developer',
    owner_email: 'dev@example.com',
    permissions: ['licenses:read', 'validations:create'],
    rate_limit: 200,
    description: 'Clé de test pour développement'
});

console.log('Nouvelle clé API:', newApiKey);

// Exemple 4: Logger l'activité d'un agent
registry.logAgentActivity({
    agent_id: 'agent-001',
    agent_name: 'Mining Agent #1',
    agent_type: 'MINING',
    license_key: 'DJOLO-TEST-2025-EXAMPLE',
    log_level: 'INFO',
    log_category: 'mining',
    log_message: 'Mining operation completed successfully',
    status: 'COMPLETED',
    hashrate: 125.5,
    cpu_usage: 65.2,
    memory_usage: 1024
});

// Exemple 5: Obtenir les statistiques
const stats = registry.getGlobalStats();
console.log('Statistiques globales:', JSON.stringify(stats, null, 2));

// Exemple 6: Nettoyer les anciens logs (simulation)
// const cleaned = registry.cleanupOldLogs(90);
// console.log('Logs nettoyés:', cleaned);

// Fermer la connexion
registry.close();

// Export pour utilisation dans d'autres modules
module.exports = RegistryDatabase;