backend/src/services/SubscriptionManager.js
```javascript
/**
 * Gestionnaire d'Abonnements
 * Gestion automatique du cycle de vie des abonnements
 */

const db = require('../config/database');
const logger = require('../utils/logger');
const PaymentService = require('./PaymentService');

class SubscriptionManager {
    constructor() {
        this.checkInterval = 3600000; // 1 heure
        this.startAutomaticChecks();
    }

    /**
     * Démarrer vérifications automatiques
     */
    startAutomaticChecks() {
        logger.info('[SubscriptionManager] Starting automatic checks...');
        
        setInterval(async () => {
            await this.checkExpiringSubscriptions();
            await this.checkExpiredSubscriptions();
            await this.checkPaymentFailures();
            await this.updateRevenueMetrics();
        }, this.checkInterval);
    }

    /**
     * Vérifier les abonnements qui expirent bientôt
     */
    async checkExpiringSubscriptions() {
        try {
            const result = await db.query(
                `SELECT * FROM paid_licenses 
                WHERE status = 'active' 
                AND expires_at > NOW() 
                AND expires_at < NOW() + INTERVAL '7 days'
                AND expiry_notification_sent = false`
            );

            for (const license of result.rows) {
                await this.sendExpiryWarning(license);
                
                await db.query(
                    `UPDATE paid_licenses 
                    SET expiry_notification_sent = true 
                    WHERE id = $1`,
                    [license.id]
                );
            }

            if (result.rows.length > 0) {
                logger.info(`[SubscriptionManager] Sent ${result.rows.length} expiry warnings`);
            }

        } catch (error) {
            logger.error('[SubscriptionManager] Error checking expiring subscriptions:', error);
        }
    }

    /**
     * Désactiver les abonnements expirés
     */
    async checkExpiredSubscriptions() {
        try {
            const result = await db.query(
                `UPDATE paid_licenses 
                SET status = 'expired', is_active = false, updated_at = NOW()
                WHERE status = 'active' 
                AND expires_at < NOW()
                RETURNING *`
            );

            for (const license of result.rows) {
                await this.handleExpiredSubscription(license);
            }

            if (result.rows.length > 0) {
                logger.info(`[SubscriptionManager] Expired ${result.rows.length} subscriptions`);
            }

        } catch (error) {
            logger.error('[SubscriptionManager] Error checking expired subscriptions:', error);
        }
    }

    /**
     * Gérer les échecs de paiement
     */
    async checkPaymentFailures() {
        try {
            const result = await db.query(
                `SELECT * FROM paid_licenses 
                WHERE status = 'payment_failed' 
                AND created_at < NOW() - INTERVAL '7 days'`
            );

            for (const license of result.rows) {
                await this.handlePaymentFailure(license);
            }

        } catch (error) {
            logger.error('[SubscriptionManager] Error checking payment failures:', error);
        }
    }

    /**
     * Mettre à jour les métriques de revenus
     */
    async updateRevenueMetrics() {
        try {
            await db.query('SELECT calculate_recurring_revenue()');
            logger.info('[SubscriptionManager] Revenue metrics updated');
        } catch (error) {
            logger.error('[SubscriptionManager] Error updating revenue metrics:', error);
        }
    }

    /**
     * Envoyer alerte d'expiration
     */
    async sendExpiryWarning(license) {
        const daysUntilExpiry = Math.ceil(
            (new Date(license.expires_at) - new Date()) / (1000 * 60 * 60 * 24)
        );

        logger.info(`[SubscriptionManager] Sending expiry warning: ${license.license_id} (${daysUntilExpiry} days)`);
        
        // Intégration email service
        // await emailService.send({
        //     to: license.user_email,
        //     template: 'subscription-expiring',
        //     data: { license, daysUntilExpiry }
        // });
    }

    /**
     * Gérer abonnement expiré
     */
    async handleExpiredSubscription(license) {
        logger.warn(`[SubscriptionManager] Subscription expired: ${license.license_id}`);
        
        // Notifier l'utilisateur
        // Downgrade vers Basic gratuit automatique
        
        await db.query(
            `INSERT INTO license_events (license_id, event_type, event_data)
            VALUES ($1, 'expired', $2)`,
            [license.id, JSON.stringify({ expiredAt: new Date() })]
        );
    }

    /**
     * Gérer échec de paiement
     */
    async handlePaymentFailure(license) {
        logger.error(`[SubscriptionManager] Payment failure handling: ${license.license_id}`);
        
        // Suspendre la licence après 7 jours
        await db.query(
            `UPDATE paid_licenses 
            SET status = 'suspended', is_active = false 
            WHERE id = $1`,
            [license.id]
        );
    }

    /**
     * Calculer LTV (Lifetime Value)
     */
    async calculateCustomerLTV(userId) {
        const result = await db.query(
            `SELECT 
                SUM(amount) as total_paid,
                COUNT(*) as transaction_count,
                MIN(created_at) as first_payment,
                MAX(created_at) as last_payment,
                EXTRACT(EPOCH FROM (MAX(created_at) - MIN(created_at)))/2592000 as months_active
            FROM transactions
            WHERE user_id = $1 AND status = 'completed'`,
            [userId]
        );

        return result.rows[0];
    }

    /**
     * Calculer taux de churn
     */
    async calculateChurnRate(period = 'monthly') {
        const interval = period === 'monthly' ? '30 days' : '365 days';
        
        const result = await db.query(
            `SELECT 
                COUNT(*) FILTER (WHERE cancelled_at > NOW() - INTERVAL '${interval}') as cancellations,
                COUNT(*) FILTER (WHERE created_at < NOW() - INTERVAL '${interval}' AND status = 'active') as active_at_start
            FROM paid_licenses`
        );

        const { cancellations, active_at_start } = result.rows[0];
        const churnRate = active_at_start > 0 ? (cancellations / active_at_start) * 100 : 0;

        return {
            period,
            churnRate: churnRate.toFixed(2),
            cancellations: parseInt(cancellations),
            activeAtStart: parseInt(active_at_start)
        };
    }

    /**
     * Obtenir métriques financières
     */
    async getFinancialMetrics() {
        const result = await db.query('SELECT * FROM financial_metrics');
        return result.rows[0];
    }

    /**
     * Prédire revenus futurs
     */
    async predictRevenue(months = 12) {
        const metrics = await this.getFinancialMetrics();
        const churn = await this.calculateChurnRate('monthly');
        
        const monthlyChurnRate = parseFloat(churn.churnRate) / 100;
        const currentMRR = parseFloat(metrics.current_mrr);
        const growthRate = 0.05; // 5% croissance mensuelle estimée

        const predictions = [];
        let mrr = currentMRR;

        for (let month = 1; month <= months; month++) {
            // MRR ajusté = MRR précédent * (1 + croissance - churn)
            mrr = mrr * (1 + growthRate - monthlyChurnRate);
            
            predictions.push({
                month,
                predictedMRR: Math.round(mrr),
                predictedARR: Math.round(mrr * 12)
            });
        }

        return predictions;
    }
}

module.exports = new SubscriptionManager();