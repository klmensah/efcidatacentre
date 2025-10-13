
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Expenditure } from '@/lib/types';
import { format } from 'date-fns';
import { Timestamp } from 'firebase/firestore';

const ExpenditureSummaryTable = ({ data, summary }: { data: Expenditure[], summary: any }) => {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Approval Date</TableHead>
          <TableHead>Branch</TableHead>
          <TableHead>Description</TableHead>
          <TableHead>Type</TableHead>
          <TableHead className="text-right">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.map((row) => (
          <TableRow key={row.id}>
            <TableCell>{format((row.approvalDate as Timestamp).toDate(), 'PPP')}</TableCell>
            <TableCell>{(row as any).branchName || 'N/A'}</TableCell>
            <TableCell>{row.description}</TableCell>
            <TableCell className="capitalize">{row.expenditureType.replace(/_/g, ' ')}</TableCell>
            <TableCell className="text-right">GHS {row.amount.toFixed(2)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        <TableRow>
            <TableCell colSpan={4} className="text-right font-bold">Total</TableCell>
            <TableCell className="text-right font-bold">GHS {summary.totalExpenditure.toFixed(2)}</TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  );
};

export default ExpenditureSummaryTable;
