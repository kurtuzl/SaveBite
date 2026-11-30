// Local expiry reminders (work in Expo Go on Android & iOS; skipped on web).
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { parseISODate, addDays } from './dates';

const CHANNEL_ID = 'expiry-reminders';
const supported = Platform.OS !== 'web';
let ready = null;

if (supported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

/** Ask permission once and create the Android channel. Returns true if allowed. */
export function setupNotifications() {
  if (!supported) return Promise.resolve(false);
  if (!ready) {
    ready = (async () => {
      try {
        if (Platform.OS === 'android') {
          await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
            name: 'Expiry reminders',
            // eslint-disable-next-line import/namespace -- AndroidImportance is re-exported via `export *`
            importance: Notifications.AndroidImportance.HIGH,
          });
        }
        const current = await Notifications.getPermissionsAsync();
        if (current.status === 'granted') return true;
        const { status } = await Notifications.requestPermissionsAsync();
        return status === 'granted';
      } catch (e) {
        console.warn('Notification setup failed', e);
        return false;
      }
    })();
  }
  return ready;
}

/**
 * Schedules a reminder at 9:00 AM one day before the item expires
 * (or 9:00 AM on the expiry day, or in 10 seconds if that time has passed but the item is still good today).
 * Returns the notification id, or null.
 */
export async function scheduleExpiryReminder(item) {
  if (!supported) return null;
  const granted = await setupNotifications();
  if (!granted) return null;

  const expiry = parseISODate(item.expiry_date);
  if (!expiry) return null;

  const now = new Date();
  let when = addDays(expiry, -1);
  when.setHours(9, 0, 0, 0);
  let body = `Your ${item.name} expires tomorrow. Cook it, eat it, or share it on SaveBite!`;

  if (when <= now) {
    when = new Date(expiry);
    when.setHours(9, 0, 0, 0);
    body = `Your ${item.name} expires today! Use it now or share it with a neighbor.`;
  }
  if (when <= now) {
    const endOfExpiryDay = new Date(expiry);
    endOfExpiryDay.setHours(23, 59, 0, 0);
    if (endOfExpiryDay <= now) return null; // already expired → no reminder
    when = new Date(now.getTime() + 10 * 1000);
  }

  try {
    return await Notifications.scheduleNotificationAsync({
      content: { title: '⏰ Food expiring soon', body, data: { itemId: item.id } },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: when,
        channelId: CHANNEL_ID,
      },
    });
  } catch (e) {
    console.warn('Could not schedule reminder', e);
    return null;
  }
}

export async function cancelReminder(notificationId) {
  if (!supported || !notificationId) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch {
    // ignore – it may have already fired
  }
}
