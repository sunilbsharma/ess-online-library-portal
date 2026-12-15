import { useCallback, useState } from 'react';
import { Badge, Button, Card, CardHeader, MessageBar, MessageBarBody, Table, TableHeader, TableRow, TableHeaderCell, TableBody, TableCell, Text, Title3 } from '@fluentui/react-components';
import { BookmarkRegular } from '@fluentui/react-icons';
import { api } from '../api';
import type { Hold } from '../api/types';
import { useApiData } from '../hooks/useApiData';
import { EmptyState, ErrorState, LoadingState } from '../components/DataStates';

export function HoldsPage() {
  const [holds, setHolds] = useState<Hold[]>([]);
  const load = useCallback(async () => {
    const response = await api.getMemberOverview('M-10482');
    setHolds(response.holds);
    return response.holds;
  }, []);
  const { status, error, retry } = useApiData(load, (items) => items.length === 0);
  const [actionError, setActionError] = useState<string | null>(null);

  const cancel = async (holdId: string) => {
    if (!window.confirm('Cancel this hold?')) return;
    try {
      await api.cancelHold(holdId);
      setHolds((current) => current.filter((hold) => hold.id !== holdId));
    } catch {
      setActionError('We could not cancel this hold. Please try again.');
    }
  };
  const changePickup = async (hold: Hold) => {
    try {
      const locationId = hold.pickupLocationId === 'central' ? 'riverside' : 'central';
      const response = await api.changeHold(hold.id, locationId);
      setHolds((current) => current.map((item) => item.id === hold.id ? response.hold : item));
      setActionError(null);
    } catch {
      setActionError('We could not change the pickup location. Please try again.');
    }
  };

  if (status === 'loading') return <LoadingState label="Loading hold requests" />;
  if (status === 'error') return <ErrorState message={error ?? 'Hold requests could not be loaded.'} onRetry={() => void retry()} />;
  if (status === 'empty' || (status === 'data' && holds.length === 0)) return <EmptyState title="No active holds" description="Browse the catalogue to place a hold." action="Browse the catalogue" onAction={() => window.location.assign('/')} />;

  const current = holds;
  return (
    <div className="page">
      <div className="page-heading"><BookmarkRegular /><div><Text className="eyebrow">MEMBER SERVICES / HOLDS</Text><Title3>Your holds</Title3><Text>Update your pickup location or cancel a hold request.</Text></div></div>
      <Card>
        <CardHeader header={<Title3>Active holds</Title3>} action={<Badge>{current.length} active requests</Badge>} />
        <Table aria-label="Active holds">
          <TableHeader><TableRow><TableHeaderCell>Book</TableHeaderCell><TableHeaderCell>Queue</TableHeaderCell><TableHeaderCell>Pickup location</TableHeaderCell><TableHeaderCell>Status</TableHeaderCell><TableHeaderCell>Actions</TableHeaderCell></TableRow></TableHeader>
          <TableBody>
            {current.map((hold) => (
              <TableRow key={hold.id}>
                <TableCell><Text weight="semibold">{hold.title}</Text><br /><Text size={200}>{hold.author}</Text></TableCell>
                <TableCell><Badge>{hold.queuePosition} of {hold.queueLength}</Badge></TableCell>
                <TableCell>{hold.pickupLocation}</TableCell>
                <TableCell><Badge color={hold.status === 'Awaiting copy' ? 'warning' : 'brand'}>{hold.status}</Badge></TableCell>
                <TableCell><div className="table-actions"><Button appearance="subtle" onClick={() => void changePickup(hold)}>Change pickup</Button><Button appearance="subtle" onClick={() => void cancel(hold.id)}>Cancel hold</Button></div></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
      {actionError && <MessageBar intent="error"><MessageBarBody>{actionError}</MessageBarBody></MessageBar>}
    </div>
  );
}
