'use strict';
const { v4: uuidv4 } = require('uuid');

module.exports = {
  async up(queryInterface) {
    const [admin] = await queryInterface.sequelize.query(
      "SELECT id FROM users WHERE email = 'admin@dla-registry.com' LIMIT 1",
      { type: queryInterface.sequelize.QueryTypes.SELECT }
    );

    if (!admin) return;

    await queryInterface.bulkInsert('licenses', [
      {
        id: uuidv4(),
        userId: admin.id,
        licenseKey: 'DLA-E-DEMO-0001-ABCD-EF12',
        productName: 'Demo Enterprise App',
        tier: 'ENTERPRISE',
        status: 'ACTIVE',
        maxActivations: 100,
        currentActivations: 5,
        features: JSON.stringify(['analytics', 'api', 'support', 'export']),
        metadata: JSON.stringify({ demo: true }),
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: uuidv4(),
        userId: admin.id,
        licenseKey: 'DLA-P-DEMO-0002-BCDE-FG23',
        productName: 'Demo Premium App',
        tier: 'PREMIUM',
        status: 'ACTIVE',
        maxActivations: 5,
        currentActivations: 1,
        features: JSON.stringify(['analytics', 'api']),
        metadata: JSON.stringify({ demo: true }),
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);

    console.log('✅ Sample licenses created');
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('licenses', { 'metadata.demo': true });
  },
};
