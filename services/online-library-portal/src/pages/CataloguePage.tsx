import { useCallback, useState, type FormEvent } from 'react';
import { Badge, Button, Card, CardFooter, CardHeader, CardPreview, Field, Input, MessageBar, MessageBarBody, Select, Text, Title1, Title3 } from '@fluentui/react-components';
import { BookmarkRegular, SearchRegular } from '@fluentui/react-icons';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import type { SearchResponse } from '../api/types';
import { useAuth } from '../components/AuthContext';
import { useApiData } from '../hooks/useApiData';
import { EmptyState, ErrorState, LoadingState } from '../components/DataStates';

export function CataloguePage() {
  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState('');
  const [format, setFormat] = useState('All formats');
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const navigate = useNavigate();
  const { member } = useAuth();
  const load = useCallback(() => api.searchCatalogue(submitted), [submitted]);
  const emptyCheck = useCallback((value: SearchResponse) => value.items.length === 0, []);
  const { value, status, retry } = useApiData(load, emptyCheck);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(query);
  };
  const placeHold = async (bookId: string, title: string) => {
    try {
      await api.placeHold(member?.memberId ?? 'M-10482', bookId, 'central');
      setActionMessage(`Your hold request for ${title} has been added.`);
    } catch (caught) {
      setActionMessage(caught instanceof Error ? caught.message : 'We could not place that hold. Please try again.');
    }
  };
  const visibleItems = value?.items.filter((book) => format === 'All formats' || book.format === format) ?? [];

  return (
    <div className="page page--wide">
      <Card className="hero-card hero-card--catalogue">
        <svg className="hero-mesh" aria-hidden="true" viewBox="0 0 800 400" preserveAspectRatio="none">
          <defs>
            <radialGradient id="catalogue-mesh-a"><stop offset="0%" stopColor="var(--brand-accent)" stopOpacity=".55" /><stop offset="100%" stopColor="var(--brand-accent)" stopOpacity="0" /></radialGradient>
            <radialGradient id="catalogue-mesh-b" cx="100%" cy="100%"><stop offset="0%" stopColor="var(--brand-primary)" stopOpacity=".55" /><stop offset="100%" stopColor="var(--brand-primary)" stopOpacity="0" /></radialGradient>
          </defs>
          <rect width="800" height="400" fill="url(#catalogue-mesh-a)" /><rect width="800" height="400" fill="url(#catalogue-mesh-b)" />
        </svg>
        <div className="hero-content">
          <Text className="eyebrow">CEDAR HILL LIBRARY · ONLINE CATALOGUE</Text>
          <Title1>Find your next good read.</Title1>
          <Text className="hero-subtitle">Explore books, ideas, and stories selected for our community.</Text>
          <div className="hero-actions">
            <Button appearance="primary" icon={<SearchRegular />} onClick={() => document.getElementById('catalogue-search')?.focus()}>Search the catalogue</Button>
            <Button appearance="secondary" onClick={() => navigate('/member')}>View my library</Button>
          </div>
        </div>
      </Card>

      <Card className="search-card">
        <CardHeader header={<Title3><SearchRegular /> Search the catalogue</Title3>} />
        <form className="search-form" onSubmit={submit} role="search">
          <Field label="Title, author, or keyword" className="search-field">
            <Input id="catalogue-search" value={query} onChange={(_, data) => setQuery(data.value)} placeholder="Try a title or author name" />
          </Field>
          <Field label="Format">
            <Select value={format} onChange={(event) => setFormat(event.currentTarget.value)}>
              <option>All formats</option><option>Print</option><option>eBook</option><option>Audiobook</option>
            </Select>
          </Field>
          <Button type="submit" appearance="primary" icon={<SearchRegular />}>Search catalogue</Button>
        </form>
      </Card>

      {status === 'loading' && <LoadingState label="Loading catalogue picks" />}
      {status === 'error' && <ErrorState message="The catalogue service is temporarily unavailable." onRetry={() => void retry()} />}
      {(status === 'empty' || (status === 'data' && visibleItems.length === 0)) && <EmptyState title="No titles found" description="Try another title, author, or keyword." action="Browse all titles" onAction={() => { setQuery(''); setSubmitted(''); setFormat('All formats'); }} />}
      {actionMessage && <MessageBar intent={actionMessage.startsWith('Your hold') ? 'success' : 'error'}><MessageBarBody>{actionMessage}</MessageBarBody></MessageBar>}
      {status === 'data' && value && visibleItems.length > 0 && (
        <section aria-labelledby="catalogue-results">
          <div className="section-heading">
            <Title3 id="catalogue-results"><SearchRegular /> Catalogue picks</Title3>
            <Badge appearance="tint">{visibleItems.length} titles</Badge>
          </div>
          <div className="book-grid">
            {visibleItems.map((book) => (
              <Card key={book.id} className="book-card" appearance="filled">
                <CardPreview><img src={book.coverUrl} alt={`Cover for ${book.title}`} /></CardPreview>
                <CardHeader
                  header={<Text weight="semibold">{book.title}</Text>}
                  description={<Text size={200}>{book.author}</Text>}
                />
                <CardFooter>
                  <Badge appearance="tint" color={book.format === 'Print' ? 'brand' : 'success'}>{book.format}</Badge>
                  <Text size={200}>{book.availability}</Text>
                  <Button appearance="primary" icon={<BookmarkRegular />} onClick={() => void placeHold(book.id, book.title)}>Place a hold</Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
