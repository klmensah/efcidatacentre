
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ServiceData } from '@/lib/types';
import { format } from 'date-fns';
import { Timestamp } from 'firebase/firestore';

const ServiceDataTable = ({ data }: { data: ServiceData[] }) => {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Service Date</TableHead>
          <TableHead>Branch</TableHead>
          <TableHead>Service Type</TableHead>
          <TableHead>Preacher</TableHead>
          <TableHead className="text-right">Attendance</TableHead>
          <TableHead>Sermon Title</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.map((row) => (
          <TableRow key={row.id}>
            <TableCell>{format((row.serviceDate as Timestamp).toDate(), 'PPP')}</TableCell>
            <TableCell>{(row as any).branchName}</TableCell>
            <TableCell className="capitalize">{row.serviceType.replace(/_/g, ' ')}</TableCell>
            <TableCell>{row.preacher}</TableCell>
            <TableCell className="text-right">{row.attendance.total}</TableCell>
            <TableCell>{row.sermon.title}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
};

export default ServiceDataTable;
