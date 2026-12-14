// A4 · About you (step 1 of 3)
import { router } from 'expo-router';
import { useState } from 'react';

import { Button, Field, Screen, StepProgress, Text } from '@/components/ui';
import { onboardingDraft } from '@/lib/onboarding';

export default function About() {
  const [name, setName] = useState(onboardingDraft.name ?? '');
  const [village, setVillage] = useState(onboardingDraft.village ?? '');

  function next() {
    Object.assign(onboardingDraft, { name: name.trim(), village: village.trim() });
    router.push('/farm');
  }

  return (
    <Screen title="About you" footer={<Button style={{ flex: 1 }} title="Continue" disabled={!name.trim() || !village.trim()} onPress={next} />}>
      <StepProgress step={1} />
      <Text tone="muted">So buyers and neighbours know who is selling.</Text>
      <Field label="Full name" placeholder="Ramesh Patil" autoComplete="name" value={name} onChangeText={setName} hint="As written on your bank account" />
      <Field label="Village and taluka" placeholder="Sinnar, Nashik" value={village} onChangeText={setVillage} hint="We match you with buyers near you" />
      <Text variant="bodySmall" tone="muted">You can change these later in your profile.</Text>
    </Screen>
  );
}
