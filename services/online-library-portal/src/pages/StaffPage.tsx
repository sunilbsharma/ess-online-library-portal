import { useCallback, useState } from 'react';
import { Badge, Button, Card, CardHeader, Field, Input, Table, TableHeader, TableRow, TableHeaderCell, TableBody, TableCell, Text, Title3 } from '@fluentui/react-components';
import { ArrowClockwiseRegular, ArrowRightRegular, BuildingBankRegular, PersonRegular } from '@fluentui/react-icons';
import { api } from '../api';
import type { Loan, Member } from '../api/types';
import { useApiData } from '../hooks/useApiData';
import { EmptyState, ErrorState, LoadingState } from '../components/DataStates';

export function StaffPage() {
  const [member, setMember] = useState<Member | null>(null);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [barcode, setBarcode] = useState('ML-20418');
  const load = useCallback(async () => {
    const response = await api.getStaffMember('M-10482');
    setMember(response.member); setLoans(response.loans);
    return response.loans;
  }, []);
  const { value, status, retry } = useApiData(load, (items) => items.length === 0);

  if (status === 'loading') return <LoadingState label="Loading circulation desk" />;
  if (status === 'error') return <ErrorState message="Member circulation information could not be loaded." onRetry={() => void retry()} />;
  if (status === 'empty') return <EmptyState title="No member circulation found" description="Search for a valid member to begin circulation." action="Retry member lookup" onAction={() => void retry()} />;

  const issue = async () => void api.staffIssueLoan(member?.memberId ?? 'M-10482', barcode, 'staff-1');
  const renew = async (loanId: string) => {
    const response = await api.renewLoan(loanId);
    setLoans((current) => current.map((loan) => loan.id === loanId ? response.loan : loan));
  };
  const returnLoan = async (loanId: string) => {
    await api.returnLoan(loanId);
    setLoans((current) => current.filter((loan) => loan.id !== loanId));
  };

  return (
    <div className="page">
      <div className="page-heading"><BuildingBankRegular /><div><Text className="eyebrow">STAFF TOOLS / CIRCULATION</Text><Title3>Staff Circulation</Title3><Text>Issue, renew, and return library items while keeping member accounts up to date.</Text></div></div>
      <div className="kpi-grid kpi-grid--three">
        <Card className="kpi-card"><PersonRegular /><Text>Selected member</Text><Title3>{member?.name ?? 'Maya Chen'}</Title3><Text>{member?.memberId ?? 'M-10482'}</Text></Card>
        <Card className="kpi-card"><Text>Active loans</Text><Title3>{loans.length || value?.length || 2} / 3</Title3><Text>One loan slot available</Text></Card>
        <Card className="kpi-card"><Text>Next due</Text><Title3>Dec 21</Title3><Text>The Midnight Library</Text></Card>
      </div>
      <Card>
        <CardHeader header={<Title3>Member loans</Title3>} action={<Badge>{loans.length} active</Badge>} />
        <Table aria-label="Member loans">
          <TableHeader><TableRow><TableHeaderCell>Copy barcode</TableHeaderCell><TableHeaderCell>Title</TableHeaderCell><TableHeaderCell>Status</TableHeaderCell><TableHeaderCell>Due date</TableHeaderCell><TableHeaderCell>Action</TableHeaderCell></TableRow></TableHeader>
          <TableBody>
            {(loans.length ? loans : value ?? []).map((loan) => (
              <TableRow key={loan.id}>
                <TableCell>{loan.copyId}</TableCell><TableCell><Text weight="semibold">{loan.title}</Text></TableCell>
                <TableCell><Badge color={loan.status === 'Renewable' ? 'success' : 'warning'}>{loan.status === 'Renewable' ? 'Renewable' : 'Checked out'}</Badge></TableCell>
                <TableCell>{loan.dueDate}</TableCell>
                <TableCell><div className="table-actions">{loan.status === 'Renewable' ? <Button icon={<ArrowClockwiseRegular />} onClick={() => void renew(loan.id)}>Renew</Button> : <Button icon={<ArrowRightRegular />} onClick={() => void returnLoan(loan.id)}>Return</Button>}</div></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
      <Card>
        <CardHeader header={<Title3>Process a circulation action</Title3>} action={<Badge>Member M-10482</Badge>} />
        <form className="staff-form" onSubmit={(event) => event.preventDefault()}>
          <Field label="Copy barcode" validationState="warning" validationMessage="Confirm the barcode against the physical item"><Input value={barcode} onChange={(_, data) => setBarcode(data.value)} /></Field>
          <div className="table-actions"><Button type="button" appearance="primary" onClick={() => void issue()}>Issue copy</Button><Button type="button" onClick={() => void renew(loans[1]?.id ?? 'loan-braiding')} icon={<ArrowClockwiseRegular />}>Renew copy</Button><Button type="button" onClick={() => void returnLoan(loans[0]?.id ?? 'loan-midnight')} icon={<ArrowRightRegular />}>Return copy</Button></div>
        </form>
      </Card>
    </div>
  );
}
