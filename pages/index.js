import { useState } from 'react';

export default function Home() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [summary, setSummary] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSummary('');

    try {
      const res = await fetch('/api/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || 'Failed to summarize');
      }
      const data = await res.json();
      setSummary(data.summary);
    } catch (err) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ maxWidth: 800, margin: '40px auto', padding: '0 16px', fontFamily: 'ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Ubuntu, Cantarell, Noto Sans, Helvetica Neue, Arial, Apple Color Emoji, Segoe UI Emoji' }}>
      <h1 style={{ fontSize: 28, marginBottom: 12 }}>YouTube Narrative Summarizer</h1>
      <p style={{ color: '#555', marginBottom: 24 }}>
        Enter a YouTube URL to generate a condensed narrative summary.
      </p>
      <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <input
          type="url"
          placeholder="https://www.youtube.com/watch?v=..."
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          required
          style={{ flex: 1, padding: 10, border: '1px solid #ccc', borderRadius: 8 }}
        />
        <button type="submit" disabled={loading} style={{ padding: '10px 16px', borderRadius: 8, border: '1px solid #000', background: '#000', color: '#fff' }}>
          {loading ? 'Summarizing?' : 'Summarize'}
        </button>
      </form>
      {error && (
        <div style={{ color: '#b00020', marginBottom: 16 }}>{error}</div>
      )}
      {summary && (
        <article style={{ whiteSpace: 'pre-wrap', lineHeight: 1.7, fontSize: 16, color: '#222', background: '#fafafa', border: '1px solid #eee', borderRadius: 8, padding: 16 }}>
          {summary}
        </article>
      )}
      <footer style={{ marginTop: 32, color: '#777', fontSize: 12 }}>
        This tool summarizes transcripts for research and review; it does not reproduce full transcripts.
      </footer>
    </div>
  );
}
