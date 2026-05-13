// src/services/publishers/index.js
// DLA Registry — Publishers API (LinkedIn, Twitter/X, Email)
// Configurez les clés API dans .env pour activer chaque plateforme

const logger = require('../../utils/logger');

// ── LinkedIn Publisher ─────────────────────────────────────────────────────────
const linkedin = {
  async publish({ content, language }) {
    if (!process.env.LINKEDIN_ACCESS_TOKEN || !process.env.LINKEDIN_PERSON_URN) {
      logger.warn('[LinkedIn] Clés non configurées — diffusion simulée');
      return { simulated: true };
    }
    const res = await fetch('https://api.linkedin.com/v2/ugcPosts', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.LINKEDIN_ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
        'X-Restli-Protocol-Version': '2.0.0',
      },
      body: JSON.stringify({
        author: `urn:li:person:${process.env.LINKEDIN_PERSON_URN}`,
        lifecycleState: 'PUBLISHED',
        specificContent: {
          'com.linkedin.ugc.ShareContent': {
            shareCommentary: { text: content },
            shareMediaCategory: 'NONE',
          }
        },
        visibility: { 'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC' }
      })
    });
    if (!res.ok) throw new Error(`LinkedIn API: ${res.status}`);
    logger.info('[LinkedIn] Post publié avec succès');
    return await res.json();
  }
};

// ── Twitter/X Publisher ───────────────────────────────────────────────────────
const twitter = {
  async publish({ content }) {
    if (!process.env.TWITTER_BEARER_TOKEN || !process.env.TWITTER_API_KEY) {
      logger.warn('[Twitter/X] Clés non configurées — diffusion simulée');
      return { simulated: true };
    }

    // Limiter à 280 caractères pour Twitter
    const tweet = content.length > 280 ? content.substring(0, 277) + '...' : content;

    const res = await fetch('https://api.twitter.com/2/tweets', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.TWITTER_BEARER_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text: tweet })
    });
    if (!res.ok) throw new Error(`Twitter API: ${res.status}`);
    logger.info('[Twitter/X] Tweet publié avec succès');
    return await res.json();
  }
};

// ── Email Publisher (Nodemailer) ──────────────────────────────────────────────
const email = {
  async publish({ content, language }) {
    if (!process.env.SMTP_HOST || !process.env.SMTP_USER) {
      logger.warn('[Email] SMTP non configuré — diffusion simulée');
      return { simulated: true };
    }

    const nodemailer = require('nodemailer');
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      }
    });

    await transporter.sendMail({
      from: `"DLA Registry™" <${process.env.SMTP_USER}>`,
      to: process.env.MARKETING_EMAIL_LIST || process.env.SMTP_USER,
      subject: `🚀 DLA Registry — Actualité ${new Date().toLocaleDateString()}`,
      text: content,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #4F46E5, #7C3AED); padding: 24px; border-radius: 12px 12px 0 0;">
            <h1 style="color: white; margin: 0; font-size: 20px;">DLA Registry™</h1>
            <p style="color: #C4B5FD; margin: 4px 0 0;">Le Stripe des licences logicielles</p>
          </div>
          <div style="background: #F8FAFC; padding: 24px; border-radius: 0 0 12px 12px;">
            <p style="color: #1E293B; line-height: 1.7;">${content.replace(/\n/g, '<br>')}</p>
            <a href="https://dla.djologbaha.com" style="
              display: inline-block; background: #4F46E5; color: white;
              padding: 12px 24px; border-radius: 8px; text-decoration: none;
              font-weight: bold; margin-top: 16px;">
              Découvrir DLA Registry
            </a>
          </div>
        </div>
      `
    });

    logger.info('[Email] Campagne email envoyée');
    return { sent: true };
  }
};

// ── Facebook Publisher (via Graph API) ───────────────────────────────────────
const facebook = {
  async publish({ content }) {
    if (!process.env.FACEBOOK_PAGE_TOKEN || !process.env.FACEBOOK_PAGE_ID) {
      logger.warn('[Facebook] Clés non configurées — diffusion simulée');
      return { simulated: true };
    }
    const res = await fetch(
      `https://graph.facebook.com/${process.env.FACEBOOK_PAGE_ID}/feed`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: content,
          access_token: process.env.FACEBOOK_PAGE_TOKEN
        })
      }
    );
    if (!res.ok) throw new Error(`Facebook API: ${res.status}`);
    logger.info('[Facebook] Post publié avec succès');
    return await res.json();
  }
};

// ── Instagram Publisher (via Graph API) ──────────────────────────────────────
const instagram = {
  async publish({ content }) {
    // Instagram nécessite une image — log seulement pour l'instant
    logger.warn('[Instagram] Diffusion texte non supportée sans image — simulation');
    return { simulated: true, note: 'Instagram nécessite une image ou vidéo' };
  }
};

module.exports = { linkedin, twitter, email, facebook, instagram };
