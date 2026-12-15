import { useCallback } from 'react';
import { Badge, Button, Card, CardFooter, CardHeader, CardPreview, Text, Title1, Title3 } from '@fluentui/react-components';
import { CalendarRegular, ChevronRightRegular, DocumentRegular, SparkleRegular } from '@fluentui/react-icons';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../components/AuthContext';
import { EmptyState, ErrorState, LoadingState } from '../components/DataStates';
import { api } from '../api';
import type { MemberOverview } from '../api/types';
import { useApiData } from '../hooks/useApiData';

export function MemberHomePage() {
  const { member } = useAuth();
  const navigate = useNavigate();
  const load = useCallback(() => api.getMemberOverview(member?.memberId ?? 'M-10482'), [member?.memberId]);
  const emptyCheck = useCallback((overview: MemberOverview) => overview.loans.length === 0 && overview.holds.length === 0, []);
  const { value, status, error, retry } = useApiData(load, emptyCheck);

  if (status === 'loading') return <div className="page"><LoadingState label="Loading your member home" /></div>;
  if (status === 'error') return <div className="page"><ErrorState message={error ?? 'Your member information could not be loaded.'} onRetry={() => void retry()} /></div>;
  if (status === 'empty' || !value) {
    return <div className="page"><EmptyState title="Your library is ready when you are" description="Browse the catalogue to find your next read." action="Explore the catalogue" onAction={() => navigate('/')} /></div>;
  }

  return (
    <div className="page">
      <Card className="hero-card hero-card--member">
        <svg className="hero-mesh" aria-hidden="true" viewBox="0 0 800 400" preserveAspectRatio="none">
          <defs>
            <radialGradient id="member-mesh-a"><stop offset="0%" stopColor="var(--brand-accent)" stopOpacity=".55" /><stop offset="100%" stopColor="var(--brand-accent)" stopOpacity="0" /></radialGradient>
            <radialGradient id="member-mesh-b" cx="100%" cy="100%"><stop offset="0%" stopColor="var(--brand-primary)" stopOpacity=".55" /><stop offset="100%" stopColor="var(--brand-primary)" stopOpacity="0" /></radialGradient>
          </defs>
          <rect width="800" height="400" fill="url(#member-mesh-a)" /><rect width="800" height="400" fill="url(#member-mesh-b)" />
        </svg>
        <div className="hero-content">
          <Text className="eyebrow">MEMBER DASHBOARD</Text>
          <Title1>Welcome back, {value.member.name.split(' ')[0]}</Title1>
          <Text className="hero-subtitle">Your reading, holds, and next discoveries—all in one place.</Text>
          <div className="hero-actions">
            <Button appearance="primary" icon={<DocumentRegular />} onClick={() => navigate('/member/loans')}>Review my loans</Button>
            <Button appearance="secondary" onClick={() => navigate('/member/holds')}>View my holds</Button>
          </div>
        </div>
      </Card>
      <div className="kpi-grid">
        <Card className="kpi-card"><DocumentRegular /><Text size={200}>Active loans</Text><Title3>{value.loans.length}</Title3><Text>Books checked out</Text></Card>
        <Card className="kpi-card"><SparkleRegular /><Text size={200}>Ready hold</Text><Title3>1</Title3><Text>Waiting for pickup</Text></Card>
        <Card className="kpi-card"><CalendarRegular /><Text size={200}>Next due</Text><Title3>Dec 21</Title3><Text>The Midnight Library</Text></Card>
      </div>
      <div className="member-columns">
        <Card>
          <CardHeader header={<Title3>Your loans</Title3>} description={`${value.loans.length} titles currently checked out`} action={<Button appearance="subtle" onClick={() => navigate('/member/loans')}>View all loans</Button>} />
          <div className="loan-list">
            {value.loans.map((loan) => {
              const book = value.recommendations.find((item) => item.title === loan.title);
              const coverUrl = book?.coverUrl ?? (loan.title.includes('Sweetgrass')
                ? 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=160&h=210&q=85'
                : 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=160&h=210&q=85');
              return (
                <article className="loan-row" key={loan.id}>
                  <img className="loan-cover" src={coverUrl} alt={`Cover art for ${loan.title}`} />
                  <div><Text weight="semibold">{loan.title}</Text><Text size={200}>{loan.author}</Text><div><Badge color={loan.status === 'Renewable' ? 'success' : 'warning'}>{loan.status}</Badge> <Text size={200}>Due {loan.dueDate}</Text></div></div>
                  <ChevronRightRegular aria-hidden="true" />
                </article>
              );
            })}
          </div>
        </Card>
        <div className="side-stack">
          <Card><CardHeader header={<Title3>Ready for pickup</Title3>} action={<Badge color="success">Ready</Badge>} /><div className="hold-ready"><Text weight="semibold">1 hold is ready</Text><Text>Pick up at Cedar Hill Library.</Text><Button appearance="subtle" onClick={() => navigate('/member/holds')}>View my hold</Button></div></Card>
          <Card>
            <CardHeader header={<Title3><SparkleRegular /> Picked for you</Title3>} description="Recommendations based on your reading" />
            <div className="recommendation-grid">
              {value.recommendations.map((book) => (
                <Card key={book.id} className="recommendation-card">
                  <CardPreview><img src={book.coverUrl} alt={`Cover art for ${book.title}`} /></CardPreview>
                  <CardHeader header={<Text weight="semibold">{book.title}</Text>} description={book.author} />
                  <CardFooter><Link to="/">Explore the catalogue</Link></CardFooter>
                </Card>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
