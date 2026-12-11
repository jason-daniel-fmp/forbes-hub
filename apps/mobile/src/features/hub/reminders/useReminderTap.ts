import { useEffect, useRef } from 'react';
import * as Notifications from 'expo-notifications';
import { getProfile, type Profile } from '../hubApi';

export function useReminderTap(account: string, onOpen: (profile: Profile) => void) {
  const response = Notifications.useLastNotificationResponse();
  const handled = useRef('');
  const callback = useRef(onOpen);
  callback.current = onOpen;
  const key = response?.notification.request.content.data.hubReminder;
  useEffect(() => {
    if (!account || typeof key !== 'string' || handled.current === key) return;
    let active = true;
    void getProfile(account, undefined, undefined, { reminderKey: key })
      .then((profile) => {
        if (active) {
          handled.current = key;
          callback.current(profile);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [account, key]);
}
