
'use client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ReportData } from '@/lib/types';
import ServiceDataTable from './tables/service-data-table';
import IncomeSummaryTable from './tables/income-summary-table';
import ExpenditureSummaryTable from './tables/expenditure-summary-table';
import IncomeVsExpenditureTable from './tables/income-vs-expenditure-table';
import MonthlyContributionsTable from './tables/monthly-contributions-table';
import TithersTable from './tables/tithers-table';
import MembersTable from './tables/members-table';

interface ReportPreviewProps {
  reportData: ReportData;
}

const ReportPreview = ({ reportData }: ReportPreviewProps) => {
  const { reportType, period, data, summary } = reportData;

  const renderTable = () => {
    switch (reportType) {
      case 'service_data':
        return <ServiceDataTable data={data} />;
      case 'income_summary':
        return <IncomeSummaryTable data={data} summary={summary} />;
      case 'expenditure_summary':
          return <ExpenditureSummaryTable data={data} summary={summary} />;
      case 'income_vs_expenditure':
          return <IncomeVsExpenditureTable data={data} summary={summary} />;
      case 'monthly_contributions':
          return <MonthlyContributionsTable data={data} summary={summary} />;
      case 'tithers':
          return <TithersTable data={data} summary={summary} />;
      case 'members':
          return <MembersTable data={data} />;
      default:
        return <p>Report type not supported for preview.</p>;
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline capitalize">{reportType.replace(/_/g, ' ')} Report</CardTitle>
        <CardDescription>{period}</CardDescription>
      </CardHeader>
      <CardContent>
        {data.length > 0 ? renderTable() : (
            <div className="p-8 border-dashed border-2 rounded-lg text-center text-muted-foreground">
                <p>No data found for the selected criteria.</p>
            </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ReportPreview;
