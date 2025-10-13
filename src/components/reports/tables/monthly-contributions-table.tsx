
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { MonthlyContribution } from '@/lib/types';
import { format } from 'date-fns';
import { Timestamp } from 'firebase/firestore';

const MonthlyContributionsTable = ({ data, summary }: { data: MonthlyContribution[], summary: any }) => {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Month/Year</TableHead>
          <TableHead>Branch</TableHead>
          <TableHead>Deposited By</TableHead>
          <TableHead className="text-right">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.map((row) => (
          <TableRow key={row.id}>
            <TableCell>{format((row.monthYear as Timestamp).toDate(), 'MMMM yyyy')}</TableCell>
            <TableCell>{(row as any).branchName || 'N/A'}</TableCell>
            <TableCell>{row.depositedBy}</TableCell>
            <TableCell className="text-right">GHS {row.contributionAmount.toFixed(2)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        <TableRow>
            <TableCell colSpan={3} className="text-right font-bold">Total</TableCell>
            <TableCell className="text-right font-bold">GHS {summary.totalContributions.toFixed(2)}</TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  );
};

export default MonthlyContributionsTable;
