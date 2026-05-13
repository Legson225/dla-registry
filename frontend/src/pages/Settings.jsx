// src/pages/Settings.jsx — DLA Registry v2.2.9
import { useState } from 'react';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import Layout from '../components/Common/Layout';
import api from '../services/api';

// ─── Composant section légale ─────────────────────────────────────────────────
function LegalSection({ title, children }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ borderBottom: '1px solid #1e293b', marginBottom: '4px' }}>
      <button
        onClick={() => setOpen(!open)}
        style={{
          width: '100%', display: 'flex', justifyContent: 'space-between',
          alignItems: 'center', background: 'transparent', border: 'none',
          color: 'white', padding: '16px 0', cursor: 'pointer', textAlign: 'left',
        }}
      >
        <span style={{ fontSize: '15px', fontWeight: '600' }}>{title}</span>
        <span style={{ color: '#475569', fontSize: '18px', transition: 'transform 0.2s', display: 'inline-block', transform: open ? 'rotate(180deg)' : 'none' }}>▼</span>
      </button>
      {open && (
        <div style={{ color: '#94a3b8', fontSize: '13.5px', lineHeight: '1.8', paddingBottom: '20px' }}>
          {children}
        </div>
      )}
    </div>
  );
}

function Article({ num, title, children }) {
  return (
    <div style={{ marginBottom: '20px' }}>
      <h4 style={{ color: '#6366f1', fontSize: '13px', margin: '0 0 8px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
        Article {num} — {title}
      </h4>
      <div style={{ color: '#94a3b8', fontSize: '13.5px', lineHeight: '1.8' }}>{children}</div>
    </div>
  );
}

// ─── Politique de confidentialité ─────────────────────────────────────────────
function PrivacyPolicy() {
  return (
    <div>
      <div style={{ background: '#0f172a', borderRadius: '10px', padding: '20px', marginBottom: '20px' }}>
        <p style={{ color: '#64748b', fontSize: '12px', margin: 0 }}>
          Dernière mise à jour : 1er mars 2026 · Langue officielle : Français
        </p>
      </div>

      <Article num="1" title="Responsable du traitement">
        <p>La présente Politique de confidentialité s'applique à la plateforme <strong style={{ color: 'white' }}>DLA Registry</strong>, propriété de <strong style={{ color: 'white' }}>DJOLOGBAHA™</strong>, entreprise individuelle domiciliée à Abidjan, Côte d'Ivoire.</p>
        <p style={{ marginTop: '8px' }}>L'application DLA Registry a été conçue et développée par <strong style={{ color: '#a78bfa' }}>DJEDJE VABA GERVAIS</strong>, développeur indépendant, pour le compte de DJOLOGBAHA™.</p>
        <p style={{ marginTop: '8px' }}>Contact DJOLOGBAHA™ : <span style={{ color: '#6366f1' }}>djolo@djologbaha.com</span></p>
        <p>Contact DLA Registry : <span style={{ color: '#6366f1' }}>dla@djologbaha.com</span></p>
      </Article>

      <Article num="2" title="Données collectées">
        <p>Dans le cadre de l'utilisation de DLA Registry, nous collectons les données suivantes :</p>
        <ul style={{ paddingLeft: '20px', marginTop: '8px' }}>
          <li><strong style={{ color: '#e2e8f0' }}>Données d'identification</strong> : prénom, nom, adresse e-mail, mot de passe chiffré (bcrypt).</li>
          <li><strong style={{ color: '#e2e8f0' }}>Données d'utilisation</strong> : licences créées, historique des validations, appels API, adresses IP.</li>
          <li><strong style={{ color: '#e2e8f0' }}>Données de paiement</strong> : traitées exclusivement par Stripe Inc. — nous ne stockons aucune donnée bancaire.</li>
          <li><strong style={{ color: '#e2e8f0' }}>Données techniques</strong> : logs serveur, tokens d'authentification (JWT), clés API.</li>
          <li><strong style={{ color: '#e2e8f0' }}>Conversations IA</strong> : les échanges avec nos Agents IA peuvent être conservés pour améliorer le service.</li>
        </ul>
      </Article>

      <Article num="3" title="Finalités du traitement">
        <p>Vos données sont traitées aux fins suivantes :</p>
        <ul style={{ paddingLeft: '20px', marginTop: '8px' }}>
          <li>Fourniture, maintenance et amélioration du service DLA Registry</li>
          <li>Gestion de votre compte et authentification sécurisée</li>
          <li>Traitement des paiements et émission des factures</li>
          <li>Envoi de notifications relatives à votre compte et vos licences</li>
          <li>Génération de rapports statistiques anonymisés</li>
          <li>Respect de nos obligations légales</li>
          <li>Prévention des fraudes et de l'utilisation abusive</li>
        </ul>
      </Article>

      <Article num="4" title="Base légale du traitement">
        <p>Le traitement de vos données repose sur les bases légales suivantes :</p>
        <ul style={{ paddingLeft: '20px', marginTop: '8px' }}>
          <li><strong style={{ color: '#e2e8f0' }}>Exécution du contrat</strong> : pour la fourniture du service et la gestion des licences</li>
          <li><strong style={{ color: '#e2e8f0' }}>Intérêt légitime</strong> : pour la sécurité, la prévention des fraudes et l'amélioration du service</li>
          <li><strong style={{ color: '#e2e8f0' }}>Obligation légale</strong> : pour la conservation des données comptables et fiscales</li>
          <li><strong style={{ color: '#e2e8f0' }}>Consentement</strong> : pour l'envoi de communications marketing (révocable à tout moment)</li>
        </ul>
      </Article>

      <Article num="5" title="Partage des données">
        <p>Nous ne vendons jamais vos données personnelles. Elles peuvent être partagées avec :</p>
        <ul style={{ paddingLeft: '20px', marginTop: '8px' }}>
          <li><strong style={{ color: '#e2e8f0' }}>Stripe Inc.</strong> (San Francisco, USA) — traitement des paiements par carte bancaire. <a href="https://stripe.com/privacy" target="_blank" rel="noreferrer" style={{ color: '#6366f1' }}>Politique Stripe</a></li>
          <li><strong style={{ color: '#f59e0b' }}>KKiaPay</strong> (Cotonou, Bénin) — traitement des paiements Mobile Money en Afrique de l'Ouest. <a href="https://kkiapay.me/privacy" target="_blank" rel="noreferrer" style={{ color: '#6366f1' }}>Politique KKiaPay</a></li>
          <li><strong style={{ color: '#e2e8f0' }}>Anthropic PBC</strong> (San Francisco, USA) — traitement des requêtes par les Agents IA. <a href="https://www.anthropic.com/privacy" target="_blank" rel="noreferrer" style={{ color: '#6366f1' }}>Politique Anthropic</a></li>
          <li><strong style={{ color: '#e2e8f0' }}>Autorités compétentes</strong> — uniquement sur réquisition légale</li>
        </ul>
        <p style={{ marginTop: '12px' }}>Tous nos sous-traitants sont soumis à des accords de traitement conformes aux réglementations applicables.</p>
      </Article>

      <Article num="6" title="Transferts internationaux">
        <p>Certains prestataires (Stripe, Anthropic) sont établis aux États-Unis. KKiaPay est établi au Bénin, Afrique de l'Ouest. Ces transferts sont encadrés par les clauses contractuelles types de la Commission Européenne et les mécanismes de protection équivalents reconnus par les juridictions ivoiriennes.</p>
      </Article>

      <Article num="7" title="Durée de conservation">
        <ul style={{ paddingLeft: '20px' }}>
          <li><strong style={{ color: '#e2e8f0' }}>Données de compte</strong> : durée de l'abonnement + 3 ans après la résiliation</li>
          <li><strong style={{ color: '#e2e8f0' }}>Données de paiement</strong> : 10 ans (obligation comptable)</li>
          <li><strong style={{ color: '#e2e8f0' }}>Logs techniques</strong> : 12 mois glissants</li>
          <li><strong style={{ color: '#e2e8f0' }}>Conversations IA</strong> : 6 mois, sauf opposition</li>
        </ul>
      </Article>

      <Article num="8" title="Vos droits">
        <p>Conformément à la législation applicable, vous disposez des droits suivants :</p>
        <ul style={{ paddingLeft: '20px', marginTop: '8px' }}>
          <li><strong style={{ color: '#e2e8f0' }}>Droit d'accès</strong> : obtenir une copie de vos données personnelles</li>
          <li><strong style={{ color: '#e2e8f0' }}>Droit de rectification</strong> : corriger des données inexactes ou incomplètes</li>
          <li><strong style={{ color: '#e2e8f0' }}>Droit à l'effacement</strong> : demander la suppression de vos données</li>
          <li><strong style={{ color: '#e2e8f0' }}>Droit à la portabilité</strong> : recevoir vos données dans un format structuré</li>
          <li><strong style={{ color: '#e2e8f0' }}>Droit d'opposition</strong> : s'opposer au traitement dans certains cas</li>
          <li><strong style={{ color: '#e2e8f0' }}>Droit à la limitation</strong> : restreindre le traitement dans certaines circonstances</li>
        </ul>
        <p style={{ marginTop: '12px' }}>Pour exercer ces droits, contactez DLA Registry à : <span style={{ color: '#6366f1' }}>dla@djologbaha.com</span></p>
      </Article>

      <Article num="9" title="Cookies et traceurs">
        <p>DLA Registry utilise des cookies techniques indispensables au fonctionnement du service (token JWT en mémoire, préférences de langue). Aucun cookie publicitaire ou de profilage n'est utilisé.</p>
      </Article>

      <Article num="10" title="Sécurité des données">
        <p>Nous mettons en œuvre les mesures de sécurité suivantes :</p>
        <ul style={{ paddingLeft: '20px', marginTop: '8px' }}>
          <li>Chiffrement des mots de passe par bcrypt (facteur de coût ≥ 12)</li>
          <li>Communication chiffrée HTTPS/TLS 1.3</li>
          <li>Authentification par JWT à durée limitée</li>
          <li>Journalisation des accès et des actions sensibles</li>
          <li>Isolation des Agents IA du système de gestion des données personnelles</li>
        </ul>
      </Article>

      <Article num="11" title="Modifications de la politique">
        <p>Toute modification substantielle sera notifiée par email au moins 15 jours avant son entrée en vigueur. La version en vigueur est consultable à tout moment dans les Paramètres de votre compte.</p>
      </Article>
    </div>
  );
}

// ─── Conditions Générales d'Utilisation ──────────────────────────────────────
function TermsOfService() {
  return (
    <div>
      <div style={{ background: '#0f172a', borderRadius: '10px', padding: '20px', marginBottom: '20px' }}>
        <p style={{ color: '#64748b', fontSize: '12px', margin: 0 }}>
          Dernière mise à jour : 1er mars 2026 · Version 2.2 · Applicable depuis la création du compte
        </p>
      </div>

      <Article num="1" title="Objet et acceptation">
        <p>Les présentes Conditions Générales d'Utilisation (CGU) régissent l'accès et l'utilisation de la plateforme <strong style={{ color: 'white' }}>DLA Registry</strong>, service de gestion de licences logicielles (License Management as a Service — LMaaS) édité par DJOLOGBAHA.</p>
        <p style={{ marginTop: '8px' }}>La création d'un compte vaut acceptation pleine et entière des présentes CGU. Si vous n'acceptez pas ces conditions, vous ne pouvez pas utiliser le service.</p>
      </Article>

      <Article num="2" title="Description du service">
        <p>DLA Registry est une plateforme SaaS permettant aux développeurs et éditeurs de logiciels de :</p>
        <ul style={{ paddingLeft: '20px', marginTop: '8px' }}>
          <li>Générer, distribuer et gérer des clés de licence logicielle</li>
          <li>Contrôler les activations et valider les licences via API</li>
          <li>Définir des plans tarifaires et des droits d'accès</li>
          <li>Interagir avec des Agents IA pour l'assistance et la gestion</li>
          <li>Accéder à une documentation API complète</li>
        </ul>
        <p style={{ marginTop: '8px' }}>Le service est fourni « en l'état » avec un objectif de disponibilité de 99,5% par mois.</p>
      </Article>

      <Article num="3" title="Plans et tarification">
        <p>DLA Registry propose les plans suivants, facturés mensuellement :</p>
        <ul style={{ paddingLeft: '20px', marginTop: '8px' }}>
          <li><strong style={{ color: '#64748b' }}>FREE</strong> : accès gratuit limité — 3 licences, 1 activation, 10 validations/jour</li>
          <li><strong style={{ color: '#6366f1' }}>PREMIUM</strong> : 29 €/mois — 50 licences, 5 activations, 100 validations/jour, support prioritaire</li>
          <li><strong style={{ color: '#f59e0b' }}>ENTERPRISE</strong> : 99 €/mois — licences illimitées, activations illimitées, 1 000 validations/jour, SLA garanti, support dédié</li>
          <li><strong style={{ color: '#d4a017' }}>LIFETIME</strong> : accès permanent sur devis</li>
        </ul>
        <p style={{ marginTop: '8px' }}>Les prix sont indiqués HT. La TVA applicable dépend de la juridiction de facturation. DJOLOGBAHA se réserve le droit de modifier les tarifs avec un préavis de 30 jours.</p>
      </Article>

      <Article num="4" title="Paiement et facturation">
        <p>DLA Registry propose deux modes de paiement sécurisés :</p>
        <ul style={{ paddingLeft: '20px', marginTop: '8px' }}>
          <li><strong style={{ color: 'white' }}>Stripe</strong> — paiements par carte bancaire (Visa, Mastercard, etc.) pour les utilisateurs internationaux. <a href="https://stripe.com/privacy" target="_blank" rel="noreferrer" style={{ color: '#6366f1' }}>Politique Stripe</a></li>
          <li><strong style={{ color: '#f59e0b' }}>KKiaPay</strong> — paiements Mobile Money (MTN Mobile Money, Moov Money, Wave, etc.) pour les utilisateurs d'Afrique de l'Ouest et du Centre. <a href="https://kkiapay.me" target="_blank" rel="noreferrer" style={{ color: '#6366f1' }}>kkiapay.me</a></li>
        </ul>
        <p style={{ marginTop: '8px' }}>En souscrivant à un plan payant, vous autorisez le prélèvement automatique mensuel via le moyen de paiement choisi. Les factures sont disponibles dans votre espace client.</p>
        <p style={{ marginTop: '8px' }}>En cas d'échec de paiement, votre abonnement est suspendu après 3 tentatives infructueuses dans les 7 jours suivant l'échéance.</p>
      </Article>

      <Article num="5" title="Remboursements">
        <p>Vous bénéficiez d'un droit de rétractation de <strong style={{ color: 'white' }}>14 jours</strong> à compter de la première souscription à un plan payant, conformément aux règles applicables au commerce électronique.</p>
        <p style={{ marginTop: '8px' }}>Hors délai de rétractation, les remboursements sont accordés à la discrétion de DJOLOGBAHA en cas de défaillance avérée du service. Aucun remboursement prorata n'est accordé pour résiliation anticipée.</p>
      </Article>

      <Article num="6" title="Obligations de l'utilisateur">
        <p>L'utilisateur s'engage à :</p>
        <ul style={{ paddingLeft: '20px', marginTop: '8px' }}>
          <li>Fournir des informations exactes et à les maintenir à jour</li>
          <li>Utiliser le service conformément à sa destination licite</li>
          <li>Ne pas partager ses identifiants et clés API</li>
          <li>Ne pas tenter de contourner les mécanismes de limitation</li>
          <li>Ne pas utiliser le service à des fins illicites, frauduleuses ou préjudiciables à des tiers</li>
          <li>Respecter les droits de propriété intellectuelle de DJOLOGBAHA et des tiers</li>
          <li>Signaler toute faille de sécurité découverte à dla@djologbaha.com</li>
        </ul>
      </Article>

      <Article num="7" title="Propriété intellectuelle">
        <p><strong style={{ color: 'white' }}>DJOLOGBAHA™</strong> détient l'intégralité des droits de propriété sur la plateforme DLA Registry, sa marque DJOLOGBAHA™ et sa documentation.</p>
        <p style={{ marginTop: '8px' }}>L'application DLA Registry a été conçue et développée par <strong style={{ color: '#a78bfa' }}>DJEDJE VABA GERVAIS</strong> pour le compte exclusif de DJOLOGBAHA™. Tous droits réservés.</p>
        <p style={{ marginTop: '8px' }}>La licence accordée à l'utilisateur est non exclusive, non transférable, limitée à l'usage personnel ou professionnel du service, et révocable en cas de violation des CGU.</p>
        <p style={{ marginTop: '8px' }}>Les données de licences que vous gérez restent votre propriété. Vous accordez à DJOLOGBAHA™ une licence limitée pour les traiter aux fins de fourniture du service.</p>
      </Article>

      <Article num="8" title="Agents IA — Conditions spécifiques">
        <p>DLA Registry intègre des Agents IA (Directeur, CTO, CFO, CSO, CMO) propulsés par l'API Anthropic Claude. Ces agents :</p>
        <ul style={{ paddingLeft: '20px', marginTop: '8px' }}>
          <li>Opèrent de manière autonome et leurs décisions peuvent être révisées par l'administrateur</li>
          <li>Ne remplacent pas un conseil juridique, financier ou technique professionnel</li>
          <li>Peuvent être temporairement suspendus par l'administrateur sans impact sur vos données</li>
          <li>Sont soumis aux conditions d'utilisation d'Anthropic PBC</li>
        </ul>
        <p style={{ marginTop: '8px' }}>DJOLOGBAHA décline toute responsabilité pour les décisions prises sur la base exclusive des recommandations des Agents IA.</p>
      </Article>

      <Article num="9" title="Limitation de responsabilité">
        <p>Dans les limites autorisées par la loi applicable, DJOLOGBAHA ne pourra être tenu responsable :</p>
        <ul style={{ paddingLeft: '20px', marginTop: '8px' }}>
          <li>Des interruptions de service inférieures au SLA garanti</li>
          <li>Des pertes de données résultant d'une utilisation incorrecte du service</li>
          <li>Des dommages indirects, consécutifs ou immatériels</li>
          <li>Des actes de tiers (pirates, prestataires)</li>
        </ul>
        <p style={{ marginTop: '8px' }}>La responsabilité totale de DJOLOGBAHA est limitée au montant payé par l'utilisateur au cours des 3 derniers mois.</p>
      </Article>

      <Article num="10" title="Suspension et résiliation">
        <p>DJOLOGBAHA se réserve le droit de suspendre ou résilier tout compte en cas de :</p>
        <ul style={{ paddingLeft: '20px', marginTop: '8px' }}>
          <li>Violation des présentes CGU</li>
          <li>Non-paiement après mise en demeure</li>
          <li>Usage frauduleux ou abusif de la plateforme</li>
          <li>Activités illégales ou préjudiciables</li>
        </ul>
        <p style={{ marginTop: '8px' }}>L'utilisateur peut résilier son compte à tout moment depuis les Paramètres. Les données sont conservées 30 jours après la résiliation, puis supprimées définitivement.</p>
      </Article>

      <Article num="11" title="Modifications des CGU">
        <p>DJOLOGBAHA peut modifier les présentes CGU à tout moment. Les modifications substantielles sont notifiées par email avec un préavis de 30 jours. La poursuite de l'utilisation du service après ce délai vaut acceptation des nouvelles conditions.</p>
      </Article>

      <Article num="12" title="Droit applicable et juridiction">
        <p>Les présentes CGU sont régies par le droit ivoirien. Tout litige relatif à leur interprétation ou exécution sera soumis, à défaut de résolution amiable, à la compétence exclusive des tribunaux compétents d'Abidjan, Côte d'Ivoire.</p>
        <p style={{ marginTop: '8px' }}>Pour les utilisateurs résidant dans l'Union Européenne, les dispositions obligatoires du droit de leur pays de résidence restent applicables.</p>
        <p style={{ marginTop: '12px', color: '#475569', fontSize: '12px' }}>
          DJOLOGBAHA™ · Propriétaire de DLA Registry · djolo@djologbaha.com — Abidjan, Côte d'Ivoire<br/>
          Contact DLA Registry : dla@djologbaha.com<br/>
          Développeur : DJEDJE VABA GERVAIS
        </p>
      </Article>
    </div>
  );
}

// ─── Page principale Settings ─────────────────────────────────────────────────
export default function Settings() {
  const { user } = useSelector(s => s.auth);
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState('profile');
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });
  const [message, setMessage] = useState('');

  const changePassword = async () => {
    try {
      await api.put('/auth/change-password', passwords);
      setMessage('✅ ' + t('settings.saved'));
      setPasswords({ currentPassword: '', newPassword: '' });
    } catch (e) {
      setMessage('❌ ' + (e.response?.data?.error?.message || t('common.error')));
    }
    setTimeout(() => setMessage(''), 4000);
  };

  const infoRows = [
    [t('auth.firstName'), user?.firstName],
    [t('auth.lastName'),  user?.lastName],
    [t('auth.email'),     user?.email],
    ['Rôle',              user?.role],
    [t('licenses.tier'),  t(`tiers.${user?.tier}`)],
  ];

  const tabs = [
    { key: 'profile',  icon: '👤', label: t('settings.profile') },
    { key: 'security', icon: '🔒', label: t('settings.security') },
    { key: 'legal',    icon: '⚖️', label: t('settings.legal') },
  ];

  return (
    <Layout>
      <div style={{ padding: '32px', maxWidth: '780px' }}>
        <h1 style={{ color: 'white', fontSize: '28px', margin: '0 0 28px', fontWeight: 'bold' }}>
          ⚙️ {t('settings.title')}
        </h1>

        {/* Onglets */}
        <div style={{ display: 'flex', gap: '4px', marginBottom: '28px', background: '#0f172a', borderRadius: '10px', padding: '4px', width: 'fit-content' }}>
          {tabs.map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              style={{
                padding: '8px 20px', borderRadius: '8px', border: 'none',
                cursor: 'pointer', fontSize: '14px', fontWeight: '500',
                background: activeTab === tab.key ? '#1e293b' : 'transparent',
                color: activeTab === tab.key ? 'white' : '#64748b',
                transition: 'all 0.15s',
              }}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>

        {/* ── Onglet Profil ── */}
        {activeTab === 'profile' && (
          <div style={{ background: '#1e293b', borderRadius: '12px', padding: '24px' }}>
            <h3 style={{ color: 'white', margin: '0 0 16px', fontSize: '16px' }}>
              👤 {t('settings.profile')}
            </h3>
            <div style={{ display: 'grid', gap: '4px' }}>
              {infoRows.map(([label, val]) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: '1px solid #0f172a' }}>
                  <span style={{ color: '#64748b', fontSize: '14px' }}>{label}</span>
                  <span style={{ color: 'white', fontWeight: '500', fontSize: '14px' }}>{val}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Onglet Sécurité ── */}
        {activeTab === 'security' && (
          <div style={{ background: '#1e293b', borderRadius: '12px', padding: '24px' }}>
            <h3 style={{ color: 'white', margin: '0 0 16px', fontSize: '16px' }}>
              🔒 {t('settings.security')}
            </h3>
            {message && (
              <div style={{ background: message.startsWith('✅') ? '#064e3b' : '#7f1d1d', color: 'white', padding: '10px 14px', borderRadius: '6px', marginBottom: '16px', fontSize: '14px' }}>
                {message}
              </div>
            )}
            <div style={{ marginBottom: '16px' }}>
              <label style={{ color: '#94a3b8', fontSize: '13px', display: 'block', marginBottom: '6px' }}>
                {t('settings.currentPassword')}
              </label>
              <input type="password" value={passwords.currentPassword}
                onChange={e => setPasswords({ ...passwords, currentPassword: e.target.value })}
                style={{ width: '100%', padding: '10px 12px', background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: 'white', boxSizing: 'border-box', outline: 'none' }} />
            </div>
            <div style={{ marginBottom: '20px' }}>
              <label style={{ color: '#94a3b8', fontSize: '13px', display: 'block', marginBottom: '6px' }}>
                {t('settings.newPassword')}
              </label>
              <input type="password" value={passwords.newPassword}
                onChange={e => setPasswords({ ...passwords, newPassword: e.target.value })}
                style={{ width: '100%', padding: '10px 12px', background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: 'white', boxSizing: 'border-box', outline: 'none' }} />
            </div>
            <button onClick={changePassword}
              disabled={!passwords.currentPassword || !passwords.newPassword}
              style={{ background: '#6366f1', color: 'white', border: 'none', borderRadius: '8px', padding: '10px 24px', cursor: 'pointer', fontWeight: '600', fontSize: '14px', opacity: (!passwords.currentPassword || !passwords.newPassword) ? 0.6 : 1 }}>
              {t('settings.changePassword')}
            </button>
          </div>
        )}

        {/* ── Onglet Légal ── */}
        {activeTab === 'legal' && (
          <div>
            {/* Bandeau info */}
            <div style={{ background: '#0f172a', border: '1px solid #334155', borderRadius: '12px', padding: '16px 20px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ fontSize: '24px' }}>⚖️</span>
              <div>
                <p style={{ color: 'white', margin: '0 0 2px', fontWeight: '600', fontSize: '15px' }}>Documents légaux de DLA Registry</p>
                <p style={{ color: '#64748b', margin: 0, fontSize: '13px' }}>DJOLOGBAHA™ · Propriétaire · djolo@djologbaha.com &nbsp;|&nbsp; DLA Registry · dla@djologbaha.com &nbsp;|&nbsp; Dev : DJEDJE VABA GERVAIS</p>
              </div>
            </div>

            {/* Politique de confidentialité */}
            <div style={{ background: '#1e293b', borderRadius: '12px', padding: '24px', marginBottom: '16px' }}>
              <LegalSection title={`🔐 ${t('settings.privacy')}`}>
                <PrivacyPolicy />
              </LegalSection>
            </div>

            {/* Conditions d'utilisation */}
            <div style={{ background: '#1e293b', borderRadius: '12px', padding: '24px' }}>
              <LegalSection title={`📋 ${t('settings.terms')}`}>
                <TermsOfService />
              </LegalSection>
            </div>

            <p style={{ color: '#475569', fontSize: '12px', marginTop: '16px', textAlign: 'center' }}>
              En utilisant DLA Registry, vous acceptez nos CGU et notre Politique de confidentialité.
            </p>
          </div>
        )}
      </div>
    </Layout>
  );
}
