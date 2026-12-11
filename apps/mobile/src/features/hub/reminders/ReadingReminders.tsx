import { useState } from 'react';
import { Alert, Button, Platform, Text, View } from 'react-native';
import * as Notifications from 'expo-notifications';
import { getProfile } from '../hubApi';
import type { ReminderProps } from './types';

declare const process: { env: { EXPO_PUBLIC_EAS_PROJECT_ID?: string } };
export function ReadingReminders({ account, profile, onChange, color }: ReminderProps) {
  const [busy, setBusy] = useState(false);
  async function update(hour: number | null) {
    setBusy(true);
    try {
      let settings = null;
      if (hour !== null) {
        if (Platform.OS === 'android')
          await Notifications.setNotificationChannelAsync('reading-reminders', {
            name: 'Reading reminders',
            importance: Notifications.AndroidImportance.DEFAULT,
          });
        const permission = await Notifications.requestPermissionsAsync();
        if (!permission.granted) {
          Alert.alert(
            'Reading reminders are off',
            'You can allow notifications in device settings.',
          );
          return;
        }
        const projectId = process.env.EXPO_PUBLIC_EAS_PROJECT_ID;
        const { data: token } = await Notifications.getExpoPushTokenAsync(
          projectId ? { projectId } : undefined,
        );
        settings = { token, hour, zone: Intl.DateTimeFormat().resolvedOptions().timeZone };
      }
      onChange(await getProfile(account, undefined, undefined, { reminderSettings: settings }));
    } catch {
      Alert.alert(
        'Could not update reminders',
        'Check your connection and device push configuration.',
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <View style={{ gap: 8 }}>
      <Text style={{ color }}>
        Reading reminders ·{' '}
        {profile.reminderHour == null ? 'Off' : profile.reminderHour + ':00 local time'}
      </Text>
      <Text style={{ color }}>Choose a time for an unfinished read. At most once a day.</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {[9, 13, 18].map((hour) => (
          <Button
            key={hour}
            disabled={busy}
            title={hour + ':00'}
            onPress={() => void update(hour)}
          />
        ))}
        {profile.reminderHour != null && (
          <Button disabled={busy} title="Turn off" onPress={() => void update(null)} />
        )}
      </View>
    </View>
  );
}
