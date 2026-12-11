import { randomUUID } from 'node:crypto';

const DAY = 86400000;
export function candidate(user, catalog, now) {
  const finished = new Set(
    (user.timeline ?? []).filter((e) => e.kind === 'milestone').map((e) => e.id),
  );
  const entries = Object.entries(user.activity).filter(
    ([id, v]) =>
      v.reading === 'in_progress' &&
      !finished.has(id) &&
      now - v.lastSeenAt >= 3600000 &&
      now - v.lastSeenAt < 7 * DAY,
  );
  for (const [id, visit] of entries.sort((a, b) => b[1].lastSeenAt - a[1].lastSeenAt)) {
    const story = catalog.flatMap((g) => g.stories).find((s) => s.id === id);
    if (story) return { id, at: visit.lastSeenAt, title: story.title, image: story.image };
  }
  return null;
}
export function preferences(user, settings) {
  if (settings === null) {
    delete user.reminder;
    return;
  }
  const { token, hour, zone } = settings;
  if (
    !/^Expo(nent)?PushToken\[[\w-]+\]$/.test(token) ||
    !Number.isInteger(hour) ||
    hour < 0 ||
    hour > 23 ||
    typeof zone !== 'string' ||
    !zone
  )
    throw Error('Invalid reminder settings');
  new Intl.DateTimeFormat('en', { timeZone: zone });
  user.reminder = { token, hour, zone };
}
export function claim(user, catalog, now) {
  const prefs = user.reminder;
  if (!prefs) return null;
  const local = new Intl.DateTimeFormat('sv-SE', {
    timeZone: prefs.zone,
    dateStyle: 'short',
    timeStyle: 'short',
    hourCycle: 'h23',
  }).format(new Date(now));
  const [day, time] = local.split(' ');
  if (Number(time.slice(0, 2)) !== prefs.hour || Number(time.slice(3)) >= 5) return null;
  const item = candidate(user, catalog, now),
    last = user.lastReminder;
  if (
    !item ||
    last?.day === day ||
    (last && now - last.sentAt < DAY) ||
    (last?.id === item.id && last.at === item.at)
  )
    return null;
  return { ...item, key: randomUUID(), day, sentAt: now };
}
export function resolveTap(user, catalog, key, now) {
  const last = user.lastReminder;
  if (!user.reminder || !last || key !== last.key || now - last.sentAt >= DAY) return null;
  const item = candidate(user, catalog, now);
  return item?.id === last.id && item.at === last.at ? item.id : null;
}
export async function sendReminder(token, record) {
  const headers = { 'Content-Type': 'application/json' };
  if (process.env.EXPO_ACCESS_TOKEN)
    headers.Authorization = 'Bearer ' + process.env.EXPO_ACCESS_TOKEN;
  const response = await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers,
    signal: AbortSignal.timeout(10000),
    body: JSON.stringify({
      to: token,
      title: record.title,
      body:
        record.id === 'move'
          ? 'Your checklist is packed. Pick up where you left off.'
          : 'Your bookmark has excellent patience. Ready for the next bit?',
      richContent: { image: record.image },
      mutableContent: true,
      ttl: 900,
      channelId: 'reading-reminders',
      data: { hubReminder: record.key, articleImage: record.image },
    }),
  });
  if (!response.ok) throw Error('Push service unavailable');
  const { data } = await response.json();
  if (data?.status !== 'ok' && data?.details?.error !== 'DeviceNotRegistered')
    throw Error('Push ticket rejected');
  return data.status === 'ok';
}
