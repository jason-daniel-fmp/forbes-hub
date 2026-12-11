export function ArticleViewer({ url }: { url: string; onNavigate: (url: string) => void }) {
  return (
    <iframe
      title="Forbes article"
      src={url}
      style={{ border: 0, width: '100%', flex: 1, minHeight: 0, background: '#fff' }}
    />
  );
}
