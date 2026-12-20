export type HomeHeroSlide = {
  exam: string;
  tag: string;
  heading: string;
  highlight: string;
  sub: string;
  cta: string;
  ctaLink: string;
  secondaryCta: string;
  secondaryCtaLink: string;
  pill: string;
};

export type HomeHeroStat = {
  val: string;
  label: string;
};

export type HomeTopper = {
  name: string;
  rank: string;
  college: string;
  avatar: string;
  color: string;
};

export type HomeHeroContent = {
  slides: HomeHeroSlide[];
  examPills: string[];
  mobileExamPills: string[];
  stats: HomeHeroStat[];
  toppers: HomeTopper[];
  mobileToppers: HomeTopper[];
  toppersTitle: string;
  toppersYear: string;
  prepareForLabel: string;
  counsellingLabel: string;
  counsellingLink: string;
};

export type HomeStatCard = {
  num: number;
  suffix: string;
  label: string;
  icon: string;
  color: string;
  bg: string;
  border: string;
  isDecimal?: boolean;
};

export type HomeCoursesHeader = {
  eyebrow: string;
  title: string;
  subtitle: string;
  mobileEyebrow: string;
  mobileTitle: string;
  seeAllLabel: string;
  seeAllLink: string;
};

export type HomeTestimonial = {
  name: string;
  rank: string;
  college: string;
  year: string;
  avatar: string;
  photo?: string;
  color: string;
  quote: string;
  stars: number;
};

export type HomeRankBadge = {
  label: string;
  count: string;
  bg: string;
  color: string;
  icon: string;
};

export type HomeTestimonialsContent = {
  eyebrow: string;
  titleLine1: string;
  titleLine2: string;
  subtitle: string;
  badges: HomeRankBadge[];
  testimonials: HomeTestimonial[];
  statsBar: string[];
};

export type HomeFaqItem = {
  q: string;
  a: string;
};

export type HomeFaqContent = {
  eyebrow: string;
  title: string;
  subtitle: string;
  items: HomeFaqItem[];
  promoBadge: string;
  promoTitle: string;
  promoText: string;
  promoPoints: HomeFaqPromoPoint[];
  promoButtonLabel: string;
  promoButtonLink: string;
  ctaIcon: string;
  ctaTitle: string;
  ctaText: string;
  primaryLabel: string;
  primaryLink: string;
  secondaryLabel: string;
  secondaryLink: string;
};

export type HomePredictorContent = {
  bannerTitle: string;
  bannerFeatures: string[];
  bannerCtaLabel: string;
  bannerCtaLink: string;
  eyebrow: string;
  title: string;
  description: string;
  features: string[];
  ctaLabel: string;
  ctaLink: string;
  cardIcon: string;
  cardTitle: string;
  cardBadge: string;
  rankLabel: string;
  rankPlaceholder: string;
  categoryLabel: string;
  categories: string[];
  cardButtonLabel: string;
  cardButtonLink: string;
  footnote: string;
};

export type AdmissionEnrollment = {
  name: string;
  city: string;
  time: string;
  program: string;
};

export type AdmissionRecentStudent = AdmissionEnrollment & {
  avatar: string;
  color: string;
};

export type AdmissionStep = {
  num: string;
  title: string;
  desc: string;
  icon: string;
};

export type AdmissionTrustPoint = {
  icon: string;
  title: string;
  desc: string;
};

export type AdmissionTopper = {
  name: string;
  air: string;
  college: string;
  avatar: string;
  color: string;
};

export type AdmissionTestimonial = AdmissionTopper & {
  year: string;
  quote: string;
  stars: number;
};

export type AdmissionScholarshipSlab = {
  marks: string;
  discount: string;
  bg: string;
  color: string;
  badge: string;
};

export type AdmissionResource = {
  icon: string;
  title: string;
  desc: string;
  cta: string;
  href: string;
  color: string;
  bg: string;
};

export type AdmissionFaq = {
  q: string;
  a: string;
};

export type AdmissionOption = {
  value: string;
  label: string;
};

export type AdmissionContent = {
  enrollments: AdmissionEnrollment[];
  recentStudents: AdmissionRecentStudent[];
  hero: {
    eyebrow: string;
    title: string;
    highlight: string;
    descriptionPrefix: string;
    descriptionSuffix: string;
    badges: string[];
    primaryCta: string;
    primaryHref: string;
    secondaryCta: string;
    secondaryHref: string;
    cardTitle: string;
    cardBadge: string;
    cardButton: string;
    cardButtonHref: string;
  };
  urgencyText: string;
  batchSection: {
    eyebrow: string;
    title: string;
    subtitle: string;
  };
  processSection: {
    eyebrow: string;
    title: string;
    subtitle: string;
    steps: AdmissionStep[];
  };
  formSection: {
    eyebrow: string;
    title: string;
    subtitle: string;
    successTitle: string;
    successText: string;
    submitLabel: string;
    submittingLabel: string;
    directCallText: string;
    responseText: string;
    programOptions: AdmissionOption[];
    classOptions: AdmissionOption[];
  };
  trustSection: {
    title: string;
    subtitle: string;
    points: AdmissionTrustPoint[];
    toppersTitle: string;
    toppers: AdmissionTopper[];
    ratingStars: string;
    ratingScore: string;
    ratingText: string;
    callLabel: string;
    callHref: string;
    note: string;
  };
  testimonialsSection: {
    eyebrow: string;
    title: string;
    subtitle: string;
    testimonials: AdmissionTestimonial[];
  };
  scholarship: {
    enabled: boolean;
    date: string;
    eyebrow: string;
    title: string;
    highlight: string;
    subtitle: string;
    note: string;
    slabsTitle: string;
    slabs: AdmissionScholarshipSlab[];
    cardIcon: string;
    cardTitle: string;
    cardText: string;
    cardPoints: string[];
    primaryLabel: string;
    primaryHref: string;
    secondaryLabel: string;
    secondaryHref: string;
    footnote: string;
  };
  freeResources: {
    eyebrow: string;
    title: string;
    subtitle: string;
    items: AdmissionResource[];
  };
  faq: {
    eyebrow: string;
    title: string;
    subtitle: string;
    items: AdmissionFaq[];
    bottomText: string;
    primaryLabel: string;
    primaryHref: string;
    secondaryLabel: string;
    secondaryHref: string;
  };
  finalCta: {
    eyebrow: string;
    title: string;
    subtitle: string;
    primaryLabel: string;
    primaryHref: string;
    secondaryLabel: string;
    secondaryHref: string;
    note: string;
  };
  stickyBar: {
    callLabel: string;
    callHref: string;
    whatsappLabel: string;
    whatsappHref: string;
  };
};

export type SiteLink = {
  label: string;
  href: string;
  icon?: string;
  color?: string;
  children?: SiteLink[];
};

export type SiteSocial = {
  label: string;
  href: string;
  icon: string;
  color: string;
  bg: string;
};

export type SitePageBanner = {
  key: string;
  enabled: boolean;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
};

export type SiteSettings = {
  logoSrc: string;
  logoAlt: string;
  phone: string;
  whatsapp: string;
  desktopNav: SiteLink[];
  mobileMenu: SiteLink[];
  mobileBottomNav: SiteLink[];
  desktopCtas: SiteLink[];
  mobilePredictorLabel: string;
  mobilePredictorHref: string;
  footerDescription: string;
  footerMobileDescription: string;
  footerCopyright: string;
  footerCoursesTitle: string;
  footerExamsTitle: string;
  footerQuickLinksTitle: string;
  footerCourses: SiteLink[];
  footerExams: SiteLink[];
  footerQuickLinks: SiteLink[];
  socials: SiteSocial[];
  pageBanners: SitePageBanner[];
};

export type HomeBanner = {
  src: string;
  alt: string;
  href: string;
};

export type HomeSectionHeader = {
  eyebrow: string;
  title: string;
  subtitle: string;
  linkLabel: string;
  linkHref: string;
};

export type HomeFaqPromoPoint = {
  icon: string;
  title: string;
  desc: string;
};

export type HomeContent = {
  site: SiteSettings;
  admission: AdmissionContent;
  banners: HomeBanner[];
  facultyStrip: HomeSectionHeader;
  examsHeader: HomeSectionHeader;
  blogsHeader: HomeSectionHeader;
  hero: HomeHeroContent;
  stats: HomeStatCard[];
  courses: HomeCoursesHeader;
  testimonials: HomeTestimonialsContent;
  faq: HomeFaqContent;
  predictor: HomePredictorContent;
};

export const defaultHomeContent: HomeContent = {
  site: {
    logoSrc: '/logo.png',
    logoAlt: 'CLATians',
    phone: '8507700177',
    whatsapp: '918507700177',
    desktopNav: [
      { label: 'Home', href: '/' },
      {
        label: 'Courses',
        href: '/courses',
        children: [
          { label: '🏫 Offline Course', href: '/courses?cat=offline' },
          { label: '💻 Online Course', href: '/courses?cat=online' },
          { label: '🎯 Mentorship', href: '/courses?cat=mentorship' },
          { label: '📝 Mock Tests', href: '/courses?cat=mock' },
        ],
      },
      {
        label: 'Exams',
        href: '/exams/clat',
        children: [
          { label: '🏛️ CLAT', href: '/exams/clat' },
          { label: '⚖️ AILET', href: '/exams/ailet' },
          { label: '📍 MH-CET Law', href: '/exams/mh-cet-law' },
          { label: '🎓 CUET', href: '/exams/cuet' },
          { label: '🎖️ AIL-LET', href: '/exams/ail-let' },
          { label: '🌐 LSAT India', href: '/exams/lsat' },
        ],
      },
      { label: 'Admission', href: '/admission' },
      { label: 'The CLATians Journal', href: '/blogs' },
      { label: 'About', href: '/about' },
      { label: 'Contact', href: '/contact' },
    ],
    mobileMenu: [
      { label: 'Courses', href: '/courses', icon: '📚' },
      { label: 'Exams', href: '/exams/clat', icon: '🏛️' },
      { label: 'Admission', href: '/admission', icon: '🎓' },
      { label: 'The CLATians Journal', href: '/blogs', icon: '✍️' },
      { label: 'About', href: '/about', icon: '👥' },
      { label: 'Contact', href: '/contact', icon: '📞' },
    ],
    mobileBottomNav: [
      { label: 'Home', href: '/', icon: 'home', color: '#06b6d4' },
      { label: 'Courses', href: '/courses', icon: 'courses', color: '#8b5cf6' },
      { label: 'Exams', href: '/exams/clat', icon: 'exams', color: '#f59e0b' },
      { label: 'Admission', href: '/admission', icon: 'admission', color: '#f97316' },
      { label: 'More', href: '/about', icon: 'more', color: '#ec4899' },
    ],
    desktopCtas: [
      { label: 'College Predictor', href: '/college-predictor' },
      { label: 'Admission 2026', href: '/admission' },
    ],
    mobilePredictorLabel: '🔮 Predictor',
    mobilePredictorHref: '/college-predictor',
    footerDescription: 'Your trusted institute for CLAT, AILET, and all major law entrance exams. Expert guidance by NLU alumni and advocates.',
    footerMobileDescription: "India's #1 CLAT coaching — 1.25L+ students, 5000+ NLU selections since 2012.",
    footerCopyright: '© 2026 CLATians – All rights reserved.',
    footerCoursesTitle: 'Courses',
    footerExamsTitle: 'Exams',
    footerQuickLinksTitle: 'Quick Links',
    footerCourses: [
      { label: 'Offline Course', href: '/courses?cat=offline' },
      { label: 'Online Course', href: '/courses?cat=online' },
      { label: 'CLAT Navigator™', href: '/courses/clat-mentorship-program/clat-navigator' },
      { label: 'Mock Tests', href: '/courses?cat=mock' },
    ],
    footerExams: [
      { label: 'CLAT', href: '/exams/clat' },
      { label: 'AILET', href: '/exams/ailet' },
      { label: 'MH-CET Law', href: '/exams/mh-cet-law' },
      { label: 'CUET', href: '/exams/cuet' },
      { label: 'AIL-LET', href: '/exams/ail-let' },
      { label: 'LSAT', href: '/exams/lsat' },
    ],
    footerQuickLinks: [
      { label: 'About Us', href: '/about' },
      { label: 'Faculty', href: '/faculty' },
      { label: 'Admission', href: '/admission' },
      { label: 'The CLATians Journal', href: '/blogs' },
      { label: 'College Predictor', href: '/college-predictor' },
      { label: 'Privacy Policy', href: '/privacy-policy' },
    ],
    socials: [
      { label: 'Facebook', href: '#', icon: 'f', color: '#1877f2', bg: 'rgba(24,119,242,0.15)' },
      { label: 'YouTube', href: '#', icon: '▶', color: '#ff0000', bg: 'rgba(255,0,0,0.12)' },
      { label: 'Instagram', href: '#', icon: '📷', color: '#e1306c', bg: 'rgba(225,48,108,0.12)' },
      { label: 'LinkedIn', href: '#', icon: 'in', color: '#0a66c2', bg: 'rgba(10,102,194,0.15)' },
    ],
    pageBanners: [
      { key: 'about', enabled: false, eyebrow: 'About CLATians', title: 'Learn, Practice, Achieve', subtitle: 'Add a custom about page announcement or intro from admin.', ctaLabel: 'Explore Courses', ctaHref: '/courses' },
      { key: 'admission', enabled: false, eyebrow: 'Admission Open', title: 'Start your CLAT journey', subtitle: 'Add a custom admission message from admin.', ctaLabel: 'Call Now', ctaHref: 'tel:8507700177' },
      { key: 'contact', enabled: false, eyebrow: 'Contact CLATians', title: 'Speak to our counsellors', subtitle: 'Add contact page instructions or offer text from admin.', ctaLabel: 'WhatsApp Us', ctaHref: 'https://wa.me/918507700177' },
      { key: 'college-predictor', enabled: false, eyebrow: 'College Predictor', title: 'Check your NLU chances', subtitle: 'Add predictor page copy from admin.', ctaLabel: 'Try Now', ctaHref: '/college-predictor' },
      { key: 'blogs', enabled: false, eyebrow: 'CLATians Journal', title: 'Latest preparation insights', subtitle: 'Add blog page intro or announcement from admin.', ctaLabel: 'View Courses', ctaHref: '/courses' },
      { key: 'faculty', enabled: false, eyebrow: 'Faculty', title: 'Meet our mentors', subtitle: 'Add faculty page intro or announcement from admin.', ctaLabel: 'Get Counselling', ctaHref: '/admission' },
    ],
  },
  admission: {
    enrollments: [
      { name: 'Ankit', city: 'Patna', time: '2 hrs ago', program: 'Offline Batch' },
      { name: 'Priya', city: 'Delhi', time: '25 mins ago', program: 'Online Batch' },
      { name: 'Rohan', city: 'Lucknow', time: '1 hr ago', program: 'Mentorship' },
      { name: 'Sneha', city: 'Mumbai', time: '3 hrs ago', program: 'Offline Batch' },
      { name: 'Vikram', city: 'Jaipur', time: '45 mins ago', program: 'Mock Tests' },
      { name: 'Kavya', city: 'Ranchi', time: '2 hrs ago', program: 'Online Batch' },
      { name: 'Arjun', city: 'Varanasi', time: '4 hrs ago', program: 'Offline Batch' },
      { name: 'Ritika', city: 'Chandigarh', time: '30 mins ago', program: 'Mentorship' },
      { name: 'Dev', city: 'Bhopal', time: '1 hr 15 mins ago', program: 'Online Batch' },
      { name: 'Ananya', city: 'Kolkata', time: '50 mins ago', program: 'Mock Tests' },
    ],
    recentStudents: [
      { name: 'Rahul K.', city: 'Patna', program: 'Offline Batch', time: '10 min ago', avatar: 'RK', color: '#06b6d4' },
      { name: 'Simran P.', city: 'Delhi', program: 'Online Batch', time: '28 min ago', avatar: 'SP', color: '#8b5cf6' },
      { name: 'Aman S.', city: 'Lucknow', program: 'Mentorship', time: '1 hr ago', avatar: 'AS', color: '#f59e0b' },
      { name: 'Neha B.', city: 'Ranchi', program: 'Mock Tests', time: '2 hrs ago', avatar: 'NB', color: '#ec4899' },
    ],
    hero: {
      eyebrow: 'ADMISSIONS OPEN — 2026 BATCH',
      title: 'Secure Your NLU Seat.',
      highlight: 'Apply for CLATians 2026',
      descriptionPrefix: '⚡ Offline batch: Only 8 seats left.',
      descriptionSuffix: 'Online enrollment open. Join 5000+ NLU qualifiers.',
      badges: ['✅ 5000+ NLU Selections', '✅ 12+ Years', '✅ AIR 1 Multiple Times', '✅ EMI Available'],
      primaryCta: '📞 Call Now — 8507700177',
      primaryHref: 'tel:8507700177',
      secondaryCta: '💬 WhatsApp Us',
      secondaryHref: 'https://wa.me/918507700177',
      cardTitle: 'Recent Enrollments',
      cardBadge: 'LIVE',
      cardButton: 'Apply Now →',
      cardButtonHref: '#form',
    },
    urgencyText: '🔥 Offline Batch 2026 — 22 of 30 seats filled · Online Enrollment Open · Admissions Close Dec 31 · 📞 8507700177',
    batchSection: {
      eyebrow: 'CHOOSE YOUR BATCH',
      title: 'Available Batches — 2026 / 2027',
      subtitle: 'Real batches, real seats. Click any batch to view full details and enroll.',
    },
    processSection: {
      eyebrow: 'HOW TO APPLY',
      title: 'Simple 4-Step Admission Process',
      subtitle: 'From inquiry to enrollment — done in under 24 hours.',
      steps: [
        { num: '1', title: 'Call / Fill Form', desc: 'Call 8507700177 or fill the form below. Our counsellor responds within 2 hours.', icon: '📞' },
        { num: '2', title: 'Free Counselling', desc: 'Free 30-min session — expert assesses your level and recommends the right program.', icon: '🤝' },
        { num: '3', title: 'Select Program', desc: 'Choose Offline, Online, Mentorship, or Mock Tests based on your needs.', icon: '🎯' },
        { num: '4', title: 'Pay & Enroll', desc: 'Complete payment (EMI available). Access starts immediately after enrollment.', icon: '✅' },
      ],
    },
    formSection: {
      eyebrow: 'FREE COUNSELLING',
      title: 'Apply for CLATians 2026',
      subtitle: 'Fill your details — our counsellor will call within 2 hours. 100% free.',
      successTitle: 'Application Received!',
      successText: 'Our counsellor will call you within 2 hours. Thank you!',
      submitLabel: 'Get Free Counselling →',
      submittingLabel: 'Submitting…',
      directCallText: '📞 Or call directly:',
      responseText: 'Avg response time: < 2 hours',
      programOptions: [
        { value: 'offline', label: 'Offline Batch — ₹75,000' },
        { value: 'online', label: 'Online Batch — ₹45,000' },
        { value: 'mentorship', label: 'Mentorship — ₹1,20,000' },
        { value: 'mock', label: 'Mock Test Series — ₹8,999' },
      ],
      classOptions: [
        { value: '11', label: 'Class 11' },
        { value: '12', label: 'Class 12' },
        { value: 'dropper', label: 'Dropper / Repeat' },
        { value: 'graduate', label: 'Graduate' },
      ],
    },
    trustSection: {
      title: 'Why 1.25 Lakh Students Trust CLATians',
      subtitle: '12+ years of NLU selections. Proven results.',
      points: [
        { icon: '🏆', title: '5000+ NLU Selections', desc: 'Track record since 2012. Students from every batch cracked top NLUs.' },
        { icon: '👨‍🏫', title: 'NLU Alumni Faculty', desc: '20+ experts who are NLU graduates, advocates, and CLAT toppers themselves.' },
        { icon: '📝', title: '150+ Mock Tests', desc: 'Most comprehensive mock series with AI analytics and rank predictor.' },
        { icon: '🎯', title: 'Small Batches', desc: '30-seat offline limit ensures personal attention. Not just another number.' },
        { icon: '💰', title: 'EMI Available', desc: 'Flexible payment — fees never a barrier to quality education.' },
        { icon: '📱', title: 'App + Web Access', desc: 'Study anywhere via mobile app and web platform. 24/7 access.' },
      ],
      toppersTitle: 'Recent Toppers',
      toppers: [
        { name: 'Aman Deep', air: 'AIR 23', college: 'NLU Delhi', avatar: 'AD', color: '#6366f1' },
        { name: 'Priya S.', air: 'AIR 47', college: 'NALSAR', avatar: 'PS', color: '#ec4899' },
        { name: 'Rohan G.', air: 'AIR 12', college: 'NLU Delhi', avatar: 'RG', color: '#f59e0b' },
        { name: 'Kavya R.', air: 'AIR 34', college: 'NALSAR', avatar: 'KR', color: '#10b981' },
      ],
      ratingStars: '⭐⭐⭐⭐⭐',
      ratingScore: '4.9 / 5',
      ratingText: '2,400+ verified reviews',
      callLabel: '📞 Call us FREE — 8507700177',
      callHref: 'tel:8507700177',
      note: 'Mon–Sat · 9 AM–7 PM · No spam, guaranteed',
    },
    testimonialsSection: {
      eyebrow: 'STUDENT REVIEWS',
      title: 'Real Students, Real NLU Selections',
      subtitle: 'Their success is our greatest achievement.',
      testimonials: [
        { name: 'Aman Deep Singh', air: 'AIR 23', college: 'NLU Delhi', year: 'CLAT 2024', avatar: 'AD', color: '#6366f1', quote: "CLATians gave me the structure, mentors, and mock tests I needed. The legal reasoning coaching is absolutely unmatched. Couldn't have cracked NLU Delhi without this team.", stars: 5 },
        { name: 'Priya Sharma', air: 'AIR 47', college: 'NALSAR Hyderabad', year: 'CLAT 2024', avatar: 'PS', color: '#ec4899', quote: 'The online program was incredibly flexible. I got personalized mentorship while studying from home. Mock analytics helped me improve 40+ ranks in final weeks.', stars: 5 },
        { name: 'Vikram Mishra', air: 'AIR 156', college: 'GNLU Gandhinagar', year: 'CLAT 2024', avatar: 'VM', color: '#0056D2', quote: "I was a dropper who had failed CLAT twice. CLATians' personalized approach completely changed my strategy. Third attempt — AIR 156 and GNLU confirmed.", stars: 5 },
      ],
    },
    scholarship: {
      enabled: true,
      date: '2026-07-20T10:00:00',
      eyebrow: 'CSAT 2026 — SCHOLARSHIP TEST',
      title: 'Reward Your Merit with',
      highlight: 'Up to 100% Fee Waiver',
      subtitle: 'Appear for our Scholarship Test and get major discounts on your CLATians program fee.',
      note: 'Limited to first 200 students.',
      slabsTitle: '📊 Scholarship Slabs',
      slabs: [
        { marks: '49–50', discount: '100%', bg: '#fef3c7', color: '#92400e', badge: '🏆 Full Scholarship' },
        { marks: '46–48', discount: '70%', bg: '#E7EEFF', color: '#c95516', badge: '🥇 Gold' },
        { marks: '41–45', discount: '50%', bg: '#dbeafe', color: '#1d4ed8', badge: '🥈 Silver' },
        { marks: '36–40', discount: '40%', bg: '#ede9fe', color: '#6d28d9', badge: '🥉 Bronze' },
        { marks: '31–35', discount: '35%', bg: '#fce7f3', color: '#be185d', badge: '' },
        { marks: '26–30', discount: '30%', bg: '#ffedd5', color: '#c2410c', badge: '' },
        { marks: '21–25', discount: '25%', bg: '#f0fdf4', color: '#c95516', badge: '' },
        { marks: '16–20', discount: '20%', bg: '#f0f9ff', color: '#0369a1', badge: '' },
        { marks: 'Up to 15', discount: '15%', bg: '#fafafa', color: '#374151', badge: '' },
      ],
      cardIcon: '🎯',
      cardTitle: 'Register for CSAT 2026',
      cardText: '50 MCQ questions · 60 minutes · CLAT pattern (English, LR, GK, Legal Aptitude). Conducted at Patna centre.',
      cardPoints: ['Free to appear — no registration fee', 'Results declared within 48 hours', 'Scholarship valid for 2026–27 batch', 'Both Offline & Online students eligible'],
      primaryLabel: '📞 Call to Register — 8507700177',
      primaryHref: 'tel:8507700177',
      secondaryLabel: '💬 WhatsApp to Register',
      secondaryHref: 'https://wa.me/918507700177',
      footnote: 'Test Date: July 20, 2026 · Patna Centre',
    },
    freeResources: {
      eyebrow: 'FREE FOR EVERYONE',
      title: 'Boost Your Prep — Free',
      subtitle: 'No payment needed. Get these resources to kickstart your CLAT preparation today.',
      items: [
        { icon: '📚', title: 'Free CLAT Study Material', desc: 'Comprehensive notes covering all 5 sections of CLAT — English, GK, Legal, Logical & Quant. Updated for CLAT 2026.', cta: 'Download Free', href: 'https://wa.me/918507700177?text=I want free CLAT study material', color: '#6366f1', bg: '#eef2ff' },
        { icon: '📝', title: 'Free Mock Test', desc: 'Experience the real CLAT exam interface. Full 120-question mock with detailed solutions and rank predictor.', cta: 'Attempt Free Mock', href: 'https://wa.me/918507700177?text=I want to attempt a free mock test', color: '#0891b2', bg: '#e0f2fe' },
        { icon: '🤝', title: 'Free Strategy Session', desc: '1-on-1 session with our expert mentors. Get a personalised study plan based on your current level and target NLU.', cta: 'Book Free Session', href: 'https://wa.me/918507700177?text=I want a free strategy session', color: '#0056D2', bg: '#E7EEFF' },
      ],
    },
    faq: {
      eyebrow: 'FAQ',
      title: 'Got Questions? We Have Answers.',
      subtitle: 'Everything you need to know about admissions, programs and fees.',
      items: [
        { q: 'Is the Scholarship Test online or offline?', a: 'The CSAT 2026 test is conducted at our Patna centre (Boring Road). For outstation students, we also offer an online proctored mode. Call 8507700177 to confirm your preferred mode.' },
        { q: 'Is personal mentorship included in all programs?', a: 'Personal mentorship is a standard feature in our Offline Batch and Mentorship programs. Online Batch students get group doubt-clearing sessions. Our 1-on-1 Mentorship program includes unlimited 1-on-1 sessions.' },
        { q: 'Do you provide mock test analytics?', a: 'Yes! All enrolled students get access to our AI-powered analytics dashboard. It shows section-wise performance, time management analysis, rank prediction, and personalized improvement suggestions.' },
        { q: 'Is EMI available for fees?', a: 'Yes, EMI options are available for all programs. You can pay in 3–12 monthly instalments. Call us to discuss your preferred EMI plan. Zero-cost EMI available on select payment methods.' },
        { q: 'What if I am from outside Patna?', a: 'Our Online Batch is designed for students across India. For Offline Batch, we have hostel tie-ups near our Patna centre. Many students from Bihar, Jharkhand, UP, and Delhi study with us.' },
        { q: 'Can I switch from Online to Offline mid-session?', a: 'Yes, subject to seat availability. Any fee difference will need to be paid. Contact our admissions team at 8507700177 to initiate the switch.' },
      ],
      bottomText: 'Still have questions? Talk to our counsellors directly.',
      primaryLabel: '📞 Call 8507700177',
      primaryHref: 'tel:8507700177',
      secondaryLabel: '💬 WhatsApp Us',
      secondaryHref: 'https://wa.me/918507700177',
    },
    finalCta: {
      eyebrow: '🔥 Only 8 offline seats remaining',
      title: 'Ready to Join CLATians 2026?',
      subtitle: 'Offline batch fills up every year. Secure your seat today — call us or fill the form above.',
      primaryLabel: '📞 Call Now — 8507700177',
      primaryHref: 'tel:8507700177',
      secondaryLabel: '📋 Fill Application Form',
      secondaryHref: '#form',
      note: 'No commitment required · Free counselling session · EMI available',
    },
    stickyBar: {
      callLabel: '📞 Call Now',
      callHref: 'tel:8507700177',
      whatsappLabel: '💬 WhatsApp',
      whatsappHref: 'https://wa.me/918507700177',
    },
  },
  banners: [
    { src: '/hero1.png', alt: 'A.K. Singh — Director, IEE CLATians', href: '/faculty/ak-singh' },
    { src: '/hero4.png', alt: 'Personalized CLAT Mentorship Programs', href: '/mentorship-programs' },
    { src: '/hero3.png', alt: 'Become & Excel as CLATians with guidance by expert mentors', href: '/courses' },
    { src: '/hero2.png', alt: 'Why CLATians? Leading CLAT preparation institute', href: '/about' },
  ],
  facultyStrip: {
    eyebrow: '',
    title: 'Your CLAT Preparation is guided by them.',
    subtitle: 'Experienced NLU mentors, senior advocates, and subject specialists backing every step of your journey.',
    linkLabel: 'Meet Our Faculty',
    linkHref: '/faculty',
  },
  examsHeader: {
    eyebrow: '',
    title: 'Choose your exam',
    subtitle: 'Pick a law entrance exam and see how CLATians prepares you for it.',
    linkLabel: 'View all exams →',
    linkHref: '/exams/clat',
  },
  blogsHeader: {
    eyebrow: 'The CLATians Journal',
    title: 'Read, learn & stay exam-ready',
    subtitle: '',
    linkLabel: 'View all →',
    linkHref: '/blogs',
  },
  hero: {
    slides: [
      {
        exam: 'CLAT 2026',
        tag: '🏛️ Gateway to Top NLUs',
        heading: 'Crack CLAT with',
        highlight: 'Expert Coaching',
        sub: 'Your gateway to top National Law Universities. Join thousands of successful CLATians who secured their dream college.',
        cta: 'Start Preparation',
        ctaLink: '#courses',
        secondaryCta: 'View Demo Class',
        secondaryCtaLink: '#demo',
        pill: 'CLAT 2026',
      },
      {
        exam: 'AILET',
        tag: '⚖️ NLU Delhi Preparation',
        heading: 'Crack AILET with',
        highlight: 'Focused Mentorship',
        sub: "Your path to NLU Delhi — one of India's most prestigious law schools. Expert guidance from NLU Alumni.",
        cta: 'Start Preparation',
        ctaLink: '#courses',
        secondaryCta: 'View Demo Class',
        secondaryCtaLink: '#demo',
        pill: 'AILET',
      },
      {
        exam: 'MH-CET Law',
        tag: '📍 Maharashtra Law Colleges',
        heading: 'Ace MH-CET with',
        highlight: 'Proven Strategies',
        sub: 'Top law colleges in Maharashtra are within your reach. Our MH-CET specialists ensure comprehensive preparation.',
        cta: 'Start Preparation',
        ctaLink: '#courses',
        secondaryCta: 'View Demo Class',
        secondaryCtaLink: '#demo',
        pill: 'MH-CET',
      },
      {
        exam: 'CUET 2026',
        tag: '🎓 Top University Entrance',
        heading: 'Prepare for CUET with',
        highlight: 'Complete Guidance',
        sub: 'Gateway to top central universities across India. Comprehensive CUET Law preparation designed for success.',
        cta: 'Start Preparation',
        ctaLink: '#courses',
        secondaryCta: 'View Demo Class',
        secondaryCtaLink: '#demo',
        pill: 'CUET',
      },
    ],
    examPills: ['CLAT', 'AILET', 'MH-CET Law', 'CUET', 'AIL-LET', 'LSAT'],
    mobileExamPills: ['CLAT', 'AILET', 'MH-CET', 'CUET', 'AIL-LET', 'LSAT'],
    stats: [
      { val: '15,000+', label: 'Students' },
      { val: '1000+', label: 'NLU Selections' },
      { val: '15+', label: 'Years Experience' },
      { val: '25+', label: 'Expert Faculty' },
    ],
    toppers: [
      { name: 'Aman Deep Singh', rank: 'AIR 23', college: 'NLU Delhi', avatar: 'AD', color: '#6366f1' },
      { name: 'Priya Sharma', rank: 'AIR 47', college: 'NALSAR', avatar: 'PS', color: '#ec4899' },
      { name: 'Rohan Gupta', rank: 'AIR 12', college: 'NLU Delhi (AILET)', avatar: 'RG', color: '#f59e0b' },
      { name: 'Kavya Reddy', rank: 'AIR 34', college: 'NALSAR', avatar: 'KR', color: '#f97316' },
    ],
    mobileToppers: [
      { name: 'Aman Deep', rank: 'AIR 23', college: 'NLU Delhi', avatar: 'AD', color: '#6366f1' },
      { name: 'Priya Sharma', rank: 'AIR 47', college: 'NALSAR', avatar: 'PS', color: '#ec4899' },
      { name: 'Rohan Gupta', rank: 'AIR 12', college: 'NLU Delhi', avatar: 'RG', color: '#f59e0b' },
      { name: 'Kavya Reddy', rank: 'AIR 34', college: 'NALSAR', avatar: 'KR', color: '#f97316' },
    ],
    toppersTitle: '🏆 Recent Toppers',
    toppersYear: 'CLAT 2024',
    prepareForLabel: 'Prepare For',
    counsellingLabel: 'Get Free Counselling',
    counsellingLink: '/admission',
  },
  stats: [
    {
      num: 15000,
      suffix: '+',
      label: 'Success Stories',
      icon: '🏆',
      color: '#2563eb',
      bg: 'linear-gradient(135deg,#eff6ff,#dbeafe)',
      border: '#bfdbfe',
    },
    {
      num: 23,
      suffix: ' NLUs',
      label: 'Top NLU Access',
      icon: '🏛️',
      color: '#ea580c',
      bg: 'linear-gradient(135deg,#fff7ed,#fed7aa)',
      border: '#fdba74',
    },
    {
      num: 25,
      suffix: '+',
      label: 'Expert Faculty',
      icon: '👨‍🏫',
      color: '#0056D2',
      bg: 'linear-gradient(135deg,#fff7ed,#ffd4ba)',
      border: '#fdba74',
    },
    {
      num: 4.9,
      suffix: '/5',
      label: 'Student Trust',
      icon: '⭐',
      color: '#ca8a04',
      bg: 'linear-gradient(135deg,#fefce8,#fef08a)',
      border: '#fde047',
      isDecimal: true,
    },
  ],
  courses: {
    eyebrow: 'OUR PROGRAMS',
    title: 'Courses for Every Aspirant',
    subtitle: 'Offline, Online, Mentorship, or Mock Tests — find the right program for your CLAT journey.',
    mobileEyebrow: 'Our Programs',
    mobileTitle: 'Courses for You',
    seeAllLabel: 'See All →',
    seeAllLink: '/courses',
  },
  testimonials: {
    eyebrow: 'Student Success',
    titleLine1: '15,000+ Students',
    titleLine2: 'Trust CLATians',
    subtitle: 'Real students, real NLU selections. Their success is our greatest achievement.',
    badges: [
      { label: 'AIR 1–50', count: '47 students', bg: '#fef3c7', color: '#92400e', icon: '🥇' },
      { label: 'AIR 51–100', count: '112 students', bg: '#E7EEFF', color: '#c95516', icon: '🥈' },
      { label: 'AIR 101–500', count: '389 students', bg: '#e0f2fe', color: '#0369a1', icon: '🥉' },
      { label: 'NLU Selections', count: '1,000+', bg: '#ede9fe', color: '#5b21b6', icon: '🏛️' },
    ],
    testimonials: [
      { name: 'Aman Deep Singh', rank: 'AIR 23', college: 'NLU Delhi', year: 'CLAT 2024', avatar: 'AD', photo: '/students/student-1.jpg', color: '#6366f1', quote: "CLATians gave me the structure, mentors, and mock tests I needed. A.K. Sir's teaching of legal reasoning is absolutely unmatched.", stars: 5 },
      { name: 'Priya Sharma', rank: 'AIR 47', college: 'NALSAR Hyderabad', year: 'CLAT 2024', avatar: 'PS', photo: '/students/student-4.jpg', color: '#ec4899', quote: 'The online program was incredibly flexible. I could study from home while still getting personalized mentorship. Mock test analytics helped me improve 40 ranks.', stars: 5 },
      { name: 'Rohan Gupta', rank: 'AIR 12', college: 'NLU Delhi', year: 'AILET 2024', avatar: 'RG', photo: '/students/student-1.jpg', color: '#f59e0b', quote: 'AILET preparation at CLATians is top-notch. The specialized legal reasoning classes and focused GK sessions made all the difference.', stars: 5 },
      { name: 'Sneha Patel', rank: 'AIR 89', college: 'NLIU Bhopal', year: 'CLAT 2024', avatar: 'SP', photo: '/students/student-4.jpg', color: '#14b8a6', quote: 'From a small town in Bihar to NLIU Bhopal — CLATians made my dream possible. The faculty is truly dedicated to every student.', stars: 5 },
      { name: 'Vikram Mishra', rank: 'AIR 156', college: 'GNLU Gandhinagar', year: 'CLAT 2024', avatar: 'VM', photo: '/students/student-1.jpg', color: '#0056D2', quote: "I was a dropper who had failed CLAT twice. CLATians' personalized approach completely changed my strategy. Third attempt — AIR 156.", stars: 5 },
      { name: 'Kavya Reddy', rank: 'AIR 34', college: 'NALSAR Hyderabad', year: 'CLAT 2025', avatar: 'KR', photo: '/students/student-4.jpg', color: '#f97316', quote: 'The study material quality is exceptional. 8 volumes covering every topic in depth. Combined with daily GK sessions, I scored 98/120 in current affairs.', stars: 5 },
      { name: 'Arjun Tiwari', rank: 'AIR 67', college: 'RMLNLU Lucknow', year: 'CLAT 2024', avatar: 'AT', photo: '/students/student-1.jpg', color: '#8b5cf6', quote: "Joined CLATians in Class 11. Two years of consistent preparation with A.K. Sir's guidance. Best decision of my life.", stars: 5 },
      { name: 'Riya Bose', rank: 'AIR 203', college: 'CNLU Patna', year: 'CLAT 2024', avatar: 'RB', photo: '/students/student-4.jpg', color: '#ef4444', quote: 'As a girl from a small family, fees were a concern. CLATians offered scholarship which made it possible. Extremely grateful for the support.', stars: 5 },
    ],
    statsBar: ['1000+ NLU Selections', '23+ NLUs Covered', '15+ Years Track Record'],
  },
  faq: {
    eyebrow: 'FAQ',
    title: 'Frequently Asked Questions',
    subtitle: 'Everything about CLAT preparation at CLATians.',
    items: [
      {
        q: 'What is the exam pattern for CLAT 2026?',
        a: 'CLAT 2026 is a 2-hour Computer Based Test (CBT) with 120 questions across five sections: English Language (22–26 Qs), Current Affairs & GK (28–32 Qs), Legal Reasoning (28–32 Qs), Logical Reasoning (22–26 Qs), and Quantitative Techniques (10–14 Qs). Each correct answer awards 1 mark; -0.25 for every wrong answer.',
      },
      {
        q: 'When is the CLAT 2026 exam scheduled?',
        a: 'CLAT 2026 is expected in December 2025. The official notification is typically released around August–September. CLATians keeps you updated with the latest dates and notifications.',
      },
      {
        q: 'What are the eligibility criteria for CLAT UG?',
        a: 'Candidates must have passed Class 12 or equivalent. General/OBC/NRI candidates need minimum 45% marks; SC/ST candidates need 40%. There is no upper age limit for the CLAT UG programme.',
      },
      {
        q: 'How many NLUs participate in CLAT?',
        a: 'Currently 23 National Law Universities participate in CLAT. This includes NLSIU Bangalore, NALSAR Hyderabad, NLIU Bhopal, WBNUJS Kolkata, NLU Jodhpur and many more — offering 2700+ UG seats combined.',
      },
      {
        q: 'Does CLATians provide mock tests for CLAT 2026?',
        a: 'Yes! CLATians offers 10, 20 and 40 full-length CLAT mock test bundles. Each test simulates the real exam with detailed solutions, section-wise analytics, all-India rank, and performance tracking.',
      },
      {
        q: 'Can I join CLATians if I am in Class 11?',
        a: "Absolutely! CLATians' Foundation batch (CLAT 2027) is designed for Class 11 students. Starting early gives you more time to build concepts, attempt more mocks, and secure a top NLU rank.",
      },
    ],
    promoBadge: 'Admissions Open',
    promoTitle: 'CLAT 2026 & 2027 batches are filling up',
    promoText: 'Everything you need to crack CLAT, under one roof.',
    promoPoints: [
      { icon: '🏫', title: 'Offline classes', desc: 'Daily sessions at our Patna centre' },
      { icon: '💻', title: 'Online live batches', desc: 'Live + recorded, learn from anywhere' },
      { icon: '📝', title: 'Full-length mock tests', desc: 'Detailed analysis after every test' },
      { icon: '🎯', title: 'Personal mentorship', desc: 'Guidance from A.K. Singh & team' },
    ],
    promoButtonLabel: 'Apply for admission →',
    promoButtonLink: '/admission',
    ctaIcon: '💬',
    ctaTitle: 'Still have questions?',
    ctaText: 'Free counselling for CLAT 2026 preparation.',
    primaryLabel: '📞 Call Now',
    primaryLink: 'tel:8507700177',
    secondaryLabel: '📝 Enroll Free',
    secondaryLink: '/admission',
  },
  predictor: {
    bannerTitle: 'Start your CLAT 2026 preparation today',
    bannerFeatures: [
      'Best for full-syllabus preparation',
      'Live & recorded online classes',
      'Curated by expert faculty',
    ],
    bannerCtaLabel: 'View All Courses →',
    bannerCtaLink: '/courses/offline',
    eyebrow: 'AI-Powered Tool',
    title: 'NLU College Predictor',
    description: 'Enter your expected CLAT rank and get instant admission chances across all 23 NLUs. Based on previous year cutoffs and category-wise seat data.',
    features: [
      'Predict chances for all 23 NLUs',
      'Category-wise seat availability',
      'Previous year cutoff analysis',
      'Updated with CLAT 2025 data',
    ],
    ctaLabel: '🔮 Try Predictor Free →',
    ctaLink: '/college-predictor',
    cardIcon: '🔮',
    cardTitle: 'College Predictor',
    cardBadge: 'AI-Powered',
    rankLabel: 'Expected CLAT Rank',
    rankPlaceholder: 'e.g. 500',
    categoryLabel: 'Category',
    categories: ['General', 'SC', 'ST', 'OBC', 'PWD'],
    cardButtonLabel: '🔍 Predict My College',
    cardButtonLink: '/college-predictor',
    footnote: 'Based on CLAT 2024 & 2025 cutoff data — 23 NLUs covered',
  },
};
