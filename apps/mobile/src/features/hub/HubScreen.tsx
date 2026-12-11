import { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  ImageBackground,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ReadingReminders } from './reminders/ReadingReminders';
import { useReminderTap } from './reminders/useReminderTap';
import { ArticleViewer } from './ArticleViewer';
import { StatusBar } from 'expo-status-bar';
import { getGenres, getProfile, nextStepIds, readerEmail } from './hubApi';
import type { Profile, Story } from './hubApi';

const editions = {
  Cinema: { bg: '#101511', ink: '#faf7e8', accent: '#b3d884', panel: '#29362c' },
  Journal: { bg: '#faf5e9', ink: '#211d19', accent: '#a23327', panel: '#eee5d5' },
  Studio: { bg: '#0a2138', ink: '#f5fbff', accent: '#82e7cc', panel: '#17364d' },
};
type Edition = keyof typeof editions;
const serif = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia' });

export function HubScreen({ onExplore }: { onExplore?: () => void }) {
  const [edition, setEdition] = useState<Edition>('Cinema');
  const [menu, setMenu] = useState<'genre' | 'edition' | null>(null);
  const [genre, setGenre] = useState('All genres');
  const [email, setEmail] = useState(readerEmail);
  const [account, setAccount] = useState('');
  const [signInError, setSignInError] = useState('');
  const [code, setCode] = useState('');
  const [challenge, setChallenge] = useState('');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [selected, setSelected] = useState<Story | null>(null);
  const [page, setPage] = useState('');
  const [lastPage, setLastPage] = useState('');
  const [busy, setBusy] = useState(false);
  const theme = editions[edition];
  const journal = edition === 'Journal',
    cinema = edition === 'Cinema';
  const button = (label: string, action: () => void, active = false) => (
    <Pressable
      key={label}
      accessibilityRole="button"
      disabled={busy}
      onPress={action}
      style={{
        minHeight: 44,
        justifyContent: 'center',
        paddingHorizontal: 14,
        backgroundColor: active ? theme.accent : theme.panel,
        borderRadius: journal ? 0 : 8,
      }}
    >
      <Text style={{ color: active ? theme.bg : theme.ink, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
  const heading = (label: string, size = 32) => (
    <Text
      accessibilityRole="header"
      style={{
        color: theme.ink,
        fontFamily: journal ? serif : undefined,
        fontWeight: journal ? '500' : '700',
        fontSize: size,
        letterSpacing: -1,
      }}
    >
      {label}
    </Text>
  );
  const caption = (label: string) => (
    <Text style={{ color: theme.accent, fontSize: 13, fontWeight: '600' }}>{label}</Text>
  );
  const emailId = email.trim().toLowerCase();
  async function signIn() {
    setSignInError('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailId))
      return setSignInError('Enter a valid email address.');
    if (!challenge) {
      setChallenge(String(Math.floor(100000 + Math.random() * 900000)));
      return;
    }
    if (code !== challenge)
      return setSignInError('Enter the six-digit preview code shown on this screen.');
    setBusy(true);
    try {
      setProfile(await getProfile(emailId));
      setAccount(emailId);
    } catch {
      setSignInError('Could not reach the local Hub service. Please try again.');
    } finally {
      setBusy(false);
    }
  }
  async function visit(
    status: 'In progress' | 'Completed',
    url: string,
    after: () => void,
    item = selected,
  ) {
    if (!item || busy) return;
    setBusy(true);
    try {
      setProfile(
        await getProfile(account, {
          id: item.id,
          kind: status === 'Completed' ? 'completed' : 'in_progress',
          url,
        }),
      );
      after();
    } catch {
      Alert.alert('Could not save your place', 'Please retry.');
    } finally {
      setBusy(false);
    }
  }
  useReminderTap(account, (fresh) => {
    const story = fresh.catalog.flatMap((g) => g.stories).find((s) => s.id === fresh.reminderStory);
    const url = story ? fresh.visits[story.id]?.url || story.url : '';
    setProfile(fresh);
    setSelected(story ?? null);
    setPage(url);
    setLastPage(url);
    setMenu(null);
    setPrompt(null);
  });
  const genres = profile ? getGenres(profile) : [];
  const [prompt, setPrompt] = useState<Profile['checkIn']>(null);
  const atHub = !!account && !!profile && !page && !selected;
  useEffect(() => {
    if (!atHub) return;
    let active = true;
    const check = () => {
      void getProfile(account, undefined, true)
        .then((p) => {
          if (active && p.checkIn) setPrompt(p.checkIn);
        })
        .catch(() => {});
    };
    const initial = setTimeout(check, 15000);
    const timer = setInterval(check, 60000);
    return () => {
      active = false;
      clearTimeout(initial);
      clearInterval(timer);
    };
  }, [account, atHub]);
  const findStory = (id: string) =>
    profile?.catalog.flatMap((g) => g.stories).find((item) => item.id === id);
  async function confirmStep(id: string) {
    setBusy(true);
    try {
      setProfile(await getProfile(account, { id, kind: 'milestone' }));
      setPrompt(null);
    } catch {
      Alert.alert('Could not update your journey', 'Please retry.');
    } finally {
      setBusy(false);
    }
  }
  const visible = genres.filter((g) => genre === 'All genres' || g.title === genre);
  const status = (item: Story) => profile?.visits[item.id]?.status ?? 'Explore';
  const inputStyle = {
    color: theme.ink,
    borderBottomWidth: 1,
    borderColor: theme.accent,
    minHeight: 48,
    fontSize: 18,
  };
  if (page && selected)
    return (
      <View style={{ flex: 1, backgroundColor: theme.bg }}>
        {button('‹  Save and return', () =>
          visit('In progress', lastPage || page, () => setPage('')),
        )}
        <ArticleViewer url={page} onNavigate={setLastPage} />
      </View>
    );
  const next = profile ? nextStepIds(profile) : new Set<string>();
  const tileLabel = (item: Story) =>
    next.has(item.id) ? 'Next step' : status(item) === 'In progress' ? 'Continue' : status(item);
  function renderStory(item: Story, index: number) {
    const open = () => {
      if (busy) return;
      const uri = profile?.visits[item.id]?.url || item.url;
      visit(
        'In progress',
        uri,
        () => {
          setSelected(item);
          setMenu(null);
          setLastPage(uri);
          setPage(uri);
        },
        item,
      );
    };
    if (cinema)
      return (
        <Pressable
          key={item.id}
          accessibilityRole="button"
          onPress={open}
          style={{
            width: 250,
            backgroundColor: theme.panel,
            borderRadius: 12,
            overflow: 'hidden',
            marginRight: 12,
          }}
        >
          <ImageBackground source={{ uri: item.image }} style={{ height: 132 }} />
          <View style={{ padding: 16, gap: 8 }}>
            {caption(tileLabel(item))}
            {heading(item.title, 23)}
          </View>
        </Pressable>
      );
    if (journal)
      return (
        <Pressable
          key={item.id}
          accessibilityRole="button"
          onPress={open}
          style={{ borderTopWidth: 1, borderColor: theme.ink, paddingVertical: 16, gap: 7 }}
        >
          {index === 0 ? (
            <ImageBackground source={{ uri: item.image }} style={{ height: 150 }} />
          ) : null}
          {caption(tileLabel(item))}
          {heading(item.title, index === 0 ? 34 : 22)}
          <Text style={{ color: theme.ink, fontFamily: serif, fontSize: 16 }}>
            {item.description}
          </Text>
        </Pressable>
      );
    return (
      <Pressable
        key={item.id}
        accessibilityRole="button"
        onPress={open}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 14,
          padding: 16,
          borderLeftWidth: 3,
          borderColor: index === 0 ? theme.accent : theme.panel,
          backgroundColor: theme.panel,
          marginBottom: 6,
        }}
      >
        <View style={{ flex: 1, gap: 5 }}>
          {caption(tileLabel(item))}
          {heading(item.title, 21)}
        </View>
        <Text style={{ color: theme.accent, fontSize: 22 }}>›</Text>
      </Pressable>
    );
  }
  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <StatusBar style={journal ? 'dark' : 'light'} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 20, gap: 20, paddingBottom: 52 }}
      >
        <Text style={{ fontFamily: serif, color: theme.ink, fontWeight: 'bold', fontSize: 30 }}>
          Forbes Hub
        </Text>
        {!profile ? (
          <>
            {heading('Your next chapter', 42)}
            {!!signInError && (
              <Text accessibilityRole="alert" style={{ color: theme.ink }}>
                {signInError}
              </Text>
            )}
            <Text style={{ color: theme.ink }}>
              Sign in with your email to pick up where you left off.
            </Text>
            <TextInput
              accessibilityLabel="Email address"
              value={email}
              editable={!busy}
              onChangeText={(value) => {
                setEmail(value);
                setChallenge('');
                setCode('');
                setSignInError('');
              }}
              autoCapitalize="none"
              keyboardType="email-address"
              style={inputStyle}
            />
            {!challenge &&
              button('Try a new reader', () => {
                setEmail('demo-' + Date.now() + '@example.com');
                setSignInError('');
              })}
            {challenge ? (
              <>
                {caption('Local preview code · ' + challenge)}
                {button('Use preview code', () => {
                  setCode(challenge);
                  setSignInError('');
                })}
                <TextInput
                  accessibilityLabel="Preview code"
                  keyboardType="number-pad"
                  value={code}
                  onChangeText={setCode}
                  style={inputStyle}
                />
                {button('Change email', () => {
                  setChallenge('');
                  setCode('');
                })}
              </>
            ) : null}
            {button(challenge ? 'Open my hub' : 'Get preview code', () => void signIn(), true)}
          </>
        ) : (
          <>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              {button(edition + '  ▾', () => setMenu(menu === 'edition' ? null : 'edition'))}
              {button(genre + '  ▾', () => setMenu(menu === 'genre' ? null : 'genre'))}
            </View>
            {menu === 'edition'
              ? Object.keys(editions).map((e) =>
                  button(
                    e,
                    () => {
                      setEdition(e as Edition);
                      setMenu(null);
                    },
                    e === edition,
                  ),
                )
              : null}
            {menu === 'genre'
              ? ['All genres', ...genres.map((g) => g.title)].map((g) =>
                  button(
                    g,
                    () => {
                      setGenre(g);
                      setSelected(null);
                      setMenu(null);
                    },
                    g === genre,
                  ),
                )
              : null}
            {selected ? (
              <>
                {button('‹  Back to hub', () => setSelected(null))}
                <ImageBackground source={{ uri: selected.image }} style={{ height: 210 }} />
                {caption(status(selected))}
                {heading(selected.title, 38)}
                <Text style={{ color: theme.ink, fontSize: 18 }}>{selected.description}</Text>
                {button(
                  'Open on Forbes  ↗',
                  () => {
                    const uri = profile.visits[selected.id]?.url || selected.url;
                    visit('In progress', uri, () => {
                      setLastPage(uri);
                      setPage(uri);
                    });
                  },
                  true,
                )}
                {status(selected) === 'In progress'
                  ? button('Mark complete', () =>
                      visit('Completed', profile.visits[selected.id]?.url || selected.url, () =>
                        setSelected(null),
                      ),
                    )
                  : null}
              </>
            ) : (
              <>
                {heading(
                  journal
                    ? 'The Personal Edition'
                    : cinema
                      ? 'Continue exploring'
                      : 'Your activity',
                  40,
                )}
                {prompt && (
                  <Modal transparent animationType="fade" onRequestClose={() => setPrompt(null)}>
                    <View
                      style={{
                        flex: 1,
                        justifyContent: 'center',
                        padding: 24,
                        backgroundColor: '#0009',
                      }}
                    >
                      <View style={{ padding: 24, gap: 14, backgroundColor: theme.bg }}>
                        {heading('Journey check-in', 26)}
                        {caption(
                          prompt.next
                            ? 'Ready for your next step?'
                            : 'Have you finished this step?',
                        )}
                        {heading(findStory(prompt.next ?? prompt.current)?.title ?? '', 22)}
                        {prompt.next
                          ? button('View next step', () => {
                              setSelected(findStory(prompt.next!) ?? null);
                              setPrompt(null);
                            })
                          : button('Yes, step complete', () => void confirmStep(prompt.current))}
                        {button('Later', () => setPrompt(null))}
                      </View>
                    </View>
                  </Modal>
                )}
                {visible.map((g) => (
                  <View key={g.title} style={{ gap: 12 }}>
                    {heading(g.title, 26)}
                    {cinema ? (
                      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                        {g.stories.map(renderStory)}
                      </ScrollView>
                    ) : (
                      g.stories.map(renderStory)
                    )}
                    {profile.paths
                      ?.filter((path) => g.stories.some((item) => item.id === path.current))
                      .map((path) => (
                        <View
                          key={path.title}
                          style={{ padding: 16, gap: 8, backgroundColor: theme.panel }}
                        >
                          {heading(path.title, 22)}
                          {caption(findStory(path.current)?.title ?? '')}
                          {!path.completed.includes(path.current) &&
                            button('I finished this step', () => void confirmStep(path.current))}
                          {path.suggestions.map((id) =>
                            button(findStory(id)?.title ?? id, () =>
                              setSelected(findStory(id) ?? null),
                            ),
                          )}
                        </View>
                      ))}
                  </View>
                ))}
                <ReadingReminders
                  account={account}
                  profile={profile}
                  onChange={setProfile}
                  color={theme.ink}
                />
                {onExplore && button('Browse original paths', onExplore)}
                {button('Sign out', async () => {
                  if (profile.reminderHour != null) {
                    try {
                      await getProfile(account, undefined, undefined, { reminderSettings: null });
                    } catch {
                      Alert.alert('Could not turn off reminders', 'Please retry sign-out.');
                      return;
                    }
                  }
                  setAccount('');
                  setPrompt(null);
                  setProfile(null);
                  setChallenge('');
                  setCode('');
                  setGenre('All genres');
                  setMenu(null);
                })}
              </>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}
