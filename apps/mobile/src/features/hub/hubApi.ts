declare const process: { env: { EXPO_PUBLIC_HUB_API_URL?: string } };

export const readerEmail = 'reader@example.com';
export const interestEmail = 'explorer@example.com';
export type Status = 'In progress' | 'Interested' | 'Completed' | 'Read' | 'Explore';
export interface Story {
  id: string;
  title: string;
  description: string;
  url: string;
  image: string;
}
export interface Genre {
  title: string;
  stories: Story[];
}
export interface Visit {
  status: Status;
  at: number;
  url?: string;
}
export interface Profile {
  catalog: Genre[];
  reminderHour?: number | null;
  reminderStory?: string | null;
  paths?: { title: string; current: string; completed: string[]; suggestions: string[] }[];
  checkIn?: { current: string; next: string | null } | null;
  interests: string[];
  onboarded: boolean;
  visits: Record<string, Visit>;
}
export async function getProfile(
  email: string,
  event?: {
    id: string;
    kind: 'in_progress' | 'completed' | 'read' | 'interest' | 'milestone' | 'form_interest';
    url?: string;
  },
  claimCheckIn?: boolean,
  reminder?: {
    reminderKey?: string;
    reminderSettings?: { token: string; hour: number; zone: string } | null;
  },
): Promise<Profile> {
  const endpoint = process.env.EXPO_PUBLIC_HUB_API_URL || 'http://127.0.0.1:8175/hub';
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, event, claimCheckIn, ...reminder }),
  });
  if (!res.ok) throw new Error('Hub service unavailable');
  const { profile, catalog, checkIn, reminderStory } = await res.json();
  return { ...profile, catalog, checkIn, reminderStory };
}
const priority: Record<Status, number> = {
  'In progress': 4,
  Interested: 3,
  Explore: 2,
  Completed: 1,
  Read: 2,
};
export function nextStepIds(profile: Profile) {
  return new Set((profile.paths ?? []).flatMap((path) => path.suggestions.slice(0, 1)));
}
export function getGenres(profile: Profile) {
  const next = nextStepIds(profile);
  const rank = (item: Story) =>
    next.has(item.id) ? 5 : priority[profile.visits[item.id]?.status ?? 'Explore'];
  const recent = (item: Story) => profile.visits[item.id]?.at ?? 0;
  const genres = profile.catalog.map((genre) => ({
    ...genre,
    stories: [...genre.stories].sort((a, b) => rank(b) - rank(a) || recent(b) - recent(a)),
  }));
  return genres.sort((a, b) => {
    const first = a.stories[0],
      second = b.stories[0];
    return (
      rank(second) - rank(first) ||
      recent(second) - recent(first) ||
      Number(profile.interests.includes(b.title)) - Number(profile.interests.includes(a.title))
    );
  });
}
