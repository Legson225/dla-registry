require('dotenv').config({ path: './.env' });

// ── Vérification du .env ─────────────────────────────────
console.log('📋 Vérification .env :');
console.log('  EMAIL_PROVIDER  :', process.env.EMAIL_PROVIDER  || '❌ manquant');
console.log('  SENDGRID_API_KEY:', process.env.SENDGRID_API_KEY ? '✅ présente' : '❌ manquante');
console.log('  EMAIL_FROM      :', process.env.EMAIL_FROM       || '❌ manquant');
console.log('─────────────────────────────────────────────');

const emailService = require('./src/services/EmailService');

emailService.send({
  to: 'gervais@djologbaha.com',   // ← ton vrai email
  subject: 'Test SendGrid DLA Registry',
  html: '<h1>✅ SendGrid fonctionne !</h1><p>Configuration DLA Registry OK.</p>'
}).then(result => {
  console.log('Résultat :', result);
  process.exit(0);
}).catch(err => {
  console.error('Erreur fatale :', err.message);
  process.exit(1);
});
