
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { IncomeRecord } from '@/lib/types';
import { format } from 'date-fns';
import { Timestamp } from 'firebase/firestore';

const IncomeSummaryTable = ({ data, summary }: { data: IncomeRecord[], summary: any }) => {
  const getTotalIncome = (record: IncomeRecord) => {
    return record.firstOffering + record.secondOffering + record.childrenOffering + record.tithes + record.covenantOffering + record.thanksgivingOffering + record.specialDonations;
  }
  
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Service Date</TableHead>
          <TableHead>Branch</TableHead>
          <TableHead>Service Type</TableHead>
          <TableHead className="text-right">1st Offering</TableHead>
          <TableHead className="text-right">2nd Offering</TableHead>
          <TableHead className="text-right">Children</TableHead>
          <TableHead className="text-right">Tithes</TableHead>
          <TableHead className="text-right">Covenant</TableHead>
          <TableHead className="text-right">Thanksgiving</TableHead>
          <TableHead className="text-right">Special</TableHead>
          <TableHead className="text-right">Total Income</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.map((row) => (
          <TableRow key={row.id}>
            <TableCell>{format((row.serviceDate as Timestamp).toDate(), 'PP')}</TableCell>
            <TableCell>{(row as any).branchName || 'N/A'}</TableCell>
            <TableCell className="capitalize">{row.serviceType.replace(/_/g, ' ')}</TableCell>
            <TableCell className="text-right">{row.firstOffering.toFixed(2)}</TableCell>
            <TableCell className="text-right">{row.secondOffering.toFixed(2)}</TableCell>
            <TableCell className="text-right">{row.childrenOffering.toFixed(2)}</TableCell>
            <TableCell className="text-right">{row.tithes.toFixed(2)}</TableCell>
            <TableCell className="text-right">{row.covenantOffering.toFixed(2)}</TableCell>
            <TableCell className="text-right">{row.thanksgivingOffering.toFixed(2)}</TableCell>
            <TableCell className="text-right">{row.specialDonations.toFixed(2)}</TableCell>
            <TableCell className="text-right font-bold">GHS {getTotalIncome(row).toFixed(2)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
       <TableFooter>
        <TableRow>
            <TableCell colSpan={10} className="text-right font-bold">Total</TableCell>
            <TableCell className="text-right font-bold">GHS {summary.totalIncome.toFixed(2)}</TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  );
};

export default IncomeSummaryTable;
