import { useCallback, useState, type FormEvent } from 'react';
import { Badge, Button, Card, CardHeader, Field, Textarea, Text, Title3, MessageBar, MessageBarBody } from '@fluentui/react-components';
import { BotRegular, DocumentRegular, SendRegular, WarningRegular } from '@fluentui/react-icons';
import { api } from '../api';
import type { AssistantResponse } from '../api/types';
import { EmptyState, ErrorState, LoadingState } from '../components/DataStates';
import { useApiData } from '../hooks/useApiData';
import { setPreviewState } from '../api/previewState';

export function AssistantPage() {
  const [question, setQuestion] = useState('');
  const [response, setResponse] = useState<AssistantResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loadConversation = useCallback(() => api.chat('How many books can I borrow?', 'maya-conversation'), []);
  const isEmpty = useCallback((answer: AssistantResponse) => !answer.answer.trim(), []);
  const { value: firstAnswer, status, error: loadError, retry } = useApiData(loadConversation, isEmpty);

  if (status === 'loading') return <div className="page"><LoadingState label="Connecting to the library assistant" /></div>;
  if (status === 'error') return <div className="page"><ErrorState message={loadError ?? 'The assistant could not be reached.'} onRetry={() => void retry()} /></div>;
  if (status === 'empty') return <div className="page"><EmptyState title="No answer is available yet" description="Ask a question about the catalogue or borrowing policy." action="Show the sample answer" onAction={() => setPreviewState('data')} /></div>;

  const ask = async (message: string) => {
    setLoading(true);
    setError(null);
    try {
      setResponse(await api.chat(message, 'maya-conversation'));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The assistant could not answer.');
    } finally {
      setLoading(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!question.trim()) return;
    void ask(question);
  };

  return (
    <div className="page page--wide">
      <div className="page-heading"><BotRegular /><div><Text className="eyebrow">ASK & DISCOVER</Text><Title3>Library Assistant</Title3><Text>Grounded answers about the catalogue and library services.</Text></div></div>
      <MessageBar intent="warning"><WarningRegular /><MessageBarBody>A source connection was unavailable. Showing approved borrowing policy cached results.</MessageBarBody></MessageBar>
      <div className="assistant-layout">
        <Card>
          <CardHeader header={<Title3>Your conversation</Title3>} action={<Badge>English</Badge>} />
          <div className="conversation">
            <div className="message message--user"><Text weight="semibold">You</Text><Text>{question || 'How many books can I borrow?'}</Text></div>
            <div className="message"><Text weight="semibold"><BotRegular /> Library Assistant</Text><Text>{response?.answer ?? firstAnswer?.answer}</Text>
              <div className="citation-list"><Text size={200}>Sources</Text>{(response?.citations ?? firstAnswer?.citations ?? []).map((citation) => <a key={citation.label} href={citation.href}><DocumentRegular /> {citation.label}</a>)}</div>
            </div>
          </div>
          {error && <MessageBar intent="error"><MessageBarBody>{error}</MessageBarBody></MessageBar>}
          <form className="assistant-form" onSubmit={submit}>
            <Field label="Ask a question" validationState={question.trim() ? 'none' : 'warning'} validationMessage="Enter a question for the assistant">
              <Textarea value={question} onChange={(_, data) => setQuestion(data.value)} placeholder="Ask about a title or library policy" />
            </Field>
            <Button appearance="primary" type="submit" icon={<SendRegular />} disabled={loading}>{loading ? 'Asking…' : 'Send question'}</Button>
          </form>
        </Card>
        <Card>
          <CardHeader header={<Title3>Ask about</Title3>} />
          <div className="suggestions">
            {['How many books can I borrow?', 'Is Braiding Sweetgrass available?', 'What is the renew rule?'].map((suggestion) => (
              <Button key={suggestion} appearance="subtle" onClick={() => { setQuestion(suggestion); void ask(suggestion); }}>{suggestion}</Button>
            ))}
          </div>
          <div className="assistant-note"><Title3>Designed for your needs</Title3><Text>Ask in your preferred language, or share a title image or voice question.</Text><Badge>Multilingual</Badge> <Badge>Text, voice & image</Badge></div>
        </Card>
      </div>
    </div>
  );
}
