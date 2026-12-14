import type { OnboardingPayload } from './api';

/** In-memory draft shared by A4 → A5 → A6; sent to the API on "Finish setup". */
export const onboardingDraft: Partial<OnboardingPayload> = {};
