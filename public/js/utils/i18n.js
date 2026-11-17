/* =====================================================================
   utils/i18n.js — traductions français / arabe
   t('Bonjour') renvoie le texte en arabe si la langue choisie est l'arabe.
   ===================================================================== */
import { S } from '../state.js';

const AR = {
  Fonctionnalités: 'الميزات',
  'Comment ça marche': 'كيف يعمل',
  Sécurité: 'الأمان',
  'À propos': 'من نحن',
  Contact: 'اتصل بنا',
  Connexion: 'تسجيل الدخول',
  'Créer un compte': 'إنشاء حساب',
  'Tableau de bord': 'لوحة القيادة',
  'Coffre-fort': 'الخزنة الرقمية',
  'Rendez-vous': 'المواعيد',
  'Profil & historique': 'الملف والسجل الطبي',
  'Partages & consentement': 'المشاركة والموافقة',
  Rappels: 'التذكيرات',
  Paramètres: 'الإعدادات',
  Déconnexion: 'تسجيل الخروج',
  Patients: 'المرضى',
  Agenda: 'الأجندة',
  'Mon espace': 'فضائي',
  'Mon cabinet': 'عيادتي',
  Compte: 'الحساب',
  Bonjour: 'مرحبًا',
  'Prochain rendez-vous': 'الموعد القادم',
  'Rappels du jour': 'تذكيرات اليوم',
  'Documents récents': 'المستندات الأخيرة',
  'Importer un document': 'استيراد مستند',
  'Prendre rendez-vous': 'حجز موعد',
  'Médecins autorisés': 'الأطباء المأذون لهم',
  'Voir tout': 'عرض الكل',
  Partager: 'مشاركة',
  'Mon historique': 'سجلّي الطبي',
  Documents: 'المستندات',
  'RDV à venir': 'مواعيد قادمة',
  'Rappels actifs': 'تذكيرات مفعّلة',
  "Vos documents ne sont partagés qu'avec votre accord.": 'لا تتم مشاركة مستنداتك إلا بموافقتك.',
  'Rechercher un document, un médecin…': 'ابحث عن مستند أو طبيب…',
  'Rechercher un patient…': 'ابحث عن مريض…',
  "Votre santé du jour en un coup d'œil.": 'صحتك اليوم في لمحة.',
  Confirmé: 'مؤكَّد',
  'En attente': 'قيد الانتظار',
  'Ajouter au calendrier': 'إضافة إلى التقويم',
  Détails: 'التفاصيل',
  'Votre dossier médical, enfin au même endroit.': 'ملفك الطبي، أخيرًا في مكان واحد.',
  hero_sub: 'يجمع MediLink تحاليلك وصور الأشعة والوصفات الطبية ومواعيدك، ويتيح لك اختيار الأطباء الذين يمكنهم الاطلاع عليها.',
  'Créer mon compte patient': 'إنشاء حسابي كمريض',
  'Je suis médecin': 'أنا طبيب',
  'Données protégées': 'بيانات محمية',
  'Partage avec votre accord': 'مشاركة بموافقتك',
  'Français & العربية': 'العربية والفرنسية',
  'Plateforme de suivi médical partagé': 'منصة للمتابعة الطبية المشتركة',
  'Accès rapides': 'وصول سريع',
  'Mes médecins': 'أطبائي',
  Gérer: 'إدارة',
  Accès: 'الوصول',
  'documents partagés': 'مستندات مشتركة'
};
export const t = (k) =>
  S.lang === 'ar' && AR[k]
    ? AR[k]
    : k === 'hero_sub'
      ? 'MediLink centralise vos analyses, radios, ordonnances et rendez-vous, et vous laisse décider quels médecins peuvent y accéder.'
      : k;
