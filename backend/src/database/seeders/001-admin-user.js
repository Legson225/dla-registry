'use strict';
const bcrypt = require('bcrypt');
const { v4: uuidv4 } = require('uuid');

module.exports = {
  async up(queryInterface) {
    const adminId = uuidv4();
    const password = await bcrypt.hash('Admin@DLA2024!', 12);

    await queryInterface.bulkInsert('users', [{
      id: adminId,
      email: 'admin@dla-registry.com',
      password,
      firstName: 'Admin',
      lastName: 'DLA',
      role: 'SUPER_ADMIN',
      tier: 'ENTERPRISE',
      isActive: true,
      isEmailVerified: true,
      metadata: JSON.stringify({ seeded: true }),
      createdAt: new Date(),
      updatedAt: new Date(),
    }]);

    console.log('✅ Admin user created: admin@dla-registry.com / Admin@DLA2024!');
    console.log('⚠️  Please change the admin password after first login!');
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('users', { email: 'admin@dla-registry.com' });
  },
};
