// ─── DLA REGISTRY v2.2.9 — EmailService (migré GDL) ─────────────────────────
// Supprimé : SendGrid (provider 'sendgrid' retiré — Brevo conservé en option)
// Mis à jour : From → noreply@djologbaha.com
// Ajouté : templates GDL (paiement initié, confirmé, renouvellement)

const nodemailer = require('nodemailer');
const logger     = require('../utils/logger');

class EmailService {
  constructor() {
    this.transporter = null;
    this.from = process.env.SMTP_FROM || '"DLA Registry" <noreply@djologbaha.com>';
    this.devMode = process.env.SMTP_DEV_MODE === 'true';
  }

  // ── Transporteur SMTP ─────────────────────────────────────────────────────
  getTransporter() {
    if (this.transporter) return this.transporter;

    // Mode dev : console uniquement, pas d'envoi réel
    if (this.devMode) {
      logger.info('[EmailService] Mode DEV — emails loggés en console uniquement');
      this.transporter = { sendMail: async (opts) => { logger.info('[EMAIL DEV]', JSON.stringify({ to: opts.to, subject: opts.subject }, null, 2)); return { messageId: 'dev-mode' }; } };
      return this.transporter;
    }

    const provider = process.env.EMAIL_PROVIDER || 'smtp';

    if (provider === 'brevo') {
      // Brevo (ex-Sendinblue) — alternative gratuite à SendGrid
      this.transporter = nodemailer.createTransport({
        host:   'smtp-relay.brevo.com',
        port:   587,
        secure: false,
        auth: {
          user: process.env.BREVO_EMAIL,
          pass: process.env.BREVO_SMTP_KEY,
        },
      });
      logger.info('[EmailService] Transporteur Brevo initialisé');
    } else {
      // SMTP générique — LWS mail.djologbaha.com par défaut
      this.transporter = nodemailer.createTransport({
        host:   process.env.SMTP_HOST   || 'mail.djologbaha.com',
        port:   parseInt(process.env.SMTP_PORT || '465'),
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
        tls: { rejectUnauthorized: false }, // LWS certificat auto-signé
      });
      logger.info(`[EmailService] Transporteur SMTP initialisé — ${process.env.SMTP_HOST}:${process.env.SMTP_PORT}`);
    }

    return this.transporter;
  }

  // ── Envoi simple ──────────────────────────────────────────────────────────
  async send({ to, subject, html, text }) {
    try {
      const info = await this.getTransporter().sendMail({
        from:    this.from,
        to,
        subject,
        html,
        text: text || html.replace(/<[^>]+>/g, ''),
      });
      logger.info(`[EMAIL] ✅ Envoyé → ${to} | "${subject}" | ID: ${info.messageId}`);
      return { success: true, messageId: info.messageId };
    } catch (err) {
      logger.error(`[EMAIL] ❌ Erreur → ${to} | "${subject}":`, err.message);
      return { success: false, error: err.message };
    }
  }

  // ── Envoi en batch ────────────────────────────────────────────────────────
  async sendBatch(recipients, { subject, html, text }) {
    const results = [];
    for (const r of recipients) {
      const result = await this.send({
        to:      r.email,
        subject: this._personalize(subject, r),
        html:    this._personalize(html, r),
        text,
      });
      results.push({ email: r.email, ...result });
      await this._delay(250); // Anti-spam
    }
    return results;
  }

  // ── Méthodes raccourcis ────────────────────────────────────────────────────
  sendWelcome(user, extra = {}) {
    const t = this.templateWelcome({ ...user, ...extra });
    return this.send({ to: user.email, subject: this._personalize(t.subject, { ...user, ...extra }), html: this._personalize(t.html, { ...user, ...extra }) });
  }

  sendLicenseCreated(user, license) {
    const t = this.templateLicenseCreated({ firstName: user.firstName, productName: license.productName, licenseKey: license.licenseKey, tier: license.tier, expiresAt: license.expiresAt ? new Date(license.expiresAt).toLocaleDateString('fr-FR') : 'Jamais (LIFETIME)', dashboardUrl: `${process.env.FRONTEND_URL || 'https://dla.djologbaha.com'}/licenses` });
    return this.send({ to: user.email, subject: this._personalize(t.subject, { productName: license.productName }), html: t.html });
  }

  sendPaymentInitiated(user, paymentInfo) {
    const t = this.templateGDLPaymentInitiated({ firstName: user.firstName, plan: paymentInfo.plan, amountGDL: paymentInfo.amount?.toLocaleString('fr-FR'), walletAddress: paymentInfo.walletAddress, reference: paymentInfo.reference, usdRef: paymentInfo.amountUSD });
    return this.send({ to: user.email, subject: this._personalize(t.subject, { plan: paymentInfo.plan }), html: t.html });
  }

  sendPaymentConfirmed(user, paymentInfo) {
    const t = this.templateGDLPaymentConfirmed({ firstName: user.firstName, plan: paymentInfo.plan || paymentInfo.tier, amountGDL: paymentInfo.amountPaid || `${paymentInfo.amount} GDL`, txHash: paymentInfo.txHash, dashboardUrl: `${process.env.FRONTEND_URL || 'https://dla.djologbaha.com'}/dashboard` });
    return this.send({ to: user.email, subject: this._personalize(t.subject, { plan: paymentInfo.plan || paymentInfo.tier }), html: t.html });
  }

  sendLicenseExpiring(user, license, daysLeft) {
    const t = this.templateLicenseExpiring({ firstName: user.firstName, productName: license.productName, licenseKey: license.licenseKey, daysLeft, renewUrl: `${process.env.FRONTEND_URL || 'https://dla.djologbaha.com'}/pricing` });
    return this.send({ to: user.email, subject: this._personalize(t.subject, { productName: license.productName, daysLeft }), html: this._personalize(t.html, { ...user, productName: license.productName, licenseKey: license.licenseKey, daysLeft, renewUrl: `${process.env.FRONTEND_URL}/pricing` }) });
  }

  // ── Utilitaires ────────────────────────────────────────────────────────────
  _personalize(template, data) {
    return template.replace(/\{\{(\w+)\}\}/g, (_, key) => data[key] ?? '');
  }
  _delay(ms) { return new Promise(r => setTimeout(r, ms)); }

  // ══════════════════════════════════════════════════════════════════════════
  // TEMPLATES EMAIL
  // ══════════════════════════════════════════════════════════════════════════

  // ── Styles communs ────────────────────────────────────────────────────────
  _baseStyles() {
    return `body{font-family:'Segoe UI',sans-serif;background:#0f172a;margin:0;padding:0}.container{max-width:600px;margin:0 auto;background:#1e293b;border-radius:12px;overflow:hidden}.content{padding:32px;color:#e2e8f0}h1{color:white;font-size:22px;margin:0 0 16px}p{color:#94a3b8;line-height:1.7;margin:0 0 14px}.btn{display:inline-block;padding:12px 28px;border-radius:8px;text-decoration:none;font-weight:600}.footer{padding:20px 32px;border-top:1px solid #334155;text-align:center}.footer p{color:#475569;font-size:12px}.code{background:#0f172a;border:1px solid #334155;border-radius:6px;padding:8px 14px;font-family:monospace;font-size:13px;word-break:break-all}`;
  }

  _footer() {
    return `<div class="footer"><p>© 2026 DJOLOGBAHA™ — DLA Registry v2.2.9<br><a href="https://dla.djologbaha.com" style="color:#7C3AED;">dla.djologbaha.com</a></p></div>`;
  }

  // ── 1. Bienvenue ──────────────────────────────────────────────────────────
  templateWelcome({ firstName, email, tier }) {
    return {
      subject: `🎉 Bienvenue sur DLA Registry, {{firstName}} !`,
      html: `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${this._baseStyles()}.header{background:linear-gradient(135deg,#020818,#041230);padding:40px 32px;text-align:center}.badge{display:inline-block;background:#7C3AED22;color:#A855F7;padding:4px 12px;border-radius:20px;font-size:13px;font-weight:600}</style></head><body>
<div class="container">
  <div class="header"><div style="color:#F97316;font-size:24px;font-weight:800">🏛 DLA Registry</div><p style="color:#64748b;margin:6px 0 0;font-size:13px">Écosystème DJOLOGBAHA™ — LMaaS</p></div>
  <div class="content">
    <h1>Bienvenue, {{firstName}} ! 🎉</h1>
    <p>Votre compte DLA Registry est actif. Plan actuel : <span class="badge">{{tier}}</span></p>
    <p>DLA Registry est votre plateforme de gestion de licences (LMaaS). Créez, déployez et validez vos licences logicielles depuis un seul endroit.</p>
    <h2 style="color:white;font-size:15px;margin:20px 0 10px">🚀 Prochaines étapes</h2>
    <p>1️⃣ Créez votre première licence<br>2️⃣ Intégrez l'API dans votre application<br>3️⃣ Paiements en <strong style="color:#F97316">🪙 GDL</strong> pour upgrader votre plan</p>
    <a href="${process.env.FRONTEND_URL || 'https://dla.djologbaha.com'}/dashboard" class="btn" style="background:#7C3AED;color:white">Accéder au tableau de bord →</a>
  </div>
  ${this._footer()}
</div></body></html>`,
    };
  }

  // ── 2. Licence créée ──────────────────────────────────────────────────────
  templateLicenseCreated({ firstName, productName, licenseKey, tier, expiresAt, dashboardUrl }) {
    return {
      subject: `🔑 Licence créée — {{productName}}`,
      html: `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${this._baseStyles()}.header{background:linear-gradient(135deg,#064e3b,#022c22);padding:36px 32px;text-align:center}</style></head><body>
<div class="container">
  <div class="header"><div style="font-size:40px">🔑</div><h2 style="color:#34d399;margin:8px 0 0">Nouvelle licence activée</h2></div>
  <div class="content">
    <h1>Bonjour ${firstName || '{{firstName}}'} !</h1>
    <p>Votre licence <strong style="color:white">${productName || '{{productName}}'}</strong> a été créée avec succès.</p>
    <div style="background:#0f172a;border:1px solid #7C3AED44;border-radius:10px;padding:20px;margin:16px 0">
      <div style="color:#94a3b8;font-size:11px;text-transform:uppercase;letter-spacing:.05em;margin-bottom:6px">Clé de licence</div>
      <div class="code" style="color:#A855F7;font-size:15px;font-weight:700">${licenseKey || '{{licenseKey}}'}</div>
      <div style="display:flex;gap:20px;margin-top:12px">
        <div><div style="color:#64748b;font-size:11px">Plan</div><div style="color:white;font-weight:600">${tier || '{{tier}}'}</div></div>
        <div><div style="color:#64748b;font-size:11px">Expire</div><div style="color:white;font-weight:600">${expiresAt || 'Jamais ♾️'}</div></div>
      </div>
    </div>
    <p>Conservez cette clé précieusement — elle est nécessaire pour valider votre application.</p>
    <a href="${dashboardUrl || '{{dashboardUrl}}'}" class="btn" style="background:#10B981;color:white">Gérer ma licence →</a>
  </div>
  ${this._footer()}
</div></body></html>`,
    };
  }

  // ── 3. Paiement GDL initié ────────────────────────────────────────────────
  templateGDLPaymentInitiated({ firstName, plan, amountGDL, walletAddress, reference, usdRef }) {
    return {
      subject: `🪙 Paiement GDL en attente — Plan {{plan}}`,
      html: `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${this._baseStyles()}.header{background:linear-gradient(135deg,#1c0f3e,#2d1a6e);padding:36px 32px;text-align:center}.step{background:#0f172a;border-left:3px solid #7C3AED;border-radius:0 8px 8px 0;padding:12px 16px;margin:8px 0}.wallet{background:#0f172a;border:1px solid rgba(249,115,22,0.3);border-radius:10px;padding:16px;margin:16px 0}</style></head><body>
<div class="container">
  <div class="header"><div style="font-size:40px">🪙</div><h2 style="color:#A855F7;margin:8px 0 0">Paiement GDL en attente</h2></div>
  <div class="content">
    <h1>Bonjour ${firstName || '{{firstName}}'} !</h1>
    <p>Votre demande d'abonnement au plan <strong style="color:white">${plan || '{{plan}}'}</strong> a été enregistrée.</p>
    <div style="background:#F9731608;border:1px solid rgba(249,115,22,0.2);border-radius:10px;padding:16px;text-align:center;margin:16px 0">
      <div style="color:#94a3b8;font-size:12px;margin-bottom:4px">Montant à envoyer</div>
      <div style="color:#F97316;font-size:28px;font-weight:800">${amountGDL || '{{amountGDL}}'} GDL</div>
      <div style="color:#64748b;font-size:13px">≈ ${usdRef || '{{usdRef}}'} USD</div>
    </div>
    <div class="wallet">
      <div style="color:#F97316;font-weight:700;font-size:13px;margin-bottom:8px">📬 Adresse de réception DLA Registry</div>
      <div class="code" style="color:#F97316">${walletAddress || '{{walletAddress}}'}</div>
    </div>
    <p style="color:#94a3b8;font-size:13px">Référence : <code style="color:#7C3AED">${reference || '{{reference}}'}</code></p>
    <div class="step"><p style="color:#e2e8f0;margin:0">1. Envoyez exactement <strong>${amountGDL} GDL</strong> à l'adresse ci-dessus (BNB Smart Chain)</p></div>
    <div class="step"><p style="color:#e2e8f0;margin:0">2. Copiez votre TX Hash depuis votre wallet</p></div>
    <div class="step"><p style="color:#e2e8f0;margin:0">3. Collez le TX Hash dans votre tableau de bord DLA pour activer le plan</p></div>
    <p style="color:#475569;font-size:12px;margin-top:16px">Système LEVEE DJOLOGBAHA™ : 2% développement + 1% charité distribués automatiquement.</p>
  </div>
  ${this._footer()}
</div></body></html>`,
    };
  }

  // ── 4. Paiement GDL confirmé ──────────────────────────────────────────────
  templateGDLPaymentConfirmed({ firstName, plan, amountGDL, txHash, dashboardUrl }) {
    return {
      subject: `✅ Paiement GDL confirmé — Plan {{plan}} activé !`,
      html: `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${this._baseStyles()}.header{background:linear-gradient(135deg,#064e3b,#022c22);padding:36px 32px;text-align:center}</style></head><body>
<div class="container">
  <div class="header"><div style="font-size:48px">✅</div><h2 style="color:#34d399;margin:8px 0 0">Paiement confirmé on-chain !</h2></div>
  <div class="content">
    <h1>Merci ${firstName || '{{firstName}}'} !</h1>
    <div style="background:#064e3b22;border:1px solid rgba(16,185,129,0.3);border-radius:10px;padding:20px;text-align:center;margin:16px 0">
      <div style="color:#34d399;font-size:26px;font-weight:800">${amountGDL || '{{amountGDL}}'}</div>
      <div style="color:white;font-size:16px;margin-top:4px">Plan <strong>${plan || '{{plan}}'}</strong> activé ✓</div>
    </div>
    <p>Votre paiement GDL a été vérifié sur la blockchain BNB Smart Chain. Votre plan est maintenant actif.</p>
    ${txHash ? `<p style="font-size:13px;color:#64748b">TX Hash : <a href="https://bscscan.com/tx/${txHash}" style="color:#7C3AED;font-family:monospace;word-break:break-all">${txHash}</a></p>` : ''}
    <a href="${dashboardUrl || '{{dashboardUrl}}'}" class="btn" style="background:#10B981;color:white">Accéder au tableau de bord →</a>
  </div>
  ${this._footer()}
</div></body></html>`,
    };
  }

  // ── 5. Licence expirant bientôt ───────────────────────────────────────────
  templateLicenseExpiring({ firstName, productName, licenseKey, daysLeft, renewUrl }) {
    return {
      subject: `⚠️ Votre licence "{{productName}}" expire dans {{daysLeft}} jours`,
      html: `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${this._baseStyles()}.header{background:linear-gradient(135deg,#7c2d12,#451a03);padding:36px 32px;text-align:center}.alert{background:#f59e0b18;border:1px solid #f59e0b44;border-radius:8px;padding:16px;margin:16px 0}.alert p{color:#fbbf24;margin:0}</style></head><body>
<div class="container">
  <div class="header"><div style="font-size:40px">⚠️</div><h2 style="color:#fbbf24;margin:8px 0 0">Licence bientôt expirée</h2></div>
  <div class="content">
    <h1>Bonjour {{firstName}},</h1>
    <div class="alert"><p>⚠️ Votre licence <strong>{{productName}}</strong> expire dans <strong>{{daysLeft}} jours</strong>.</p></div>
    <p>Clé de licence :</p>
    <div class="code" style="color:#A855F7">{{licenseKey}}</div>
    <p style="margin-top:16px">Renouvelez maintenant en payant en <strong style="color:#F97316">🪙 GDL</strong> pour ne pas interrompre vos services.</p>
    <a href="{{renewUrl}}" class="btn" style="background:#F97316;color:white">Renouveler en GDL →</a>
  </div>
  ${this._footer()}
</div></body></html>`,
    };
  }

  // ── 6. Newsletter ─────────────────────────────────────────────────────────
  templateNewsletter({ firstName, month, featuresHtml, tip }) {
    return {
      subject: `📬 DLA Registry — Nouveautés de {{month}}`,
      html: `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${this._baseStyles()}.header{background:linear-gradient(135deg,#020818,#1e1b4b);padding:36px 32px;text-align:center}.feature{background:#0f172a;border-left:3px solid #7C3AED;border-radius:0 8px 8px 0;padding:12px 16px;margin:8px 0}.tip{background:#064e3b22;border:1px solid #065f4644;border-radius:8px;padding:14px;margin:16px 0}.tip p{color:#34d399;margin:0}</style></head><body>
<div class="container">
  <div class="header"><div style="color:#F97316;font-size:20px;font-weight:800">🏛 DLA Registry</div><p style="color:#64748b;margin:6px 0 0">Nouveautés de {{month}}</p></div>
  <div class="content">
    <h1>Bonjour {{firstName}} 👋</h1>
    <h2 style="color:white;font-size:15px;margin:18px 0 10px">✨ Nouveautés</h2>
    {{featuresHtml}}
    <div class="tip"><p>💡 <strong>Astuce du mois :</strong> {{tip}}</p></div>
    <a href="${process.env.FRONTEND_URL || 'https://dla.djologbaha.com'}" class="btn" style="background:#7C3AED;color:white">Découvrir →</a>
  </div>
  ${this._footer()}
</div></body></html>`,
    };
  }
}

module.exports = new EmailService();
