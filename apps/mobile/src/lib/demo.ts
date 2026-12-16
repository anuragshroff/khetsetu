/**
 * Demo sign-in hint for testers (no SMS yet). Shown only when both values are set in .env and must match the
 * API's OTP_DEMO_PHONES / OTP_DEMO_CODE. Leave them empty for real builds.
 */
const phone = (process.env.EXPO_PUBLIC_DEMO_PHONE ?? '').replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
const code = process.env.EXPO_PUBLIC_DEMO_CODE ?? '';

export const demoLogin = /^[6-9]\d{9}$/.test(phone) && /^\d{6}$/.test(code) ? { phone, code } : null;
