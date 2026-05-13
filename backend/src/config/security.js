/**
 * Configuration Sécurité Avancée
 */

module.exports = {
    // Encryption
    encryption: {
        algorithm: 'aes-256-gcm',
        keyLength: 32,
        ivLength: 16,
        saltLength: 64
    },

    // Rate Limiting
    rateLimits: {
        api: {
            windowMs: 60000, // 1 minute
            max: 100 // 100 requêtes par minute
        },
        auth: {
            windowMs: 900000, // 15 minutes
            max: 5 // 5 tentatives
        },
        ddos: {
            windowMs: 60000,
            max: 1000 // Seuil DDoS
        }
    },

    // IP Filtering
    ipFiltering: {
        whitelist: process.env.IP_WHITELIST?.split(',') || [],
        blacklist: process.env.IP_BLACKLIST?.split(',') || []
    },

    // Session
    session: {
        secret: process.env.SESSION_SECRET,
        maxAge: 3600000, // 1 heure
        secure: true,
        httpOnly: true,
        sameSite: 'strict'
    },

    // CORS
    cors: {
        origin: process.env.CORS_ORIGIN || 'https://registry.djologbaha.com',
        credentials: true,
        optionsSuccessStatus: 200
    },

    // Headers de Sécurité
    securityHeaders: {
        hsts: {
            maxAge: 31536000,
            includeSubDomains: true,
            preload: true
        },
        csp: {
            directives: {
                defaultSrc: ["'self'"],
                scriptSrc: ["'self'", "'unsafe-inline'"],
                styleSrc: ["'self'", "'unsafe-inline'"],
                imgSrc: ["'self'", "data:", "https:"],
                connectSrc: ["'self'"],
                fontSrc: ["'self'"],
                objectSrc: ["'none'"],
                mediaSrc: ["'self'"],
                frameSrc: ["'none'"]
            }
        }
    },

    // Monitoring
    monitoring: {
        logLevel: process.env.LOG_LEVEL || 'info',
        alertThreshold: {
            critical: 1,
            high: 5,
            medium: 10
        }
    },

    // Backup
    backup: {
        enabled: true,
        interval: 86400000, // 24 heures
        retention: 7 // 7 jours
    },

    // Threat Intelligence
    threatIntel: {
        enabled: true,
        sources: [
            'https://rules.emergingthreats.net/open/suricata/emerging-all.rules',
            'https://www.abuse.ch/feeds/'
        ],
        updateInterval: 3600000 // 1 heure
    },

    // Auto Update
    autoUpdate: {
        enabled: true,
        checkInterval: 21600000, // 6 heures
        autoApply: {
            security: true,
            minor: true,
            major: false
        }
    }
};