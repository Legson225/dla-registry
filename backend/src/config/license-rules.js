backend/src/config/license-rules.js
```javascript
/**
 * Règles et configuration pour les licences
 */

module.exports = {
    // Licences DJOLOGBAHA - GRATUITES
    djologbaha: {
        free: true,
        automatic: true,
        instantIssuance: true,
        requiresVerification: false,
        requiresPayment: false,
        
        types: {
            'Basic': {
                price: 0,
                features: ['personal_use', 'single_deployment'],
                limits: {
                    users: 1,
                    deployments: 1
                }
            },
            'Professional': {
                price: 0,
                features: ['commercial_use', 'multiple_deployments', 'modification'],
                limits: {
                    users: 50,
                    deployments: 10
                }
            },
            'Enterprise': {
                price: 0,
                features: ['commercial_use', 'unlimited_deployments', 'modification', 'redistribution', 'white_label'],
                limits: {
                    users: -1, // illimité
                    deployments: -1 // illimité
                }
            }
        },
        
        validityPeriod: null, // permanent
        renewalRequired: false
    },

    // Licences EXTERNES - VÉRIFICATION STRICTE
    external: {
        free: false,
        automatic: false,
        instantIssuance: false,
        requiresVerification: true,
        requiresPayment: true,
        
        verificationPhases: [
            {
                name: 'Initial Check',
                required: true,
                automated: true,
                description: 'Validation des champs requis et vérification blacklist'
            },
            {
                name: 'Identity Verification',
                required: true,
                automated: true,
                description: 'Vérification email, téléphone, documents d\'identité'
            },
            {
                name: 'Organization Verification',
                required: true,
                automated: true,
                description: 'Vérification statut légal, TVA, réputation'
            },
            {
                name: 'Fraud Analysis',
                required: true,
                automated: true,
                description: 'Analyse ML anti-fraude et détection de patterns suspects'
            },
            {
                name: 'Document Verification',
                required: true,
                automated: true,
                description: 'OCR et vérification d\'authenticité des documents'
            },
            {
                name: 'Background Check',
                required: true,
                automated: true,
                description: 'Vérification casier, historique de fraude'
            },
            {
                name: 'Payment Verification',
                required: true,
                automated: true,
                description: 'Vérification de la transaction et conformité AML'
            },
            {
                name: 'Manual Approval',
                required: true,
                automated: false,
                description: 'Revue manuelle finale par l\'équipe DLA'
            }
        ],
        
        requiredDocuments: [
            'government_id',
            'company_registration',
            'proof_of_address',
            'tax_certificate'
        ],
        
        pricing: {
            'Basic': 99,
            'Professional': 499,
            'Enterprise': 1999
        },
        
        validityPeriod: 365, // jours
        renewalRequired: true,
        
        sla: {
            reviewTime: '24-48 hours',
            supportResponse: '4 hours'
        }
    },

    // Seuils anti-fraude
    fraudThresholds: {
        reject: 0.75, // Score > 0.75 = rejet automatique
        review: 0.50, // Score > 0.50 = revue manuelle
        accept: 0.30  // Score < 0.30 = acceptable
    },

    // Limites de demandes
    rateLimits: {
        perIP: {
            perHour: 10,
            perDay: 50
        },
        perEmail: {
            perHour: 3,
            perDay: 10
        }
    },

    // Pays à risque élevé (vérification renforcée)
    highRiskCountries: [
        // Liste basée sur indices de fraude internationaux
        // À adapter selon les besoins
    ],

    // Domaines d'email jetables interdits
    disposableEmailDomains: [
        'tempmail.com',
        '10minutemail.com',
        'guerrillamail.com',
        'mailinator.com',
        'throwaway.email',
        'temp-mail.org'
    ],

    // Mots-clés suspects dans les noms d'organisation
    suspiciousOrgKeywords: [
        'test',
        'demo',
        'fake',
        'temp',
        'temporary',
        'example'
    ],

    // Configuration des notifications
    notifications: {
        djologbaha: {
            sendEmail: true,
            sendSMS: false,
            emailTemplate: 'djologbaha-license-issued',
            includesCertificate: true
        },
        externalPending: {
            sendEmail: true,
            sendSMS: false,
            emailTemplate: 'external-license-pending'
        },
        externalApproved: {
            sendEmail: true,
            sendSMS: true,
            emailTemplate: 'external-license-approved',
            includesCertificate: true
        },
        externalRejected: {
            sendEmail: true,
            sendSMS: false,
            emailTemplate: 'external-license-rejected',
            includesAppealInfo: true
        }
    }
};