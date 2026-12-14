import { getLocales } from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

/** Farmer app ships in English, Marathi, Hindi, Bengali (Design guidelines · Localisation). */
export const languages = [
  { code: 'en', label: 'English' },
  { code: 'mr', label: 'मराठी' },
  { code: 'hi', label: 'हिंदी' },
  { code: 'bn', label: 'বাংলা' },
] as const;

const resources = {
  en: { translation: { greeting: 'Namaste, {{name}}', securedIncome: 'Secured income this season', buyersNeed: 'Buyers need your crops', seeAll: 'See all', seeOffer: 'See offer', takeHome: 'You take home for {{kg}} kg', tabs: { home: 'Home', harvests: 'Harvests', offers: 'Offers', orders: 'Orders' } } },
  mr: { translation: { greeting: 'नमस्कार, {{name}}', securedIncome: 'या हंगामातील निश्चित उत्पन्न', buyersNeed: 'खरेदीदारांना तुमचे पीक हवे आहे', seeAll: 'सर्व पहा', seeOffer: 'ऑफर पहा', takeHome: '{{kg}} kg साठी तुमच्या हाती', tabs: { home: 'मुख्य', harvests: 'कापणी', offers: 'ऑफर', orders: 'ऑर्डर' } } },
  hi: { translation: { greeting: 'नमस्ते, {{name}}', securedIncome: 'इस सीज़न की पक्की आय', buyersNeed: 'खरीदारों को आपकी फ़सल चाहिए', seeAll: 'सभी देखें', seeOffer: 'ऑफ़र देखें', takeHome: '{{kg}} kg के लिए आपके हाथ में', tabs: { home: 'होम', harvests: 'फ़सल', offers: 'ऑफ़र', orders: 'ऑर्डर' } } },
  bn: { translation: { greeting: 'নমস্কার, {{name}}', securedIncome: 'এই মরসুমের নিশ্চিত আয়', buyersNeed: 'ক্রেতারা আপনার ফসল চান', seeAll: 'সব দেখুন', seeOffer: 'অফার দেখুন', takeHome: '{{kg}} kg-এর জন্য আপনার হাতে', tabs: { home: 'হোম', harvests: 'ফসল', offers: 'অফার', orders: 'অর্ডার' } } },
};

const device = getLocales()[0]?.languageCode ?? 'en';

i18n.use(initReactI18next).init({
  resources,
  lng: device in resources ? device : 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

export default i18n;
