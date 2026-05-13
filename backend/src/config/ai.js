const logger = require('../utils/logger');

/**
 * Configuration des agents IA Anthropic Claude
 */

// Vérifier que la clé API est définie
if (!process.env.ANTHROPIC_API_KEY) {
    logger.warn('ANTHROPIC_API_KEY non définie - Les agents IA ne fonctionneront pas');
}

/**
 * Configuration globale des agents
 */
const aiConfig = {
    // Clé API Anthropic
    apiKey: process.env.ANTHROPIC_API_KEY,

    // Modèle par défaut
    defaultModel: 'claude-sonnet-4-20250514',

    // Modèles disponibles
    models: {
        haiku: 'claude-haiku-4-5-20251001',
        sonnet: 'claude-sonnet-4-20250514',
        opus: 'claude-opus-4-20250514'
    },

    // Configuration par défaut des requêtes
    defaults: {
        maxTokens: 4000,
        temperature: 1.0,
        timeout: 30000 // 30 secondes
    },

    // Configuration des agents individuels
    agents: {
        cto: {
            name: 'CTO Agent',
            description: 'Agent CTO pour gestion technique et architecture',
            model: 'claude-sonnet-4-20250514',
            maxTokens: 4000,
            temperature: 0.7, // Plus déterministe pour le code
            systemPrompt: 'Vous êtes le CTO IA de DJOLOGBAHA™...',
            capabilities: [
                'technical_analysis',
                'performance_optimization',
                'architecture_evaluation',
                'security_audit',
                'solution_generation'
            ],
            requiredLicense: ['PREMIUM', 'ENTERPRISE']
        },

        dla: {
            name: 'DLA Manager',
            description: 'Agent pour gestion légale et administrative',
            model: 'claude-sonnet-4-20250514',
            maxTokens: 4000,
            temperature: 0.5, // Très déterministe pour le légal
            systemPrompt: 'Vous êtes le DLA Manager IA de DJOLOGBAHA™...',
            capabilities: [
                'license_validation',
                'compliance_check',
                'terms_generation',
                'dispute_analysis',
                'data_privacy_check',
                'privacy_policy_generation'
            ],
            requiredLicense: ['PREMIUM', 'ENTERPRISE']
        },

        support: {
            name: 'Support Agent',
            description: 'Agent de support client 24/7',
            model: 'claude-sonnet-4-20250514',
            maxTokens: 3000,
            temperature: 0.8,
            systemPrompt: 'Vous êtes l\'Agent de Support IA de DJOLOGBAHA™...',
            capabilities: [
                'user_query',
                'troubleshooting',
                'guide_generation',
                'feedback_analysis',
                'faq_generation'
            ],
            requiredLicense: ['BASIC', 'PREMIUM', 'ENTERPRISE'],
            languages: ['fr', 'en', 'es', 'ar', 'pt', 'zh', 'sw']
        },

        compliance: {
            name: 'Compliance Agent',
            description: 'Agent de conformité et réglementation',
            model: 'claude-sonnet-4-20250514',
            maxTokens: 4000,
            temperature: 0.3, // Très déterministe pour la conformité
            systemPrompt: 'Vous êtes l\'Agent de Conformité IA de DJOLOGBAHA™...',
            capabilities: [
                'kyc_verification',
                'aml_analysis',
                'operation_compliance',
                'suspicious_activity_detection',
                'compliance_report',
                'country_risk_assessment'
            ],
            requiredLicense: ['ENTERPRISE']
        }
    },

    // Limites d'utilisation par licence
    usageLimits: {
        FREE: {
            enabled: false,
            dailyLimit: 0,
            monthlyLimit: 0
        },
        BASIC: {
            enabled: true,
            dailyLimit: 50,
            monthlyLimit: 1000,
            agents: ['support']
        },
        PREMIUM: {
            enabled: true,
            dailyLimit: 500,
            monthlyLimit: 10000,
            agents: ['support', 'cto', 'dla']
        },
        ENTERPRISE: {
            enabled: true,
            dailyLimit: Infinity,
            monthlyLimit: Infinity,
            agents: ['support', 'cto', 'dla', 'compliance']
        }
    },

    // Configuration du rate limiting
    rateLimiting: {
        enabled: true,
        window: 60000, // 1 minute
        maxRequests: {
            FREE: 0,
            BASIC: 30,
            PREMIUM: 100,
            ENTERPRISE: 500
        }
    },

    // Configuration du caching
    caching: {
        enabled: process.env.REDIS_HOST ? true : false,
        ttl: {
            short: 300,      // 5 minutes
            medium: 1800,    // 30 minutes
            long: 3600       // 1 heure
        },
        cacheableActions: [
            'faq_generation',
            'guide_generation',
            'terms_generation',
            'privacy_policy_generation'
        ]
    },

    // Configuration du retry
    retry: {
        enabled: true,
        maxRetries: 3,
        backoff: {
            initial: 1000,
            multiplier: 2,
            max: 10000
        }
    },

    // Configuration du timeout
    timeout: {
        default: 30000,     // 30 secondes
        long: 60000,        // 1 minute pour les opérations complexes
        short: 15000        // 15 secondes pour les requêtes rapides
    },

    // Configuration du logging
    logging: {
        enabled: true,
        logLevel: process.env.AI_LOG_LEVEL || 'info',
        logInputs: process.env.NODE_ENV === 'development',
        logOutputs: process.env.NODE_ENV === 'development',
        sensitiveFields: ['password', 'apiKey', 'token', 'secret']
    },

    // Configuration des webhooks (pour notifications)
    webhooks: {
        enabled: false,
        endpoints: {
            onSuccess: process.env.AI_WEBHOOK_SUCCESS,
            onError: process.env.AI_WEBHOOK_ERROR,
            onLimit: process.env.AI_WEBHOOK_LIMIT
        }
    },

    // Configuration de monitoring
    monitoring: {
        enabled: true,
        metrics: {
            trackUsage: true,
            trackPerformance: true,
            trackErrors: true,
            trackCosts: true
        }
    }
};

/**
 * Obtenir la configuration d'un agent spécifique
 */
function getAgentConfig(agentName) {
    const agent = aiConfig.agents[agentName.toLowerCase()];
    
    if (!agent) {
        throw new Error(`Agent inconnu: ${agentName}`);
    }

    return {
        ...aiConfig.defaults,
        ...agent,
        apiKey: aiConfig.apiKey
    };
}

/**
 * Vérifier si un agent est disponible pour une licence
 */
function isAgentAvailable(agentName, licenseType) {
    const agent = aiConfig.agents[agentName.toLowerCase()];
    
    if (!agent) {
        return false;
    }

    return agent.requiredLicense.includes(licenseType);
}

/**
 * Obtenir les limites d'utilisation pour une licence
 */
function getUsageLimits(licenseType) {
    return aiConfig.usageLimits[licenseType] || aiConfig.usageLimits.FREE;
}

/**
 * Obtenir le modèle à utiliser pour une tâche
 */
function getModelForTask(task, complexity = 'medium') {
    // Pour les tâches simples, utiliser Haiku (plus rapide et moins cher)
    if (complexity === 'low') {
        return aiConfig.models.haiku;
    }

    // Pour les tâches complexes, utiliser Opus
    if (complexity === 'high') {
        return aiConfig.models.opus;
    }

    // Par défaut, Sonnet (bon équilibre)
    return aiConfig.models.sonnet;
}

/**
 * Obtenir le timeout approprié pour une opération
 */
function getTimeout(operationType) {
    switch (operationType) {
        case 'quick':
        case 'chat':
            return aiConfig.timeout.short;
        
        case 'analysis':
        case 'generation':
            return aiConfig.timeout.long;
        
        default:
            return aiConfig.timeout.default;
    }
}

/**
 * Vérifier la configuration
 */
function validateConfig() {
    const errors = [];

    if (!aiConfig.apiKey) {
        errors.push('ANTHROPIC_API_KEY manquante');
    }

    if (errors.length > 0) {
        logger.error('Configuration IA invalide:', errors);
        return false;
    }

    logger.info('Configuration IA validée avec succès');
    return true;
}

/**
 * Obtenir le status de la configuration
 */
function getConfigStatus() {
    return {
        configured: !!aiConfig.apiKey,
        cachingEnabled: aiConfig.caching.enabled,
        rateLimitingEnabled: aiConfig.rateLimiting.enabled,
        monitoringEnabled: aiConfig.monitoring.enabled,
        agents: Object.keys(aiConfig.agents),
        models: aiConfig.models,
        timestamp: new Date().toISOString()
    };
}

// Valider au démarrage
validateConfig();

module.exports = {
    aiConfig,
    getAgentConfig,
    isAgentAvailable,
    getUsageLimits,
    getModelForTask,
    getTimeout,
    validateConfig,
    getConfigStatus
};