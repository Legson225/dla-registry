// ============================================================
//  DLA REGISTRY v2.2.9 — MARKETING CAMPAIGN SCHEDULER
//  DJOLOGBAHA™ — Campagnes Marketing & Publicité Automatisées
//  Basé sur : Plan Stratégique Marketing SEO 2026
//  Auteur    : SJESJE VABE GERVAIS
// ============================================================
//
//  Ce scheduler utilise les AgentsAI (GROQ → Anthropic) pour
//  générer automatiquement :
//  - Posts LinkedIn & X (Twitter) selon le calendrier hebdomadaire
//  - Articles de blog selon le calendrier éditorial (2/semaine)
//  - Emails d'onboarding (séquence J0→J30)
//  - Rapports de campagne hebdomadaires
// ============================================================

const cron         = require('node-cron');
const agentOrch    = require('./AgentOrchestrator');
const logger       = require('../utils/logger');
const fs           = require('fs');
const path         = require('path');

// ── Dossier de sortie du contenu généré ──────────────────────
const OUTPUT_DIR = path.join(__dirname, '../../marketing-output');
if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });

// ============================================================
//  CALENDRIER ÉDITORIAL BLOG — 3 premiers mois
// ============================================================
const BLOG_CALENDAR = [
  { semaine: 1, langue: 'FR', titre: 'Comment gérer les licences de votre logiciel en 2026', keywords: 'gestion licences logicielles' },
  { semaine: 1, langue: 'EN', titre: 'What is License Management as a Service (LMaaS)?',    keywords: 'LMaaS software license management' },
  { semaine: 2, langue: 'FR/EN', titre: 'DLA Registry vs LicenseSpring vs Keygen : comparatif 2026', keywords: 'alternative LicenseSpring meilleure plateforme licence' },
  { semaine: 2, langue: 'FR', titre: 'Comment intégrer une API de licences en 10 minutes',  keywords: 'API licence logiciel tutoriel' },
  { semaine: 3, langue: 'FR', titre: 'Gérer ses licences avec Mobile Money en Afrique',      keywords: 'licence logiciel Mobile Money Afrique' },
  { semaine: 3, langue: 'EN', titre: 'How to protect your software from piracy with license keys', keywords: 'software piracy protection license key' },
  { semaine: 4, langue: 'FR', titre: '5 raisons pour lesquelles votre startup a besoin d\'un LMaaS', keywords: 'LMaaS startup gestion licence SaaS' },
  { semaine: 4, langue: 'ES', titre: 'Cómo gestionar licencias de software con API en África', keywords: 'gestión licencias software API' },
  { semaine: 5, langue: 'FR/EN', titre: 'DLA Registry Free tier : tout ce que vous pouvez faire gratuitement', keywords: 'licence logicielle gratuite free tier' },
  { semaine: 6, langue: 'FR/EN', titre: 'Webhook Stripe + licence logicielle : guide complet', keywords: 'Stripe webhook licence paiement licence' },
];

// ============================================================
//  CALENDRIER SOCIAL — Semaine type
// ============================================================
const SOCIAL_CALENDAR = {
  monday: {
    linkedin: '«Saviez-vous que 80% des développeurs n\'ont pas de système de licences ?» Présenter la solution DLA Registry avec une statistique choc et proposition de valeur claire. Terminer avec un CTA vers dla.djologbaha.com',
    twitter:  'Thread : 5 raisons d\'utiliser un LMaaS en 2026 🧵 — Format fil Twitter/X, 5 tweets numérotés, dernier tweet avec lien DLA Registry',
  },
  tuesday: {
    linkedin: 'Tutoriel LinkedIn : Comment intégrer l\'API DLA en 10 minutes. Inclure un extrait de code Node.js/Python et les étapes clés. Ton professionnel technique.',
    twitter:  'Tip technique court : snippet de code d\'intégration DLA Registry. Montrer la simplicité de l\'API en moins de 10 lignes de code.',
  },
  wednesday: {
    linkedin: 'Étude de cas : une startup africaine qui utilise Mobile Money + DLA Registry. Histoire concrète, résultats chiffrés, impact sur le business.',
    twitter:  'Poll interactif : Quel gateway de paiement utilisez-vous pour votre SaaS ? Stripe / PayPal / Mobile Money / Autre',
  },
  thursday: {
    linkedin: 'Comparatif visuel : DLA Registry vs concurrents (LicenseSpring, Keygen, Paddle). Tableau des avantages, focus sur le prix 4x moins cher.',
    twitter:  'Stat choc : Le coût de la piraterie logicielle en Afrique en 2026. Chiffres + solution concrète avec DLA Registry.',
  },
  friday: {
    linkedin: 'Coulisses : comment SJESJE VABE GERVAIS construit DJOLOGBAHA™. Histoire personnelle authentique du fondateur, vision, défis, progression.',
    twitter:  'Annonce feature/roadmap/update produit DLA Registry. Teaser de la prochaine fonctionnalité avec screenshot ou GIF.',
  },
};

// ============================================================
//  SÉQUENCE EMAILS ONBOARDING
// ============================================================
const EMAIL_SEQUENCE = [
  { jour: 0,  sujet: 'Bienvenue sur DLA Registry™ — Votre accès est prêt 🚀',        type: 'welcome' },
  { jour: 1,  sujet: 'Tutoriel : Créez votre première licence en 5 minutes',           type: 'tutorial' },
  { jour: 3,  sujet: 'Comment [Startup] a protégé ses licences avec DLA Registry',     type: 'case_study' },
  { jour: 7,  sujet: 'Guide complet : Intégrer l\'API DLA dans votre stack',           type: 'integration' },
  { jour: 14, sujet: 'Passez à PREMIUM — Offre exclusive -20% cette semaine',          type: 'upsell' },
  { jour: 30, sujet: 'Votre avis compte — Aidez-nous à améliorer DLA Registry',        type: 'feedback' },
];

// ============================================================
//  PROMPTS MARKETING PAR TYPE DE CONTENU
// ============================================================
const MARKETING_PROMPTS = {

  // ── Post LinkedIn ───────────────────────────────────────────
  linkedin: (theme, langue = 'FR') => `
Tu es l'Agent Marketing de DLA Registry™, plateforme LMaaS de DJOLOGBAHA™.
Génère un post LinkedIn haute performance en ${langue} sur le thème suivant : "${theme}"

RÈGLES OBLIGATOIRES :
- Commence par un hook accrocheur (question, stat choc, affirmation forte)
- Longueur : 150-300 mots
- Format : paragraphes courts (2-3 lignes max), espaces entre chaque
- Inclure 3-5 emojis pertinents
- Terminer par : CTA clair + lien dla.djologbaha.com
- Hashtags (5 max) : #LMaaS #DLARegistry #SaaS #DeveloppeurAfricain #DJOLOGBAHA
- Ton : professionnel mais authentique, humain
- NE PAS inventer de faux chiffres — utiliser des formulations comme "des milliers de développeurs"

POSITIONNEMENT : "DLA Registry est le Stripe des licences logicielles"
FONDATEUR : SJESJE VABE GERVAIS
`,

  // ── Thread Twitter/X ────────────────────────────────────────
  twitter: (theme, langue = 'FR') => `
Tu es l'Agent Marketing de DLA Registry™.
Génère un thread Twitter/X en ${langue} sur : "${theme}"

FORMAT OBLIGATOIRE :
- 5 à 7 tweets numérotés (1/, 2/, 3/...)
- Chaque tweet : 200 caractères max
- Tweet 1 : hook fort qui donne envie de lire la suite
- Tweets 2-6 : contenu de valeur, conseils concrets
- Dernier tweet : CTA + lien dla.djologbaha.com
- 2-3 emojis par tweet max
- Hashtags uniquement sur le dernier tweet : #DLARegistry #LMaaS #DevAfrica
`,

  // ── Article de blog ─────────────────────────────────────────
  blog: (titre, keywords, langue = 'FR') => `
Tu es l'Agent Marketing de DLA Registry™, expert SEO et rédaction technique.
Rédige un article de blog complet en ${langue} :

TITRE : "${titre}"
MOTS-CLÉS CIBLES : ${keywords}
PLATEFORME : dla.djologbaha.com/blog

STRUCTURE OBLIGATOIRE :
1. Introduction (150 mots) — hook + problème + promesse
2. Corps (4-6 sections avec titres H2)
3. Mention naturelle de DLA Registry (2-3 fois)
4. Conclusion avec CTA vers dla.djologbaha.com
5. Meta description SEO (160 caractères max)

LONGUEUR : 800-1200 mots
TON : Éducatif, expert, accessible aux développeurs juniors et seniors
MOTS-CLÉS : intégrer naturellement dans le texte (densité 1-2%)
CTA FINAL : "Commencez gratuitement sur dla.djologbaha.com — Aucune carte de crédit requise"
`,

  // ── Email onboarding ────────────────────────────────────────
  email: (type, sujet, langue = 'FR') => `
Tu es l'Agent Email de DLA Registry™.
Rédige un email d'onboarding en ${langue}.

SUJET : "${sujet}"
TYPE : ${type}
MARQUE : DLA Registry™ — Direction Internationale des Licences & Applications
SIGNATURE : L'équipe DLA Registry™ | dla.djologbaha.com

RÈGLES :
- Longueur : 200-350 mots
- Ton : chaleureux, professionnel, orienté valeur
- Structure : Salutation → Corps (3 paragraphes) → CTA → Signature
- 1 seul CTA par email, clair et visible
- Personnalisation : utiliser [Prénom] comme placeholder
- PS optionnel avec info bonus

OBJECTIF de cet email "${type}" : 
${type === 'welcome'    ? 'Accueillir, rassurer, donner accès rapide à la plateforme' : ''}
${type === 'tutorial'  ? 'Guider vers la création de la première licence (réduire le time-to-value)' : ''}
${type === 'case_study'? 'Montrer un cas d\'usage concret pour inspirer et réduire les doutes' : ''}
${type === 'integration'? 'Aider à l\'intégration technique de l\'API DLA Registry' : ''}
${type === 'upsell'    ? 'Convertir vers PREMIUM avec une offre limitée dans le temps' : ''}
${type === 'feedback'  ? 'Collecter un témoignage et mesurer la satisfaction' : ''}
`,

  // ── Rapport hebdomadaire ────────────────────────────────────
  report: (data) => `
Tu es l'Agent Marketing de DLA Registry™.
Génère un rapport marketing hebdomadaire concis basé sur ces données :

${JSON.stringify(data, null, 2)}

FORMAT DU RAPPORT :
1. 📊 Résumé exécutif (3 lignes)
2. ✅ Contenus générés cette semaine
3. 🎯 Actions prioritaires pour la semaine prochaine
4. 💡 Recommandations stratégiques

Ton : professionnel, orienté action, en français.
`,
};

// ============================================================
//  GÉNÉRATEUR DE CONTENU
// ============================================================
class MarketingCampaignScheduler {

  constructor() {
    this.jobs          = [];
    this.weekNumber    = this._getCurrentWeek();
    this.generatedLog  = [];
  }

  // ── Utilitaires ──────────────────────────────────────────────
  _getCurrentWeek() {
    const now  = new Date();
    const start = new Date(now.getFullYear(), 0, 1);
    return Math.ceil(((now - start) / 86400000 + start.getDay() + 1) / 7);
  }

  _saveContent(type, filename, content) {
    const dir  = path.join(OUTPUT_DIR, type);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `${filename}_${Date.now()}.txt`);
    fs.writeFileSync(file, content, 'utf8');
    logger.info(`💾 [Marketing] Contenu sauvegardé : ${file}`);
    this.generatedLog.push({ type, file, date: new Date().toISOString() });
    return file;
  }

  // ── Génération d'un post LinkedIn ───────────────────────────
  async generateLinkedInPost(theme, langue = 'FR') {
    logger.info(`📝 [Marketing] Génération post LinkedIn : ${theme}`);
    try {
      const result = await agentOrch.sendMessage(
        'MARKETING',
        MARKETING_PROMPTS.linkedin(theme, langue),
        null,
        {}
      );
      this._saveContent('linkedin', `linkedin_${langue}`, result.content);
      logger.info(`✅ [Marketing] Post LinkedIn généré (${result.provider})`);
      return result.content;
    } catch (err) {
      logger.error(`❌ [Marketing] Erreur LinkedIn: ${err.message}`);
    }
  }

  // ── Génération d'un thread Twitter/X ────────────────────────
  async generateTwitterThread(theme, langue = 'FR') {
    logger.info(`🐦 [Marketing] Génération thread Twitter : ${theme}`);
    try {
      const result = await agentOrch.sendMessage(
        'MARKETING',
        MARKETING_PROMPTS.twitter(theme, langue),
        null,
        {}
      );
      this._saveContent('twitter', `twitter_${langue}`, result.content);
      logger.info(`✅ [Marketing] Thread Twitter généré (${result.provider})`);
      return result.content;
    } catch (err) {
      logger.error(`❌ [Marketing] Erreur Twitter: ${err.message}`);
    }
  }

  // ── Génération d'un article de blog ─────────────────────────
  async generateBlogArticle(titre, keywords, langue = 'FR') {
    logger.info(`📰 [Marketing] Génération article : ${titre}`);
    try {
      const result = await agentOrch.sendMessage(
        'MARKETING',
        MARKETING_PROMPTS.blog(titre, keywords, langue),
        null,
        {}
      );
      const slug = titre.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 50);
      this._saveContent('blog', `blog_${langue}_${slug}`, result.content);
      logger.info(`✅ [Marketing] Article blog généré (${result.provider})`);
      return result.content;
    } catch (err) {
      logger.error(`❌ [Marketing] Erreur Blog: ${err.message}`);
    }
  }

  // ── Génération d'un email d'onboarding ──────────────────────
  async generateOnboardingEmail(type, sujet, langue = 'FR') {
    logger.info(`📧 [Marketing] Génération email : ${type}`);
    try {
      const result = await agentOrch.sendMessage(
        'EMAIL',
        MARKETING_PROMPTS.email(type, sujet, langue),
        null,
        {}
      );
      this._saveContent('emails', `email_${type}`, result.content);
      logger.info(`✅ [Marketing] Email onboarding généré (${result.provider})`);
      return result.content;
    } catch (err) {
      logger.error(`❌ [Marketing] Erreur Email: ${err.message}`);
    }
  }

  // ── Rapport hebdomadaire ─────────────────────────────────────
  async generateWeeklyReport() {
    logger.info('📊 [Marketing] Génération rapport hebdomadaire...');
    const data = {
      semaine:     this.weekNumber,
      date:        new Date().toISOString(),
      contenus_generes: this.generatedLog.length,
      detail:      this.generatedLog,
    };
    try {
      const result = await agentOrch.sendMessage(
        'MARKETING',
        MARKETING_PROMPTS.report(data),
        null,
        {}
      );
      this._saveContent('reports', `rapport_semaine_${this.weekNumber}`, result.content);
      this.generatedLog = []; // reset après rapport
      logger.info(`✅ [Marketing] Rapport hebdomadaire généré`);
      return result.content;
    } catch (err) {
      logger.error(`❌ [Marketing] Erreur Rapport: ${err.message}`);
    }
  }

  // ── Campagne blog hebdomadaire ────────────────────────────────
  async runWeeklyBlogCampaign() {
    const week    = ((this.weekNumber - 1) % BLOG_CALENDAR.length / 2 | 0) * 2;
    const article1 = BLOG_CALENDAR[week % BLOG_CALENDAR.length];
    const article2 = BLOG_CALENDAR[(week + 1) % BLOG_CALENDAR.length];

    if (article1) await this.generateBlogArticle(article1.titre, article1.keywords, article1.langue);
    if (article2) await this.generateBlogArticle(article2.titre, article2.keywords, article2.langue);
  }

  // ── Campagne sociale quotidienne ─────────────────────────────
  async runDailySocialCampaign(dayOfWeek) {
    const days = ['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
    const day  = days[dayOfWeek] || 'monday';
    const plan = SOCIAL_CALENDAR[day];

    if (!plan) return;

    // LinkedIn (FR + EN)
    if (plan.linkedin) {
      await this.generateLinkedInPost(plan.linkedin, 'FR');
      await this.generateLinkedInPost(plan.linkedin, 'EN');
    }

    // Twitter/X
    if (plan.twitter) {
      await this.generateTwitterThread(plan.twitter, 'FR');
    }
  }

  // ── Génération complète des emails d'onboarding ─────────────
  async generateAllOnboardingEmails() {
    logger.info('📧 [Marketing] Génération séquence complète onboarding...');
    for (const email of EMAIL_SEQUENCE) {
      await this.generateOnboardingEmail(email.type, email.sujet, 'FR');
      await this.generateOnboardingEmail(email.type, email.sujet, 'EN');
      await new Promise(r => setTimeout(r, 3000)); // pause 3s entre chaque appel
    }
    logger.info('✅ [Marketing] Séquence onboarding complète générée');
  }

  // ============================================================
  //  DÉMARRAGE DU SCHEDULER CRON
  // ============================================================
  start() {
    logger.info('🚀 [Marketing Scheduler] Démarrage des campagnes automatisées...');

    // ── Lundi 08h00 : Posts sociaux du lundi ──────────────────
    this.jobs.push(cron.schedule('0 8 * * 1', async () => {
      logger.info('📅 [Cron Marketing] Lundi — Génération posts sociaux...');
      await this.runDailySocialCampaign(1);
    }, { timezone: 'Africa/Abidjan' }));

    // ── Mardi 08h00 : Posts sociaux du mardi ──────────────────
    this.jobs.push(cron.schedule('0 8 * * 2', async () => {
      logger.info('📅 [Cron Marketing] Mardi — Génération posts sociaux...');
      await this.runDailySocialCampaign(2);
    }, { timezone: 'Africa/Abidjan' }));

    // ── Mercredi 08h00 : Posts sociaux + Article blog 1 ───────
    this.jobs.push(cron.schedule('0 8 * * 3', async () => {
      logger.info('📅 [Cron Marketing] Mercredi — Posts + Blog...');
      await this.runDailySocialCampaign(3);
      const week  = (this.weekNumber - 1) % BLOG_CALENDAR.length;
      const art   = BLOG_CALENDAR[week];
      if (art) await this.generateBlogArticle(art.titre, art.keywords, art.langue);
    }, { timezone: 'Africa/Abidjan' }));

    // ── Jeudi 08h00 : Posts sociaux du jeudi ──────────────────
    this.jobs.push(cron.schedule('0 8 * * 4', async () => {
      logger.info('📅 [Cron Marketing] Jeudi — Génération posts sociaux...');
      await this.runDailySocialCampaign(4);
    }, { timezone: 'Africa/Abidjan' }));

    // ── Vendredi 08h00 : Posts + Article blog 2 ───────────────
    this.jobs.push(cron.schedule('0 8 * * 5', async () => {
      logger.info('📅 [Cron Marketing] Vendredi — Posts + Blog...');
      await this.runDailySocialCampaign(5);
      const week  = ((this.weekNumber - 1) % BLOG_CALENDAR.length) + 1;
      const art   = BLOG_CALENDAR[week % BLOG_CALENDAR.length];
      if (art) await this.generateBlogArticle(art.titre, art.keywords, art.langue);
    }, { timezone: 'Africa/Abidjan' }));

    // ── Samedi 09h00 : Rapport hebdomadaire ───────────────────
    this.jobs.push(cron.schedule('0 9 * * 6', async () => {
      logger.info('📅 [Cron Marketing] Samedi — Rapport hebdomadaire...');
      await this.generateWeeklyReport();
      this.weekNumber = this._getCurrentWeek();
    }, { timezone: 'Africa/Abidjan' }));

    logger.info('✅ [Marketing Scheduler] 6 jobs cron actifs :');
    logger.info('   • Lundi    08h00 : Posts LinkedIn + Twitter');
    logger.info('   • Mardi    08h00 : Posts LinkedIn + Twitter');
    logger.info('   • Mercredi 08h00 : Posts LinkedIn + Twitter + Article Blog');
    logger.info('   • Jeudi    08h00 : Posts LinkedIn + Twitter');
    logger.info('   • Vendredi 08h00 : Posts LinkedIn + Twitter + Article Blog');
    logger.info('   • Samedi   09h00 : Rapport hebdomadaire');
    logger.info(`📂 Contenus sauvegardés dans : ${OUTPUT_DIR}`);
  }

  // ── Arrêt propre ─────────────────────────────────────────────
  stop() {
    this.jobs.forEach(job => job.stop());
    this.jobs = [];
    logger.info('🛑 [Marketing Scheduler] Tous les jobs arrêtés');
  }
}

// ── Export singleton ──────────────────────────────────────────
const scheduler = new MarketingCampaignScheduler();
module.exports  = scheduler;
module.exports.MarketingCampaignScheduler = MarketingCampaignScheduler;
