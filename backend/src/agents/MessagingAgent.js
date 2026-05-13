const EmailService = require('../services/EmailService');
const { User, License } = require('../models');
const logger = require('../utils/logger');

class MessagingAgent {
  // Send bulk notifications to users based on criteria
  static async sendBulkNotification({ tier, subject, html }) {
    const where = { isActive: true };
    if (tier) where.tier = tier;

    const users = await User.findAll({ where, attributes: ['email', 'firstName'] });
    let sent = 0;

    for (const user of users) {
      const result = await EmailService.send({
        to: user.email,
        subject,
        html: html.replace('{{firstName}}', user.firstName),
      });
      if (result) sent++;
    }

    logger.info(`MessagingAgent: sent ${sent}/${users.length} notifications`);
    return { total: users.length, sent };
  }

  // Welcome sequence for new users
  static async sendWelcomeSequence(userId) {
    const user = await User.findByPk(userId);
    if (!user) return;
    await EmailService.sendWelcome(user);
  }
}

module.exports = MessagingAgent;
