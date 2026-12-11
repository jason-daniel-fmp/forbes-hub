import { WebView } from 'react-native-webview';

export function ArticleViewer({
  url,
  onNavigate,
}: {
  url: string;
  onNavigate: (url: string) => void;
}) {
  return (
    <WebView
      style={{ flex: 1 }}
      source={{ uri: url }}
      onNavigationStateChange={(state) => {
        if (!state.loading && /^https:\/\/(www\.)?forbes\.com\//i.test(state.url))
          onNavigate(state.url);
      }}
    />
  );
}
