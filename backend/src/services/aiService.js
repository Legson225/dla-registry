const Anthropic = require('@anthropic-ai/sdk');
const AgentOrchestrator = require('../ai-agents/AgentOrchestrator');
const { AgentLog } = require('../models/AgentLog');
const logger = require('../utils/logger');
const licenseService = require('./licenseService');

/**
 * Service IA pour gérer les interactions avec Claude et les agents
 */
class AIService {
    constructor() {
        this.client = new Anthropic({
            apiKey: process.env.ANTHROPIC_API_KEY
        });
        this.defaultModel = 'claude-sonnet-4-20250514';
    }

    /**
     * Envoyer un message simple à Claude
     */
    async sendMessage(messages, options = {}) {
        try {
            const {
                model = this.defaultModel,
                maxTokens = 4000,
                system = null,
                temperature = 1.0
            } = options;

            const params = {
                model,
                max_tokens: maxTokens,
                messages
            };

            if (system) {
                params.system = system;
            }

            if (temperature !== 1.0) {
                params.temperature = temperature;
            }

            const response = await this.client.messages.create(params);

            return {
                success: true,
                content: response.content[0].text,
                usage: response.usage,
                model: response.model
            };

        } catch (error) {
            logger.error('Erreur envoi message Claude:', error);
            throw error;
        }
    }

    /**
     * Chat avec conversation
     */
    async chat(userId, message, conversationHistory = []) {
        try {
            // Vérifier les limites de licence
            const hasAccess = await licenseService.hasFeature(userId, 'aiAgents');
            if (!hasAccess) {
                throw new Error('Accès aux agents IA non autorisé avec votre licence');
            }

            // Ajouter le message à l'historique
            const messages = [
                ...conversationHistory,
                { role: 'user', content: message }
            ];

            // Envoyer à Claude
            const response = await this.sendMessage(messages, {
                system: 'Vous êtes un assistant IA utile et professionnel pour DJOLOGBAHA™, une plateforme de mining et récupération de cryptomonnaies.'
            });

            // Logger
            await AgentLog.create({
                agentName: 'Direct Claude',
                type: 'chat',
                userId,
                input: message,
                output: response.content,
                metadata: JSON.stringify({ usage: response.usage }),
                timestamp: new Date()
            });

            return {
                success: true,
                message: response.content,
                usage: response.usage
            };

        } catch (error) {
            logger.error('Erreur chat Claude:', error);
            throw error;
        }
    }

    /**
     * Utiliser un agent spécialisé
     */
    async useAgent(userId, agentName, action, data) {
        try {
            // Vérifier l'accès
            const limits = await licenseService.getLicenseLimits(userId);
            const allowedAgents = limits.aiAgents?.agents || [];

            if (!allowedAgents.includes(agentName)) {
                throw new Error(`Accès à l'agent ${agentName} non autorisé avec votre licence`);
            }

            // Router vers l'agent
            const result = await AgentOrchestrator.routeRequest({
                agent: agentName,
                type: action,
                data,
                userId
            });

            return result;

        } catch (error) {
            logger.error(`Erreur utilisation agent ${agentName}:`, error);
            throw error;
        }
    }

    /**
     * Analyser du code
     */
    async analyzeCode(code, language = 'javascript') {
        try {
            const prompt = `Analysez ce code ${language} et fournissez:
1. Résumé de ce que fait le code
2. Problèmes potentiels ou bugs
3. Suggestions d'amélioration
4. Évaluation de la qualité (1-10)

Code:
\`\`\`${language}
${code}
\`\`\``;

            const response = await this.sendMessage([
                { role: 'user', content: prompt }
            ], {
                system: 'Vous êtes un expert en analyse de code et en bonnes pratiques de programmation.'
            });

            return {
                success: true,
                analysis: response.content
            };

        } catch (error) {
            logger.error('Erreur analyse code:', error);
            throw error;
        }
    }

    /**
     * Générer du code
     */
    async generateCode(description, language = 'javascript') {
        try {
            const prompt = `Générez du code ${language} propre et bien commenté pour: ${description}`;

            const response = await this.sendMessage([
                { role: 'user', content: prompt }
            ], {
                system: 'Vous êtes un développeur expert qui écrit du code de haute qualité, bien structuré et documenté.'
            });

            return {
                success: true,
                code: response.content
            };

        } catch (error) {
            logger.error('Erreur génération code:', error);
            throw error;
        }
    }

    /**
     * Traduire du texte
     */
    async translate(text, targetLanguage) {
        try {
            const languageMap = {
                'fr': 'français',
                'en': 'anglais',
                'es': 'espagnol',
                'ar': 'arabe',
                'pt': 'portugais',
                'zh': 'chinois',
                'sw': 'swahili'
            };

            const target = languageMap[targetLanguage] || targetLanguage;

            const response = await this.sendMessage([
                { role: 'user', content: `Traduisez ce texte en ${target}: "${text}"` }
            ], {
                system: 'Vous êtes un traducteur professionnel. Fournissez uniquement la traduction, sans explication.'
            });

            return {
                success: true,
                translation: response.content.replace(/^["']|["']$/g, '') // Retirer les guillemets
            };

        } catch (error) {
            logger.error('Erreur traduction:', error);
            throw error;
        }
    }

    /**
     * Résumer un texte
     */
    async summarize(text, maxLength = 200) {
        try {
            const response = await this.sendMessage([
                { 
                    role: 'user', 
                    content: `Résumez ce texte en maximum ${maxLength} mots:\n\n${text}` 
                }
            ], {
                system: 'Vous êtes un expert en résumé de texte. Soyez concis et précis.'
            });

            return {
                success: true,
                summary: response.content
            };

        } catch (error) {
            logger.error('Erreur résumé:', error);
            throw error;
        }
    }

    /**
     * Analyser le sentiment
     */
    async analyzeSentiment(text) {
        try {
            const response = await this.sendMessage([
                { 
                    role: 'user', 
                    content: `Analysez le sentiment de ce texte et répondez UNIQUEMENT avec: POSITIF, NÉGATIF ou NEUTRE\n\nTexte: "${text}"` 
                }
            ], {
                system: 'Vous êtes un expert en analyse de sentiment.',
                temperature: 0.3
            });

            const sentiment = response.content.trim().toUpperCase();
            const validSentiments = ['POSITIF', 'NÉGATIF', 'NEUTRE'];
            
            return {
                success: true,
                sentiment: validSentiments.includes(sentiment) ? sentiment : 'NEUTRE'
            };

        } catch (error) {
            logger.error('Erreur analyse sentiment:', error);
            throw error;
        }
    }

    /**
     * Extraire des informations structurées
     */
    async extractInformation(text, fields) {
        try {
            const fieldsStr = fields.join(', ');
            const prompt = `Extrayez les informations suivantes de ce texte: ${fieldsStr}

Texte: "${text}"

Répondez au format JSON uniquement.`;

            const response = await this.sendMessage([
                { role: 'user', content: prompt }
            ], {
                system: 'Vous êtes un expert en extraction d\'information. Répondez uniquement en JSON valide.',
                temperature: 0.3
            });

            // Parser la réponse JSON
            const jsonMatch = response.content.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                const extracted = JSON.parse(jsonMatch[0]);
                return {
                    success: true,
                    data: extracted
                };
            }

            throw new Error('Impossible d\'extraire les informations');

        } catch (error) {
            logger.error('Erreur extraction information:', error);
            throw error;
        }
    }

    /**
     * Générer du contenu marketing
     */
    async generateMarketing(productName, description, tone = 'professionnel') {
        try {
            const prompt = `Générez du contenu marketing ${tone} pour:

Produit: ${productName}
Description: ${description}

Incluez:
1. Un titre accrocheur
2. Un slogan
3. Une description courte (50 mots)
4. 3 points clés`;

            const response = await this.sendMessage([
                { role: 'user', content: prompt }
            ], {
                system: 'Vous êtes un expert en marketing et copywriting.'
            });

            return {
                success: true,
                content: response.content
            };

        } catch (error) {
            logger.error('Erreur génération marketing:', error);
            throw error;
        }
    }

    /**
     * Obtenir les statistiques d'utilisation IA
     */
    async getUsageStats(userId = null, period = '30d') {
        try {
            const startDate = new Date();
            
            switch (period) {
                case '24h':
                    startDate.setHours(startDate.getHours() - 24);
                    break;
                case '7d':
                    startDate.setDate(startDate.getDate() - 7);
                    break;
                case '30d':
                default:
                    startDate.setDate(startDate.getDate() - 30);
            }

            const stats = await AgentLog.getStatistics(startDate);

            if (userId) {
                // Filtrer pour cet utilisateur
                const userLogs = await AgentLog.findAll({ userId }, 1000, 0);
                return {
                    ...stats,
                    userStats: {
                        total: userLogs.length,
                        period
                    }
                };
            }

            return stats;

        } catch (error) {
            logger.error('Erreur statistiques IA:', error);
            throw error;
        }
    }

    /**
     * Vérifier la santé du service IA
     */
    async healthCheck() {
        try {
            // Test simple avec Claude
            const response = await this.sendMessage([
                { role: 'user', content: 'ping' }
            ], {
                maxTokens: 10
            });

            return {
                status: 'healthy',
                model: response.model,
                timestamp: new Date().toISOString()
            };

        } catch (error) {
            logger.error('Health check IA échoué:', error);
            return {
                status: 'unhealthy',
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }
}

module.exports = new AIService();