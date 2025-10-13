
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tither } from '@/lib/types';
import { format } from 'date-fns';
import { Timestamp } from 'firebase/firestore';

const TithersTable = ({ data }: { data: Tither[] }) => {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Date</TableHead>
          <TableHead>Branch</TableHead>
          <TableHead>Membership ID</TableHead>
          <TableHead>Name</TableHead>
          <TableHead className="text-right">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.map((row) => (
          <TableRow key={row.id}>
            <TableCell>{format((row.date as Timestamp).toDate(), 'PPP')}</TableCell>
            <TableCell>{(row as any).branchName || 'N/A'}</TableCell>
            <TableCell>{row.membershipId}</TableCell>
            <TableCell>{row.memberName}</TableCell>
            <TableCell className="text-right">GH₵{row.amount.toFixed(2)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
};

export default TithersTable;

    