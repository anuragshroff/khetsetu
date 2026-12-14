// A6 · Payment details (step 3 of 3)
import { router } from 'expo-router';
import { useState } from 'react';

import { Note } from '@/components/money';
import { Button, Field, Screen, StepProgress, Text } from '@/components/ui';
import { authApi, farmerApi, type OnboardingPayload } from '@/lib/api';
import { notify } from '@/lib/dialog';
import { onboardingDraft } from '@/lib/onboarding';

const IFSC = /^[A-Z]{4}0[A-Z0-9]{6}$/;

export default function Payment() {
  const [holder, setHolder] = useState(onboardingDraft.account_holder ?? onboardingDraft.name ?? '');
  const [account, setAccount] = useState('');
  const [ifsc, setIfsc] = useState('');
  const [busy, setBusy] = useState(false);
  const digits = account.replace(/\D/g, '');
  const valid = holder.trim().length > 1 && digits.length >= 11 && digits.length <= 16 && IFSC.test(ifsc);

  async function finish() {
    setBusy(true);
    try {
      const body = { ...onboardingDraft, account_holder: holder.trim(), account_number: digits, ifsc } as OnboardingPayload;
      await farmerApi.onboard(body);
      await authApi.updateProfile({ name: body.name }).catch(() => undefined);
      router.replace('/home');
    } catch (e) {
      notify('Could not save your details', (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen title="Payment details" footer={<Button style={{ flex: 1 }} title={busy ? 'Saving…' : 'Finish setup'} disabled={!valid || busy} onPress={finish} />}>
      <StepProgress step={3} />
      <Text tone="muted">Where should we send your money?</Text>
      <Field label="Account holder name" value={holder} onChangeText={setHolder} hint="Must match the name on your passbook" />
      <Field
        label="Account number"
        keyboardType="number-pad"
        value={digits.replace(/(\d{4})(?=\d)/g, '$1 ')}
        onChangeText={setAccount}
        hint="11 to 16 digits"
      />
      <Field label="IFSC code" autoCapitalize="characters" maxLength={11} placeholder="SBIN0001234" value={ifsc} onChangeText={(t) => setIfsc(t.toUpperCase())} hint="Printed on your passbook and cheque book" />
      <Note>We send ₹1 to check this account. Your harvest money then arrives within 24 hours of each delivery.</Note>
    </Screen>
  );
}
