const License = require('../models/License');
const logger = require('../utils/logger');

/**
 * Middleware spécifique aux agents IA
 */

/**
 * Vérifier que l'utilisateur a accès aux agents IA
 */
async function requireAIAccess(req, res, next) {
    try {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: 'Authentification requise'
            });
        }

        // Vérifier la licence
        const license = await License.findActive(req.user.id);
        
        if (!license) {
            return res.status(403).json({
                success: false,
                message: 'Licence requise pour accéder aux agents IA'
            });
        }

        // Les licences FREE n'ont pas accès aux agents
        if (license.type === 'FREE') {
            return res.status(403).json({
                success: false,
                message: 'Mise à niveau de licence requise pour accéder aux agents IA',
                currentLicense: 'FREE',
                requiredLicense: 'BASIC'
            });
        }

        // Attacher la licence à la requête
        req.license = license;

        next();

    } catch (error) {
        logger.error('Erreur vérification accès IA:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur serveur'
        });
    }
}

/**
 * Vérifier l'accès à un agent spécifique
 */
function requireAgentAccess(agentName) {
    return async (req, res, next) => {
        try {
            if (!req.license) {
                return res.status(403).json({
                    success: false,
                    message: 'Licence requise'
                });
            }

            const agentPermissions = {
                'support': ['BASIC', 'PREMIUM', 'ENTERPRISE'],
                'cto': ['PREMIUM', 'ENTERPRISE'],
                'dla': ['PREMIUM', 'ENTERPRISE'],
                'compliance': ['ENTERPRISE']
            };

            const allowedLicenses = agentPermissions[agentName];

            if (!allowedLicenses || !allowedLicenses.includes(req.license.type)) {
                return res.status(403).json({
                    success: false,
                    message: `Accès à l'agent ${agentName} non autorisé`,
                    currentLicense: req.license.type,
                    requiredLicense: allowedLicenses ? allowedLicenses[0] : 'ENTERPRISE'
                });
            }

            next();

        } catch (error) {
            logger.error(`Erreur vérification accès agent ${agentName}:`, error);
            res.status(500).json({
                success: false,
                message: 'Erreur serveur'
            });
        }
    };
}

/**
 * Limiter les requêtes IA selon la licence
 */
const aiUsageLimits = new Map();

function checkAIUsageLimit(req, res, next) {
    try {
        if (!req.user || !req.license) {
            return next();
        }

        const limits = {
            'BASIC': { daily: 50, monthly: 1000 },
            'PREMIUM': { daily: 500, monthly: 10000 },
            'ENTERPRISE': { daily: Infinity, monthly: Infinity }
        };

        const userLimit = limits[req.license.type] || { daily: 10, monthly: 100 };
        const userId = req.user.id;
        const today = new Date().toISOString().split('T')[0];
        const month = new Date().toISOString().substring(0, 7);

        // Initialiser le compteur si nécessaire
        if (!aiUsageLimits.has(userId)) {
            aiUsageLimits.set(userId, {
                daily: { date: today, count: 0 },
                monthly: { month: month, count: 0 }
            });
        }

        const usage = aiUsageLimits.get(userId);

        // Réinitialiser si nouveau jour
        if (usage.daily.date !== today) {
            usage.daily = { date: today, count: 0 };
        }

        // Réinitialiser si nouveau mois
        if (usage.monthly.month !== month) {
            usage.monthly = { month: month, count: 0 };
        }

        // Vérifier les limites
        if (usage.daily.count >= userLimit.daily) {
            return res.status(429).json({
                success: false,
                message: 'Limite quotidienne d\'utilisation des agents IA atteinte',
                limit: userLimit.daily,
                resetAt: new Date(new Date().setHours(24, 0, 0, 0)).toISOString()
            });
        }

        if (usage.monthly.count >= userLimit.monthly) {
            return res.status(429).json({
                success: false,
                message: 'Limite mensuelle d\'utilisation des agents IA atteinte',
                limit: userLimit.monthly,
                resetAt: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1).toISOString()
            });
        }

        // Incrémenter les compteurs
        usage.daily.count++;
        usage.monthly.count++;

        // Ajouter les limites aux headers
        res.setHeader('X-AI-Daily-Limit', userLimit.daily);
        res.setHeader('X-AI-Daily-Remaining', userLimit.daily - usage.daily.count);
        res.setHeader('X-AI-Monthly-Limit', userLimit.monthly);
        res.setHeader('X-AI-Monthly-Remaining', userLimit.monthly - usage.monthly.count);

        next();

    } catch (error) {
        logger.error('Erreur vérification limite IA:', error);
        next(); // En cas d'erreur, laisser passer
    }
}

/**
 * Logger les interactions avec les agents
 */
function logAIInteraction(req, res, next) {
    const originalJson = res.json;

    res.json = function (data) {
        // Logger l'interaction
        if (req.user && req.body) {
            logger.info('Interaction Agent IA', {
                userId: req.user.id,
                agent: req.body.agent || req.params.agent,
                type: req.body.type || req.body.action,
                timestamp: new Date().toISOString(),
                success: data.success !== false
            });
        }

        return originalJson.call(this, data);
    };

    next();
}

/**
 * Vérifier que le contexte est fourni pour les agents
 */
function requireContext(req, res, next) {
    if (!req.body.data) {
        return res.status(400).json({
            success: false,
            message: 'Données de contexte requises'
        });
    }

    next();
}

/**
 * Enrichir le contexte de la requête
 */
async function enrichContext(req, res, next) {
    try {
        if (!req.body.data) {
            req.body.data = {};
        }

        // Ajouter les informations utilisateur au contexte
        if (req.user) {
            req.body.data.userId = req.user.id;
            req.body.data.userEmail = req.user.email;
            req.body.data.userRole = req.user.role;
        }

        // Ajouter les informations de licence
        if (req.license) {
            req.body.data.licenseType = req.license.type;
            req.body.data.licenseFeatures = req.license.features;
        }

        // Ajouter timestamp
        req.body.data.timestamp = new Date().toISOString();

        next();

    } catch (error) {
        logger.error('Erreur enrichissement contexte:', error);
        next(); // Continuer même en cas d'erreur
    }
}

/**
 * Obtenir les statistiques d'utilisation IA
 */
function getAIUsageStats() {
    const stats = {
        totalUsers: aiUsageLimits.size,
        users: []
    };

    for (const [userId, usage] of aiUsageLimits.entries()) {
        stats.users.push({
            userId,
            daily: usage.daily,
            monthly: usage.monthly
        });
    }

    return stats;
}

/**
 * Réinitialiser l'utilisation IA d'un utilisateur
 */
function resetAIUsage(userId) {
    if (aiUsageLimits.has(userId)) {
        aiUsageLimits.delete(userId);
        return true;
    }
    return false;
}

/**
 * Middleware de timeout pour les requêtes IA
 */
function aiTimeout(timeoutMs = 30000) {
    return (req, res, next) => {
        const timeout = setTimeout(() => {
            if (!res.headersSent) {
                res.status(408).json({
                    success: false,
                    message: 'Délai d\'attente dépassé pour la requête IA'
                });
            }
        }, timeoutMs);

        res.on('finish', () => {
            clearTimeout(timeout);
        });

        next();
    };
}

module.exports = {
    requireAIAccess,
    requireAgentAccess,
    checkAIUsageLimit,
    logAIInteraction,
    requireContext,
    enrichContext,
    getAIUsageStats,
    resetAIUsage,
    aiTimeout
};