import { createContext, useContext, useState } from 'react';

const TRANSLATIONS = {
  en: {
    // Navigation & Common
    nav_about: 'About Us',
    nav_services: 'Services',
    nav_teams: 'Teams',
    nav_portfolio: 'Portfolio',
    nav_admin: 'Admin Panel',
    nav_contact: 'Contact',
    nav_pay: 'Client Portal & Pay',
    nav_start: 'Start a Project',

    // Hero
    hero_badge: 'Enterprise Software, AI, Game, AutoCAD & FinTech Studio',
    hero_h1_pre: 'Engineering',
    hero_h1_highlight: 'High-Impact Digital Systems',
    hero_h1_post: 'for Ambitious Brands.',
    hero_desc:
      'CodePulse Studio is a full-spectrum technology partner delivering custom Web and Mobile applications, Unreal Engine games, precision AutoCAD engineering, autonomous AI Agents, Python automation, and low-latency Trading Bots.',
    hero_cta_start: 'Start Your Project',
    hero_cta_explore: 'Explore Services',
    hero_cta_pay: 'Pay & Track Proposal',
    hero_cta_admin: 'Admin Panel',

    // Sections
    about_badge: 'About CodePulse Studio',
    about_title: 'A Multi-Disciplinary Technology Partner Built for Scale and Precision.',
    services_badge: 'Our Core Services',
    services_title: 'Comprehensive IT & Engineering',
    services_highlight: 'Capabilities',
    portfolio_badge: 'Selected Portfolio',
    portfolio_title: 'Proven Solutions Across Industries',
    team_badge: 'Leadership & Engineering Teams',
    team_title: 'Meet the Experts Behind',
    portals_badge: 'Role-Based Operations Platform',
    portals_title: 'Four Dedicated Role-Based Admin Panels',
    contact_badge: 'Direct Consultation Desk',
    contact_title: 'Partner With CodePulse Studio',
    contact_send: 'Send Project Inquiry',

    // Client Portal & Payment
    portal_title: 'Client Proposal, Invoice & Bank Payment Portal',
    portal_subtitle:
      'Check your approved quotation from our Project Manager, pay auto-generated milestone/project invoices via bank transfer, or download delivered source files.',
    portal_lookup_btn: 'Check My Records',
    portal_bank_title: 'Official Studio Bank Details',
    portal_direct_pay: 'Make Direct Website Payment',

    // Admin Common & Tabs
    admin_workspace_menu: 'Workspace Menu',
    admin_switch_panel: 'Switch Admin Panel',
    admin_my_photo: 'My Photo',
    admin_refresh: 'Refresh',
    admin_site: 'Site',
    admin_signout: 'Sign Out',
    tab_board: 'Sprint Kanban',
    tab_projects: 'Assigned Projects',
    tab_deliverables: 'Source Files',
    tab_instructions: 'Instructions & Messages',
    tab_photos: 'Team & Photos',
    tab_pm_projects: 'Project Deals',
    tab_pm_leads: 'Client Inquiries',
    tab_pm_tasks: 'Assigned Sprint Tasks',
    tab_pm_invoices: 'Invoices & Payments',
    tab_cf_overview: 'Command Overview',
    tab_cf_delivery: 'Assign Devs & Deals',
    tab_cf_portfolio: 'Portfolio CMS',
    tab_cf_services: 'Services CMS',
    tab_cf_team: 'Team & Roles',
    tab_owner_analytics: 'Executive Analytics',
    tab_owner_quotes: 'Quotes & Assign Devs',
    tab_owner_oversight: 'Oversight & Reviews',

    // Login
    login_back: 'Back to CodePulse Studio Website',
    login_title: 'CodePulse Studio Command Gateway',
    login_subtitle:
      'Role-based authentication routes each executive, manager, and developer to their dedicated suite',
    login_signin: 'Sign In',
    login_btn: 'Access Command Panel',
  },
  fr: {
    // Navigation & Common
    nav_about: 'À propos',
    nav_services: 'Services',
    nav_teams: 'Équipes',
    nav_portfolio: 'Portfolio',
    nav_admin: 'Espace Admin',
    nav_contact: 'Contact',
    nav_pay: 'Portail Client & Paiement',
    nav_start: 'Lancer un Projet',

    // Hero
    hero_badge: 'Studio Entreprise Logiciel, IA, Jeu, AutoCAD & FinTech',
    hero_h1_pre: 'Conception de',
    hero_h1_highlight: 'Systèmes Numériques à Fort Impact',
    hero_h1_post: 'pour Marques Ambitieuses.',
    hero_desc:
      'CodePulse Studio est un partenaire technologique complet offrant des applications Web et Mobiles sur mesure, des jeux Unreal Engine, de l’ingénierie AutoCAD, des Agents IA autonomes, de l’automatisation Python et des Bots de Trading.',
    hero_cta_start: 'Démarrer votre Projet',
    hero_cta_explore: 'Explorer les Services',
    hero_cta_pay: 'Payer & Suivre Devis',
    hero_cta_admin: 'Panneau Admin',

    // Sections
    about_badge: 'À propos de CodePulse Studio',
    about_title: 'Un Partenaire Technologique Pluridisciplinaire Conçu pour la Performance.',
    services_badge: 'Nos Services Clés',
    services_title: 'Capacités IT & Ingénierie',
    services_highlight: 'Complètes',
    portfolio_badge: 'Portfolio Sélectionné',
    portfolio_title: 'Solutions Éprouvées Multi-Secteurs',
    team_badge: 'Direction & Équipes d’Ingénierie',
    team_title: 'Rencontrez les Experts de',
    portals_badge: 'Plateforme Opérationnelle par Rôle',
    portals_title: 'Quatre Panneaux Admin Dédiés par Rôle',
    contact_badge: 'Bureau de Consultation Directe',
    contact_title: 'Collaborez avec CodePulse Studio',
    contact_send: 'Envoyer la Demande',

    // Client Portal & Payment
    portal_title: 'Portail Client : Devis, Factures & Paiement Bancaire',
    portal_subtitle:
      'Consultez votre devis validé par le Chef de Projet, réglez vos factures par virement bancaire ou téléchargez vos fichiers sources livrés.',
    portal_lookup_btn: 'Vérifier mes Dossiers',
    portal_bank_title: 'Coordonnées Bancaires Officielles du Studio',
    portal_direct_pay: 'Effectuer un Paiement Direct',

    // Admin Common & Tabs
    admin_workspace_menu: 'Menu de Travail',
    admin_switch_panel: 'Changer de Panneau',
    admin_my_photo: 'Ma Photo',
    admin_refresh: 'Actualiser',
    admin_site: 'Site',
    admin_signout: 'Déconnexion',
    tab_board: 'Kanban Sprint',
    tab_projects: 'Projets Assignés',
    tab_deliverables: 'Fichiers Sources',
    tab_instructions: 'Instructions & Messages',
    tab_photos: 'Équipe & Photos',
    tab_pm_projects: 'Contrats & Projets',
    tab_pm_leads: 'Demandes Clients',
    tab_pm_tasks: 'Tâches Assignées',
    tab_pm_invoices: 'Factures & Paiements',
    tab_cf_overview: 'Vue Exécutive',
    tab_cf_delivery: 'Assigner Devs & Contrats',
    tab_cf_portfolio: 'CMS Portfolio',
    tab_cf_services: 'CMS Services',
    tab_cf_team: 'Équipe & Rôles',
    tab_owner_analytics: 'Analytique Exécutive',
    tab_owner_quotes: 'Devis & Assignation Devs',
    tab_owner_oversight: 'Supervision & Revues',

    // Login
    login_back: 'Retour au site CodePulse Studio',
    login_title: 'Portail de Commande CodePulse Studio',
    login_subtitle:
      'L’authentification par rôle dirige chaque dirigeant, chef de projet et développeur vers son espace dédié',
    login_signin: 'Connexion',
    login_btn: 'Accéder au Panneau',
  },
};

const LanguageContext = createContext({
  lang: 'en',
  setLang: () => {},
  toggleLang: () => {},
  t: (k) => k,
});

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    const saved = localStorage.getItem('codepulse_lang');
    return saved === 'fr' ? 'fr' : 'en';
  });

  const setLang = (next) => {
    const val = next === 'fr' ? 'fr' : 'en';
    setLangState(val);
    localStorage.setItem('codepulse_lang', val);
  };

  const toggleLang = () => setLang(lang === 'en' ? 'fr' : 'en');

  const t = (key, fallback) => TRANSLATIONS[lang]?.[key] || TRANSLATIONS.en[key] || fallback || key;

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLang() {
  return useContext(LanguageContext);
}
