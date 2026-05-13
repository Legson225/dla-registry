const db = require('../database');
const logger = require('../utils/logger');

/**
 * Modèle AgentLog
 */
class AgentLog {
    /**
     * Créer un log d'agent
     */
    static async create(logData) {
        try {
            const stmt = db.prepare(`
                INSERT INTO agent_logs (
                    agentName, type, userId, input, output, metadata, timestamp
                ) VALUES (?, ?, ?, ?, ?, ?, ?)
            `);

            const result = stmt.run(
                logData.agentName,
                logData.type,
                logData.userId || null,
                logData.input,
                logData.output,
                logData.metadata || null,
                logData.timestamp.toISOString()
            );

            return this.findById(result.lastInsertRowid);

        } catch (error) {
            logger.error('Erreur création log agent:', error);
            throw error;
        }
    }

    /**
     * Trouver un log par ID
     */
    static async findById(id) {
        try {
            const stmt = db.prepare('SELECT * FROM agent_logs WHERE id = ?');
            return stmt.get(id);

        } catch (error) {
            logger.error('Erreur recherche log par ID:', error);
            throw error;
        }
    }

    /**
     * Trouver les logs avec filtres
     */
    static async findAll(filters = {}, limit = 50, offset = 0) {
        try {
            let query = 'SELECT * FROM agent_logs WHERE 1=1';
            const params = [];

            if (filters.agentName) {
                query += ' AND agentName = ?';
                params.push(filters.agentName);
            }

            if (filters.type) {
                query += ' AND type = ?';
                params.push(filters.type);
            }

            if (filters.userId) {
                query += ' AND userId = ?';
                params.push(filters.userId);
            }

            if (filters.startDate) {
                query += ' AND timestamp >= ?';
                params.push(filters.startDate.toISOString());
            }

            if (filters.endDate) {
                query += ' AND timestamp <= ?';
                params.push(filters.endDate.toISOString());
            }

            query += ' ORDER BY timestamp DESC LIMIT ? OFFSET ?';
            params.push(limit, offset);

            const stmt = db.prepare(query);
            return stmt.all(...params);

        } catch (error) {
            logger.error('Erreur recherche logs agent:', error);
            throw error;
        }
    }

    /**
     * Compter les logs
     */
    static async count(filters = {}) {
        try {
            let query = 'SELECT COUNT(*) as count FROM agent_logs WHERE 1=1';
            const params = [];

            if (filters.agentName) {
                query += ' AND agentName = ?';
                params.push(filters.agentName);
            }

            if (filters.type) {
                query += ' AND type = ?';
                params.push(filters.type);
            }

            if (filters.userId) {
                query += ' AND userId = ?';
                params.push(filters.userId);
            }

            if (filters.startDate) {
                query += ' AND timestamp >= ?';
                params.push(filters.startDate.toISOString());
            }

            if (filters.endDate) {
                query += ' AND timestamp <= ?';
                params.push(filters.endDate.toISOString());
            }

            const stmt = db.prepare(query);
            const result = stmt.get(...params);

            return result.count;

        } catch (error) {
            logger.error('Erreur comptage logs agent:', error);
            throw error;
        }
    }

    /**
     * Obtenir les statistiques
     */
    static async getStatistics(startDate) {
        try {
            const start = startDate ? startDate.toISOString() : new Date(0).toISOString();

            const totalStmt = db.prepare(`
                SELECT COUNT(*) as count 
                FROM agent_logs 
                WHERE timestamp >= ?
            `);
            const total = totalStmt.get(start).count;

            const byAgentStmt = db.prepare(`
                SELECT agentName, COUNT(*) as count 
                FROM agent_logs 
                WHERE timestamp >= ?
                GROUP BY agentName
            `);
            const byAgent = byAgentStmt.all(start);

            const byTypeStmt = db.prepare(`
                SELECT type, COUNT(*) as count 
                FROM agent_logs 
                WHERE timestamp >= ?
                GROUP BY type
            `);
            const byType = byTypeStmt.all(start);

            const byUserStmt = db.prepare(`
                SELECT userId, COUNT(*) as count 
                FROM agent_logs 
                WHERE userId IS NOT NULL 
                AND timestamp >= ?
                GROUP BY userId
                ORDER BY count DESC
                LIMIT 10
            `);
            const topUsers = byUserStmt.all(start);

            return {
                total,
                byAgent: byAgent.reduce((acc, item) => {
                    acc[item.agentName] = item.count;
                    return acc;
                }, {}),
                byType: byType.reduce((acc, item) => {
                    acc[item.type] = item.count;
                    return acc;
                }, {}),
                topUsers
            };

        } catch (error) {
            logger.error('Erreur statistiques logs agent:', error);
            throw error;
        }
    }

    /**
     * Supprimer les logs plus anciens qu'une date
     */
    static async deleteOlderThan(date) {
        try {
            const stmt = db.prepare(`
                DELETE FROM agent_logs 
                WHERE timestamp < ?
            `);

            const result = stmt.run(date.toISOString());

            return result.changes;

        } catch (error) {
            logger.error('Erreur suppression logs agent:', error);
            throw error;
        }
    }

    /**
     * Supprimer tous les logs d'un agent
     */
    static async deleteByAgent(agentName) {
        try {
            const stmt = db.prepare('DELETE FROM agent_logs WHERE agentName = ?');
            const result = stmt.run(agentName);

            return result.changes;

        } catch (error) {
            logger.error('Erreur suppression logs par agent:', error);
            throw error;
        }
    }

    /**
     * Rechercher dans les logs
     */
    static async search(searchTerm, limit = 50) {
        try {
            const stmt = db.prepare(`
                SELECT * FROM agent_logs 
                WHERE input LIKE ? OR output LIKE ?
                ORDER BY timestamp DESC
                LIMIT ?
            `);

            const searchPattern = `%${searchTerm}%`;
            return stmt.all(searchPattern, searchPattern, limit);

        } catch (error) {
            logger.error('Erreur recherche logs agent:', error);
            throw error;
        }
    }
}

module.exports = { AgentLog };