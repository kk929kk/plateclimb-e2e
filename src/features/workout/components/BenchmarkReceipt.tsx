// SPDX-License-Identifier: GPL-3.0-or-later
// PlateClimb E2E, 2026-12-19. Opt-in iOS Simulator fixture.
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

type Status = 'pending' | 'saved' | 'failed';

export function BenchmarkReceipt() {
  // Keep one synthetic key across retries on this screen. No workout data is sent.
  const [key] = useState(() => Date.now().toString(36) + '-' + Math.random().toString(36).slice(2));
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<Status>('pending');

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);

    async function send() {
      try {
        const result = await fetch('http://127.0.0.1:43121/receipts/' + key, {
          method: 'PUT',
          signal: controller.signal,
        });
        if (!result.ok || (await result.json()).saved !== true) {
          throw new Error('Missing receipt');
        }
        if (active) setStatus('saved');
      } catch {
        if (active) setStatus('failed');
      } finally {
        clearTimeout(timer);
      }
    }

    void send();
    return () => {
      active = false;
      controller.abort();
      clearTimeout(timer);
    };
  }, [key, attempt]);

  return (
    <View className="mx-4 mt-3 bg-surface border border-border rounded-xl p-4">
      <Text accessibilityLiveRegion="polite" className="text-text-primary font-semibold">
        {status === 'pending' && 'Saving test receipt…'}
        {status === 'saved' && 'Test receipt saved'}
        {status === 'failed' && 'Test receipt failed'}
      </Text>
      {status === 'failed' && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Retry receipt"
          className="mt-3 rounded-xl py-3 bg-indigo-600 items-center"
          onPress={() => {
            setStatus('pending');
            setAttempt((n) => n + 1);
          }}
        >
          <Text className="font-semibold text-white">Retry receipt</Text>
        </Pressable>
      )}
    </View>
  );
}
