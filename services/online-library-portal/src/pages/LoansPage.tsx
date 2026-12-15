import { useCallback, useState } from 'react';
import { Badge, Button, Card, CardHeader, MessageBar, MessageBarBody, Table, TableHeader, TableRow, TableHeaderCell, TableBody, TableCell, Checkbox, Text, Title3 } from '@fluentui/react-components';
import { ArrowClockwiseRegular, ArrowRightRegular, DocumentRegular } from '@fluentui/react-icons';
import { api } from '../api';
import type { Loan } from '../api/types';
import { useApiData } from '../hooks/useApiData';
import { EmptyState, ErrorState, LoadingState } from '../components/DataStates';

export function LoansPage() {
  const [loans, setLoans] = useState<Loan[]>([]);
  const load = useCallback(async () => {
    const response = await api.getMemberOverview('M-10482');
    setLoans(response.loans);
    return response.loans;
  }, []);
  const { status, error, retry } = useApiData(load, (items) => items.length === 0);

  const renew = async (loanId: string) => {
    try {
      const response = await api.renewLoan(loanId);
      setLoans((current) => current.map((loan) => loan.id === response.loan.id ? response.loan : loan));
    } catch {
      window.alert('We could not renew this loan. Please try again.');
    }
  };
  const returnLoan = async (loanId: string) => {
    const loan = loans.find((item) => item.id === loanId);
    if (!window.confirm(`Return ${loan?.title ?? 'this item'}?`)) return;
    try {
      await api.returnLoan(loanId);
      setLoans((current) => current.filter((item) => item.id !== loanId));
    } catch {
      window.alert('We could not return this item. Please try again.');
    }
  };

  if (status === 'loading') return <LoadingState label="Loading active loans" />;
  if (status === 'error') return <ErrorState message={error ?? 'Your loan information could not be loaded.'} onRetry={() => void retry()} />;
  if (status === 'empty' || (status === 'data' && loans.length === 0)) return <EmptyState title="No active loans" description="Browse the catalogue and place a hold or issue a copy." action="Browse the catalogue" onAction={() => window.location.assign('/')} />;

  return (
    <div className="page">
      <div className="page-heading"><DocumentRegular /><div><Text className="eyebrow">MEMBER ACCOUNT / CIRCULATION</Text><Title3>My Loans</Title3><Text>Review your borrowed books, renew items, or mark returns.</Text></div></div>
      <div className="kpi-grid kpi-grid--three">
        <Card className="kpi-card"><DocumentRegular /><Text>Active loans</Text><Title3>{loans.length}</Title3></Card>
        <Card className="kpi-card"><Text>Next due</Text><Title3>Dec 21</Title3></Card>
        <Card className="kpi-card"><Text>Renewals available</Text><Title3>{loans.length || 2}</Title3></Card>
      </div>
      <Card>
        <CardHeader header={<Title3>Active loans</Title3>} action={<Badge>{loans.length} items</Badge>} />
        <Table aria-label="Active loans">
          <TableHeader><TableRow><TableHeaderCell>Select</TableHeaderCell><TableHeaderCell>Book</TableHeaderCell><TableHeaderCell>Loan ID</TableHeaderCell><TableHeaderCell>Due date</TableHeaderCell><TableHeaderCell>Status</TableHeaderCell><TableHeaderCell>Actions</TableHeaderCell></TableRow></TableHeader>
          <TableBody>
            {loans.map((loan) => (
              <TableRow key={loan.id}>
                <TableCell><Checkbox aria-label={`Select ${loan.title}`} /></TableCell>
                <TableCell><Text weight="semibold">{loan.title}</Text><br /><Text size={200}>{loan.author}</Text></TableCell>
                <TableCell>{loan.copyId}</TableCell><TableCell>{loan.dueDate}</TableCell>
                <TableCell><Badge color={loan.status === 'Renewable' ? 'success' : 'warning'}>{loan.status}</Badge></TableCell>
                <TableCell><div className="table-actions"><Button appearance="subtle" icon={<ArrowClockwiseRegular />} onClick={() => void renew(loan.id)}>Renew</Button><Button appearance="subtle" icon={<ArrowRightRegular />} onClick={() => void returnLoan(loan.id)}>Return</Button></div></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
