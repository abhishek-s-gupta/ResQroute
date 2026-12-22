export type Locale = 'en' | 'hi';

export const translations: Record<Locale, Record<string, string>> = {
  en: {
    overview: 'Overview',
    incidents: 'Emergency Incidents',
    patients: 'Patients',
    hospitals: 'Hospital Network',
    ambulances: 'Ambulances',
    tracking: 'Live Tracking',
    reports: 'Reports & Timeline',
    settings: 'Settings',
    operationalStatus: 'OPERATIONAL • MUMBAI COMMAND',
    searchPlaceholder: 'Search incidents, hospitals, ambulances...',
    notifications: 'Notifications',
    noNotifications: 'No new alerts',
    critical: 'Critical',
    available: 'Available',
    stale: 'Stale',
    unknown: 'Unknown',
    pending: 'Pending',
  },
  hi: {
    overview: 'अवलोकन (Overview)',
    incidents: 'आपातकालीन घटनाएं',
    patients: 'मरीज़ (Patients)',
    hospitals: 'अस्पताल नेटवर्क',
    ambulances: 'एम्बुलेंस',
    tracking: 'लाइव ट्रैकिंग',
    reports: 'रिपोर्ट और समयरेखा',
    settings: 'सेटिंग्स',
    operationalStatus: 'सक्रिय • मुंबई कमांड',
    searchPlaceholder: 'घटनाएं, अस्पताल, एम्बुलेंस खोजें...',
    notifications: 'सूचनाएं',
    noNotifications: 'कोई नई सूचना नहीं',
    critical: 'गंभीर',
    available: 'उपलब्ध',
    stale: 'पुराना डेटा',
    unknown: 'अज्ञात',
    pending: 'लंबित',
  },
};

export function t(locale: Locale, key: string): string {
  return translations[locale]?.[key] || translations.en[key] || key;
}
