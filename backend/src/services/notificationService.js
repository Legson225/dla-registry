const nodemailer = require('nodemailer');
const logger = require('../utils/logger');

/**
 * Service de notifications (Email, SMS, Push, etc.)
 */
class NotificationService {
    constructor() {
        // Configuration du transporteur email
        this.emailTransporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST || 'smtp.gmail.com',
            port: parseInt(process.env.SMTP_PORT) || 587,
            secure: false, // true pour 465, false pour autres ports
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS
            }
        });

        // Vérifier la configuration
        this.emailTransporter.verify((error, success) => {
            if (error) {
                logger.error('Erreur configuration email:', error);
            } else {
                logger.info('Service email prêt');
            }
        });
    }

    /**
     * Envoyer un email
     */
    async sendEmail(to, subject, html, text = null) {
        try {
            const mailOptions = {
                from: `"DJOLOGBAHA™" <${process.env.SMTP_USER}>`,
                to,
                subject,
                html,
                text: text || this.stripHtml(html)
            };

            const info = await this.emailTransporter.sendMail(mailOptions);

            logger.info(`Email envoyé à ${to}: ${subject}`);

            return {
                success: true,
                messageId: info.messageId
            };

        } catch (error) {
            logger.error('Erreur envoi email:', error);
            throw error;
        }
    }

    /**
     * Email de bienvenue
     */
    async sendWelcomeEmail(email, username) {
        const subject = 'Bienvenue sur DJOLOGBAHA™ !';
        const html = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h1 style="color: #4F46E5;">Bienvenue ${username} !</h1>
                <p>Nous sommes ravis de vous accueillir sur DJOLOGBAHA™, la plateforme complète de mining et récupération de cryptomonnaies.</p>
                
                <h2 style="color: #4F46E5;">Commencez dès maintenant :</h2>
                <ul>
                    <li>✅ Configurez votre premier wallet</li>
                    <li>✅ Découvrez nos pools de mining</li>
                    <li>✅ Explorez nos outils de récupération</li>
                    <li>✅ Accédez aux agents IA (selon votre licence)</li>
                </ul>

                <h3 style="color: #4F46E5;">LEVEE Fund</h3>
                <p>Vos revenus contribuent automatiquement au fonds LEVEE (8% : 5% développement, 3% charité). Ensemble, nous construisons un écosystème meilleur !</p>

                <div style="margin: 30px 0; padding: 20px; background: #F3F4F6; border-radius: 8px;">
                    <p style="margin: 0;">Besoin d'aide ? Notre équipe est là pour vous !</p>
                    <p style="margin: 5px 0 0 0;">📧 support@djologbaha.com</p>
                </div>

                <p style="color: #6B7280; font-size: 12px; margin-top: 30px;">
                    © ${new Date().getFullYear()} DJOLOGBAHA™. Tous droits réservés.
                </p>
            </div>
        `;

        return await this.sendEmail(email, subject, html);
    }

    /**
     * Email de vérification
     */
    async sendVerificationEmail(email, code) {
        const subject = 'Vérification de votre email - DJOLOGBAHA™';
        const html = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h1 style="color: #4F46E5;">Vérification de votre email</h1>
                <p>Votre code de vérification est :</p>
                
                <div style="background: #4F46E5; color: white; padding: 20px; text-align: center; border-radius: 8px; margin: 30px 0;">
                    <h2 style="margin: 0; font-size: 36px; letter-spacing: 8px;">${code}</h2>
                </div>

                <p>Ce code expire dans <strong>24 heures</strong>.</p>
                <p>Si vous n'avez pas demandé ce code, ignorez cet email.</p>

                <p style="color: #6B7280; font-size: 12px; margin-top: 30px;">
                    © ${new Date().getFullYear()} DJOLOGBAHA™. Tous droits réservés.
                </p>
            </div>
        `;

        return await this.sendEmail(email, subject, html);
    }

    /**
     * Notification de licence créée
     */
    async sendLicenseCreated(email, license) {
        const subject = `Votre licence ${license.type} est active !`;
        const html = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h1 style="color: #4F46E5;">Licence activée ✅</h1>
                <p>Votre licence <strong>${license.type}</strong> a été créée avec succès !</p>
                
                <div style="background: #F3F4F6; padding: 20px; border-radius: 8px; margin: 20px 0;">
                    <p><strong>Clé de licence :</strong> ${license.licenseKey}</p>
                    <p><strong>Type :</strong> ${license.type}</p>
                    <p><strong>Début :</strong> ${new Date(license.startDate).toLocaleDateString('fr-FR')}</p>
                    ${license.expiryDate ? `<p><strong>Expiration :</strong> ${new Date(license.expiryDate).toLocaleDateString('fr-FR')}</p>` : '<p><strong>Durée :</strong> Illimitée</p>'}
                </div>

                <p>Profitez de toutes les fonctionnalités de votre licence !</p>

                <p style="color: #6B7280; font-size: 12px; margin-top: 30px;">
                    © ${new Date().getFullYear()} DJOLOGBAHA™. Tous droits réservés.
                </p>
            </div>
        `;

        return await this.sendEmail(email, subject, html);
    }

    /**
     * Notification de licence renouvelée
     */
    async sendLicenseRenewed(email, license) {
        const subject = 'Votre licence a été renouvelée';
        const html = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h1 style="color: #4F46E5;">Licence renouvelée ✅</h1>
                <p>Votre licence <strong>${license.type}</strong> a été renouvelée avec succès !</p>
                
                <div style="background: #F3F4F6; padding: 20px; border-radius: 8px; margin: 20px 0;">
                    <p><strong>Nouvelle date d'expiration :</strong> ${new Date(license.expiryDate).toLocaleDateString('fr-FR')}</p>
                </div>

                <p>Continuez à profiter de DJOLOGBAHA™ sans interruption !</p>

                <p style="color: #6B7280; font-size: 12px; margin-top: 30px;">
                    © ${new Date().getFullYear()} DJOLOGBAHA™. Tous droits réservés.
                </p>
            </div>
        `;

        return await this.sendEmail(email, subject, html);
    }

    /**
     * Notification de licence upgradée
     */
    async sendLicenseUpgraded(email, license) {
        const subject = `Félicitations ! Licence upgradée vers ${license.type}`;
        const html = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h1 style="color: #4F46E5;">🎉 Licence upgradée !</h1>
                <p>Félicitations ! Votre licence a été upgradée vers <strong>${license.type}</strong> !</p>
                
                <div style="background: #10B981; color: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
                    <h2 style="margin: 0;">Nouvelles fonctionnalités débloquées</h2>
                </div>

                <p>Découvrez toutes les nouvelles possibilités de votre licence ${license.type} !</p>

                <p style="color: #6B7280; font-size: 12px; margin-top: 30px;">
                    © ${new Date().getFullYear()} DJOLOGBAHA™. Tous droits réservés.
                </p>
            </div>
        `;

        return await this.sendEmail(email, subject, html);
    }

    /**
     * Notification de licence expirée
     */
    async sendLicenseExpired(email, license) {
        const subject = 'Votre licence a expiré';
        const html = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h1 style="color: #EF4444;">Licence expirée</h1>
                <p>Votre licence <strong>${license.type}</strong> a expiré le ${new Date(license.expiryDate).toLocaleDateString('fr-FR')}.</p>
                
                <div style="background: #FEF2F2; border-left: 4px solid #EF4444; padding: 20px; margin: 20px 0;">
                    <p><strong>⚠️ Action requise</strong></p>
                    <p>Renouvelez votre licence pour continuer à profiter de toutes les fonctionnalités.</p>
                </div>

                <a href="${process.env.FRONTEND_URL}/licenses/renew" 
                   style="display: inline-block; background: #4F46E5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0;">
                    Renouveler maintenant
                </a>

                <p style="color: #6B7280; font-size: 12px; margin-top: 30px;">
                    © ${new Date().getFullYear()} DJOLOGBAHA™. Tous droits réservés.
                </p>
            </div>
        `;

        return await this.sendEmail(email, subject, html);
    }

    /**
     * Notification de licence qui va expirer
     */
    async sendLicenseExpiring(email, license, daysLeft) {
        const subject = `Votre licence expire dans ${daysLeft} jours`;
        const html = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h1 style="color: #F59E0B;">Licence expirant bientôt</h1>
                <p>Votre licence <strong>${license.type}</strong> expire dans <strong>${daysLeft} jours</strong>.</p>
                
                <div style="background: #FFFBEB; border-left: 4px solid #F59E0B; padding: 20px; margin: 20px 0;">
                    <p><strong>📅 Date d'expiration :</strong> ${new Date(license.expiryDate).toLocaleDateString('fr-FR')}</p>
                </div>

                <p>Renouvelez maintenant pour éviter toute interruption de service.</p>

                <a href="${process.env.FRONTEND_URL}/licenses/renew" 
                   style="display: inline-block; background: #4F46E5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0;">
                    Renouveler ma licence
                </a>

                <p style="color: #6B7280; font-size: 12px; margin-top: 30px;">
                    © ${new Date().getFullYear()} DJOLOGBAHA™. Tous droits réservés.
                </p>
            </div>
        `;

        return await this.sendEmail(email, subject, html);
    }

    /**
     * Notification de licence révoquée
     */
    async sendLicenseRevoked(email, license, reason) {
        const subject = 'Votre licence a été révoquée';
        const html = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h1 style="color: #EF4444;">Licence révoquée</h1>
                <p>Votre licence <strong>${license.type}</strong> a été révoquée.</p>
                
                <div style="background: #FEF2F2; border-left: 4px solid #EF4444; padding: 20px; margin: 20px 0;">
                    <p><strong>Raison :</strong> ${reason}</p>
                </div>

                <p>Si vous pensez qu'il s'agit d'une erreur, contactez notre support.</p>

                <p style="color: #6B7280; font-size: 12px; margin-top: 30px;">
                    © ${new Date().getFullYear()} DJOLOGBAHA™. Tous droits réservés.
                </p>
            </div>
        `;

        return await this.sendEmail(email, subject, html);
    }

    /**
     * Notification de réinitialisation de mot de passe
     */
    async sendPasswordReset(email, resetToken) {
        const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;
        const subject = 'Réinitialisation de votre mot de passe';
        const html = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h1 style="color: #4F46E5;">Réinitialisation de mot de passe</h1>
                <p>Vous avez demandé la réinitialisation de votre mot de passe.</p>
                
                <a href="${resetUrl}" 
                   style="display: inline-block; background: #4F46E5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0;">
                    Réinitialiser mon mot de passe
                </a>

                <p>Ce lien expire dans <strong>1 heure</strong>.</p>
                <p>Si vous n'avez pas demandé cette réinitialisation, ignorez cet email.</p>

                <p style="color: #6B7280; font-size: 12px; margin-top: 30px;">
                    © ${new Date().getFullYear()} DJOLOGBAHA™. Tous droits réservés.
                </p>
            </div>
        `;

        return await this.sendEmail(email, subject, html);
    }

    /**
     * Notification de sécurité (connexion suspecte, etc.)
     */
    async sendSecurityAlert(email, alertType, details) {
        const subject = `Alerte de sécurité - ${alertType}`;
        const html = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h1 style="color: #EF4444;">🔒 Alerte de sécurité</h1>
                <p>Une activité inhabituelle a été détectée sur votre compte.</p>
                
                <div style="background: #FEF2F2; border-left: 4px solid #EF4444; padding: 20px; margin: 20px 0;">
                    <p><strong>Type :</strong> ${alertType}</p>
                    <p><strong>Détails :</strong> ${details}</p>
                    <p><strong>Date :</strong> ${new Date().toLocaleString('fr-FR')}</p>
                </div>

                <p>Si ce n'était pas vous, changez immédiatement votre mot de passe.</p>

                <p style="color: #6B7280; font-size: 12px; margin-top: 30px;">
                    © ${new Date().getFullYear()} DJOLOGBAHA™. Tous droits réservés.
                </p>
            </div>
        `;

        return await this.sendEmail(email, subject, html);
    }

    /**
     * Helper: Retirer le HTML d'une chaîne
     */
    stripHtml(html) {
        return html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
    }

    /**
     * Envoyer une notification SMS (à implémenter avec Twilio, etc.)
     */
    async sendSMS(phone, message) {
        // TODO: Implémenter avec Twilio ou autre service SMS
        logger.info(`SMS à envoyer à ${phone}: ${message}`);
        return { success: true, note: 'SMS service non implémenté' };
    }

    /**
     * Envoyer une notification push (à implémenter)
     */
    async sendPushNotification(userId, title, body) {
        // TODO: Implémenter avec Firebase Cloud Messaging ou autre
        logger.info(`Push notification pour ${userId}: ${title}`);
        return { success: true, note: 'Push notification service non implémenté' };
    }
}

module.exports = new NotificationService();