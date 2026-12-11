import { claim, preferences, resolveTap, sendReminder } from './reminders.mjs';
import http from 'node:http';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const seed = new URL('../data/hub.seed.json', import.meta.url);
const file =
  process.env.HUB_DATA_FILE || fileURLToPath(new URL('../data/hub.local.json', import.meta.url));
let db = JSON.parse(fs.readFileSync(fs.existsSync(file) ? file : seed, 'utf8'));
const fixture = JSON.parse(fs.readFileSync(seed, 'utf8'));
if (db.schemaVersion === 1) {
  db = { ...fixture, users: { ...fixture.users, ...db.users } };
}
function persist(next) {
  fs.writeFileSync(file + '.tmp', JSON.stringify(next, null, 2) + '\n');
  fs.renameSync(file + '.tmp', file);
  db = next;
}
function storeUser(email, user) {
  persist({ ...db, users: { ...db.users, [email]: user } });
}
const tick = setInterval(() => {
  for (const [email, user] of Object.entries(db.users)) {
    try {
      const record = claim(user, db.catalog, Date.now());
      if (!record) continue;
      const token = user.reminder.token;
      storeUser(email, { ...user, lastReminder: record });
      void sendReminder(token, record)
        .then((valid) => {
          const current = db.users[email];
          if (!valid && current.reminder?.token === token) {
            const updated = { ...current };
            delete updated.reminder;
            storeUser(email, updated);
          }
        })
        .catch(() => console.warn('Reading reminder delivery was not confirmed.'));
    } catch {
      console.warn('Could not prepare reading reminder.');
    }
  }
}, 30000);
tick.unref();
function pathsFor(user) {
  const milestones = new Set(
    (user.timeline ?? []).filter((e) => e.kind === 'milestone').map((e) => e.id),
  );
  return Object.values(db.journeys).flatMap((journey) => {
    const steps = Object.keys(journey.next);
    const signals = (user.timeline ?? []).filter((e) => steps.includes(e.id));
    const latest =
      signals.at(-1)?.id ??
      steps
        .filter((id) => user.activity[id])
        .sort((a, b) => user.activity[b].lastSeenAt - user.activity[a].lastSeenAt)[0];
    if (!latest) return [];
    const touched = Math.max(user.activity[latest]?.lastSeenAt ?? 0, signals.at(-1)?.at ?? 0);
    if (Date.now() - touched > db.journeyWindowDays * 86400000) return [];
    const successors = [...milestones]
      .flatMap((id) => journey.next[id] ?? [])
      .filter((id) => !milestones.has(id));
    return [
      {
        title: journey.title,
        current: latest,
        completed: steps.filter((id) => milestones.has(id)),
        suggestions: [...new Set(successors)],
      },
    ];
  });
}
const statuses = {
  in_progress: 'In progress',
  completed: 'Completed',
  read: 'Read',
  unread: 'Explore',
};
function response(user) {
  const visits = Object.fromEntries(
    Object.entries(user.activity).map(([id, v]) => [
      id,
      {
        status:
          v.reading === 'unread' &&
          v.interactions.some((i) => i === 'interest' || i === 'form_interest')
            ? 'Interested'
            : statuses[v.reading],
        at: v.lastSeenAt,
        url: v.resumeUrl,
      },
    ]),
  );
  return {
    catalog: db.catalog,
    profile: {
      interests: user.interests,
      onboarded: true,
      visits,
      reminderHour: user.reminder?.hour ?? null,
      paths: pathsFor(user),
      timeline: user.timeline ?? [],
    },
  };
}
const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin;
  if (origin && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
    res.writeHead(403).end();
    return;
  }
  if (origin) res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  if (req.method === 'OPTIONS') {
    res.writeHead(204).end();
    return;
  }
  if (req.method !== 'POST' || req.url !== '/hub') {
    res.writeHead(404).end();
    return;
  }
  try {
    let body = '';
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 16000) {
        res.writeHead(413).end();
        return;
      }
    }
    const { email: raw, event, claimCheckIn, reminderSettings, reminderKey } = JSON.parse(body);
    const email = String(raw ?? '')
      .trim()
      .toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) throw Error();
    const user = structuredClone(db.users[email] ?? { interests: [], activity: {} });
    if (reminderSettings !== undefined) preferences(user, reminderSettings);
    if (event) {
      const story = db.catalog.flatMap((g) => g.stories).find((s) => s.id === event.id);
      if (
        !story ||
        !['in_progress', 'completed', 'read', 'interest', 'form_interest', 'milestone'].includes(
          event.kind,
        )
      )
        throw Error();
      const previous = user.activity[story.id] ?? {
        reading: 'unread',
        interactions: [],
        lastSeenAt: 0,
        resumeUrl: story.url,
      };
      const url = new URL(event.url ?? previous.resumeUrl);
      if (
        url.protocol !== 'https:' ||
        !['www.forbes.com', 'forbes.com'].includes(url.host) ||
        url.username ||
        url.password
      )
        throw Error();
      if (event.kind === 'milestone') {
        if (!Object.values(db.journeys).some((j) => Object.hasOwn(j.next, story.id))) throw Error();
      } else if (event.kind === 'interest' || event.kind === 'form_interest') {
        if (!previous.interactions.includes(event.kind)) previous.interactions.push(event.kind);
      } else previous.reading = event.kind;
      (user.timeline ??= []).push({ kind: event.kind, id: story.id, at: Date.now() });
      user.activity[story.id] = { ...previous, lastSeenAt: Date.now(), resumeUrl: url.href };
    }
    let checkIn = null;
    if (claimCheckIn && Date.now() - (user.lastCheckInAt ?? 0) >= db.checkInIntervalMs) {
      const path = pathsFor(user).find(
        (p) => p.suggestions.length || !p.completed.includes(p.current),
      );
      if (path) {
        checkIn = { current: path.current, next: path.suggestions[0] ?? null };
        user.lastCheckInAt = Date.now();
      }
    }
    if (reminderSettings?.token) {
      const users = { ...db.users, [email]: user };
      for (const [other, profile] of Object.entries(users)) {
        if (other !== email && profile.reminder?.token === reminderSettings.token) {
          users[other] = { ...profile };
          delete users[other].reminder;
        }
      }
      persist({ ...db, users });
    } else if (event || checkIn || !db.users[email] || reminderSettings !== undefined)
      storeUser(email, user);
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    res.end(
      JSON.stringify({
        ...response(user),
        checkIn,
        reminderStory: resolveTap(user, db.catalog, reminderKey, Date.now()),
      }),
    );
  } catch (error) {
    res.writeHead(error.code ? 500 : 400).end();
  }
});
server.listen(Number(process.env.PORT || 8175), process.env.HUB_BIND_HOST || '127.0.0.1');
