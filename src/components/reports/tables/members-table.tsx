
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Member } from '@/lib/types';

const MembersTable = ({ data }: { data: Member[] }) => {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Membership #</TableHead>
          <TableHead>Branch</TableHead>
          <TableHead>Full Name</TableHead>
          <TableHead>Phone</TableHead>
          <TableHead>Department</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.map((row) => (
          <TableRow key={row.id}>
            <TableCell>{row.membershipNumber}</TableCell>
            <TableCell>{(row as any).branchName || 'N/A'}</TableCell>
            <TableCell>{row.fullName}</TableCell>
            <TableCell>{row.contact.phone}</TableCell>
            <TableCell>{row.department || 'N/A'}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
};

export default MembersTable;
