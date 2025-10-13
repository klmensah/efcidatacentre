
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tither } from '@/lib/types';
import { format } from 'date-fns';
import { Timestamp } from 'firebase/firestore';

const TithersTable = ({ data, summary }: { data: Tither[], summary?: any }) => {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Date</TableHead>
          <TableHead>Branch</TableHead>
          <TableHead>Membership ID</TableHead>
          <TableHead className="text-right">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.map((row) => (
          <TableRow key={row.id}>
            <TableCell>{format((row.date as Timestamp).toDate(), 'PPP')}</TableCell>
            <TableCell>{(row as any).branchName || 'N/A'}</TableCell>
            <TableCell>{row.membershipId}</TableCell>
            <TableCell className="text-right">GHS {row.amount.toFixed(2)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
      {summary && summary.totalTithers !== undefined && (
        <TableFooter>
            <TableRow>
                <TableCell colSpan={3} className="text-right font-bold">Total</TableCell>
                <TableCell className="text-right font-bold">GHS {summary.totalTithers.toFixed(2)}</TableCell>
            </TableRow>
        </TableFooter>
      )}
    </Table>
  );
};

export default TithersTable;
