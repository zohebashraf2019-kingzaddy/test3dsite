// Site-wide settings for The Nexora Experience. Change links here.
export const SITE = {
  name: 'Nexora Digital LLC',
  shortName: 'Nexora Digital',
  domain: 'www.nexoradigital.live',
  homeUrl: 'https://www.nexoradigital.live',
  // Existing contact form on the main site.
  contactUrl: 'https://www.nexoradigital.live/contact',
  // Existing consultation booking (cal.com) linked from the main site.
  consultationUrl: 'https://cal.com/nexora-digital-fc5udn/15min',
  deliveredProjectsUrl: 'https://www.nexoradigital.live/delivered-projects',
  // Public origin used for share links / Pinterest pins. Update after Vercel deploy.
  publicOrigin: typeof window !== 'undefined' ? window.location.origin : 'https://www.nexoradigital.live',
  logoMark: '/brand/nexora-mark.png',
};

export const BRAND = {
  black: '#050505',
  navy: '#060B18',
  orange: '#FF5733',
  blue: '#176BFF',
  white: '#F5F5F5',
};

export const FILTERS: { id: string; label: string }[] = [
  { id: 'all', label: 'All Projects' },
  { id: 'restaurants-food', label: 'Restaurants & Food' },
  { id: 'beauty-wellness', label: 'Beauty & Wellness' },
  { id: 'automotive', label: 'Automotive' },
  { id: 'e-commerce', label: 'E-Commerce' },
  { id: 'construction', label: 'Construction' },
  { id: 'entertainment', label: 'Entertainment' },
  { id: 'professional-services', label: 'Professional Services' },
];
