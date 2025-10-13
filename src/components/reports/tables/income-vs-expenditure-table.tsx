
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const IncomeVsExpenditureTable = ({ data, summary }: { data: any[], summary: any }) => {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Metric</TableHead>
          <TableHead className="text-right">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell className="font-medium">Total Income</TableCell>
          <TableCell className="text-right text-green-600">GHS {summary.totalIncome.toFixed(2)}</TableCell>
        </TableRow>
        <TableRow>
          <TableCell className="font-medium">Total Expenditure</TableCell>
          <TableCell className="text-right text-red-600">GHS {summary.totalExpenditure.toFixed(2)}</TableCell>
        </TableRow>
        <TableRow className="font-bold bg-muted">
          <TableCell>Net Balance</TableCell>
          <TableCell className="text-right">GHS {summary.net.toFixed(2)}</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  );
};

export default IncomeVsExpenditureTable;
