/**
 * Middleware de Sécurité Avancé
 */

const crypto = require('crypto');
const logger = require('../utils/logger');

// Anti-SQL Injection
function sqlInjectionProtection(req, res, next) {
    const sqlPatterns = [
        /(\bOR\b|\bAND\b).*?=.*?/i,
        /UNION.*?SELECT/i,
        /DROP.*?TABLE/i,
        /INSERT.*?INTO/i,
        /DELETE.*?FROM/i,
        /UPDATE.*?SET/i,
        /EXEC.*?\(/i,
        /';.*?--/,
        /1=1/,
        /admin'--/
    ];

    const checkValue = (value) => {
        if (typeof value === 'string') {
            for (const pattern of sqlPatterns) {
                if (pattern.test(value)) {
                    return true;
                }
            }
        }
        return false;
    };

    // Vérifier tous les paramètres
    const allParams = { ...req.query, ...req.body, ...req.params };
    
    for (const [key, value] of Object.entries(allParams)) {
        if (checkValue(value)) {
            logger.error(`[Security] SQL Injection attempt detected from ${req.ip}`);
            return res.status(403).json({
                success: false,
                error: 'Forbidden',
                message: 'SQL injection attempt detected'
            });
        }
    }

    next();
}

// Anti-XSS
function xssProtection(req, res, next) {
    const xssPatterns = [
        /<script[^>]*>.*?<\/script>/gi,
        /javascript:/gi,
        /on\w+\s*=/gi,
        /<iframe/gi,
        /document\.cookie/gi,
        /alert\(/gi
    ];

    const sanitize = (value) => {
        if (typeof value === 'string') {
            for (const pattern of xssPatterns) {
                if (pattern.test(value)) {
                    logger.error(`[Security] XSS attempt detected from ${req.ip}`);
                    return true;
                }
            }
        }
        return false;
    };

    const allParams = { ...req.query, ...req.body, ...req.params };
    
    for (const [key, value] of Object.entries(allParams)) {
        if (sanitize(value)) {
            return res.status(403).json({
                success: false,
                error: 'Forbidden',
                message: 'XSS attempt detected'
            });
        }
    }

    next();
}

// Anti-CSRF
function csrfProtection(req, res, next) {
    if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(req.method)) {
        const token = req.headers['x-csrf-token'] || req.body._csrf;
        
        if (!token) {
            return res.status(403).json({
                success: false,
                error: 'CSRF token missing'
            });
        }

        // Vérifier le token
        // En production, vérifier avec session
    }

    next();
}

// Détection Bot
function botDetection(req, res, next) {
    const userAgent = req.headers['user-agent'] || '';
    
    const botPatterns = [
        /bot/i,
        /crawler/i,
        /spider/i,
        /scraper/i,
        /curl/i,
        /wget/i,
        /python/i
    ];

    const isBot = botPatterns.some(pattern => pattern.test(userAgent));
    
    if (isBot && !req.path.includes('/robots.txt')) {
        logger.warn(`[Security] Bot detected: ${userAgent} from ${req.ip}`);
        
        // Rate limit plus strict pour bots
        req.isBot = true;
    }

    next();
}

// Détection Brute Force
const bruteForceMap = new Map();

function bruteForceProtection(req, res, next) {
    const key = req.ip + req.path;
    
    if (!bruteForceMap.has(key)) {
        bruteForceMap.set(key, { attempts: 0, lastAttempt: Date.now() });
    }

    const data = bruteForceMap.get(key);
    const timeDiff = Date.now() - data.lastAttempt;

    // Reset après 15 minutes
    if (timeDiff > 900000) {
        data.attempts = 0;
    }

    data.attempts++;
    data.lastAttempt = Date.now();

    if (data.attempts > 10) {
        logger.error(`[Security] Brute force detected from ${req.ip}`);
        return res.status(429).json({
            success: false,
            error: 'Too many attempts',
            retryAfter: 900 // 15 minutes
        });
    }

    next();
}

// Détection DDoS
const ddosMap = new Map();

function ddosProtection(req, res, next) {
    const ip = req.ip;
    const now = Date.now();
    
    if (!ddosMap.has(ip)) {
        ddosMap.set(ip, []);
    }

    const requests = ddosMap.get(ip);
    
    // Supprimer les requêtes de plus d'1 minute
    const recentRequests = requests.filter(time => now - time < 60000);
    recentRequests.push(now);
    ddosMap.set(ip, recentRequests);

    // Si > 1000 requêtes/minute = DDoS
    if (recentRequests.length > 1000) {
        logger.error(`[Security] DDoS attack detected from ${ip}: ${recentRequests.length} req/min`);
        
        // Bloquer temporairement
        return res.status(503).json({
            success: false,
            error: 'Service temporarily unavailable',
            message: 'Rate limit exceeded'
        });
    }

    next();
}

// IP Whitelist/Blacklist
const blacklist = new Set();
const whitelist = new Set();

function ipFiltering(req, res, next) {
    const ip = req.ip;

    // Vérifier blacklist
    if (blacklist.has(ip)) {
        logger.error(`[Security] Blocked IP attempted access: ${ip}`);
        return res.status(403).json({
            success: false,
            error: 'Forbidden',
            message: 'Access denied'
        });
    }

    // Whitelist (optionnel pour admin)
    if (req.path.startsWith('/admin') && !whitelist.has(ip)) {
        logger.warn(`[Security] Unauthorized admin access attempt from ${ip}`);
        return res.status(403).json({
            success: false,
            error: 'Forbidden',
            message: 'Admin access restricted'
        });
    }

    next();
}

// Signature de Requête
function requestSignature(req, res, next) {
    // Créer signature unique pour chaque requête
    const signature = crypto.createHash('sha256')
        .update(req.ip + req.method + req.path + Date.now())
        .digest('hex');

    req.signature = signature;
    res.setHeader('X-Request-Signature', signature);

    next();
}

// Headers de Sécurité Avancés
function securityHeaders(req, res, next) {
    // CSP
    res.setHeader('Content-Security-Policy', 
        "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'");
    
    // HSTS
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
    
    // X-Frame-Options
    res.setHeader('X-Frame-Options', 'DENY');
    
    // X-Content-Type-Options
    res.setHeader('X-Content-Type-Options', 'nosniff');
    
    // X-XSS-Protection
    res.setHeader('X-XSS-Protection', '1; mode=block');
    
    // Referrer-Policy
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    
    // Permissions-Policy
    res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');

    next();
}

// Chiffrement des données sensibles
function encryptSensitiveData(req, res, next) {
    const originalJson = res.json.bind(res);

    res.json = function(data) {
        // Chiffrer les champs sensibles
        if (data && typeof data === 'object') {
            if (data.apiKey) {
                data.apiKey = '***' + data.apiKey.slice(-4);
            }
            if (data.password) {
                delete data.password;
            }
        }

        return originalJson(data);
    };

    next();
}

module.exports = {
    sqlInjectionProtection,
    xssProtection,
    csrfProtection,
    botDetection,
    bruteForceProtection,
    ddosProtection,
    ipFiltering,
    requestSignature,
    securityHeaders,
    encryptSensitiveData,
    blacklist,
    whitelist
};