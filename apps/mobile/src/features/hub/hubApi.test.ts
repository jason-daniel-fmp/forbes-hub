import { describe, expect, it, vi, afterEach } from 'vitest';
import { getGenres, getProfile, type Genre } from './hubApi';
const catalog: Genre[] = ['Home', 'Travel'].map((title) => ({
  title,
  stories: ['a', 'b'].map((letter) => ({
    id: title + letter,
    title: letter,
    description: '',
    url: '',
    image: '',
  })),
}));
afterEach(() => vi.unstubAllGlobals());
describe('personalized hub', () => {
  it('promotes the next milestone destination ahead of the previous unfinished article', () => {
    const rows = getGenres({
      catalog,
      interests: [],
      onboarded: true,
      visits: { Homea: { status: 'In progress', at: 10 } },
      paths: [{ title: 'Home', current: 'Homea', completed: ['Homea'], suggestions: ['Homeb'] }],
    });
    expect(rows[0].stories.map((item) => item.id)).toEqual(['Homeb', 'Homea']);
  });
  it('keeps generic catalog order for email-only readers', () => {
    expect(getGenres({ catalog, interests: [], onboarded: true, visits: {} })).toEqual(catalog);
  });
  it('places unfinished items first and surfaces passive reading history', () => {
    const rows = getGenres({
      catalog,
      interests: [],
      onboarded: true,
      visits: { Travelb: { status: 'Read', at: 2 }, Homeb: { status: 'In progress', at: 1 } },
    });
    expect(rows.map((g) => g.stories[0].id)).toEqual(['Homeb', 'Travelb']);
  });
  it('records only the selected article event', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValue({ ok: true, json: async () => ({ profile: { visits: {} }, catalog }) });
    vi.stubGlobal('fetch', fetcher);
    await getProfile('quiet@example.com', { id: 'Travelb', kind: 'read' });
    expect(JSON.parse(fetcher.mock.calls[0][1].body)).toEqual({
      email: 'quiet@example.com',
      event: { id: 'Travelb', kind: 'read' },
    });
  });
});
