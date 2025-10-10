import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BrainCircuit, DollarSign, Users } from 'lucide-react';
import StatCard from '@/components/dashboard/stat-card';
import ReportChart from '@/components/dashboard/report-chart';
import AttendanceChart from '@/components/dashboard/attendance-chart';
import { attendanceData, incomeData } from '@/lib/mock-data';
import DataAnalysisClient from '@/components/dashboard/data-analysis-client';

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-3xl font-headline font-bold">Dashboard</h1>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <StatCard 
          title="Total Income"
          value="GH₵125,430.50"
          icon={<DollarSign className="h-4 w-4 text-muted-foreground" />}
          description="+20.1% from last month"
        />
        <StatCard 
          title="Total Attendance"
          value="12,345"
          icon={<Users className="h-4 w-4 text-muted-foreground" />}
          description="+180 from last month"
        />
        <StatCard 
          title="New Members"
          value="+23"
          icon={<Users className="h-4 w-4 text-muted-foreground" />}
          description="+5 this month"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Income Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <ReportChart data={incomeData} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Attendance Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <AttendanceChart data={attendanceData} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center gap-2">
          <BrainCircuit className="h-6 w-6 text-primary" />
          <CardTitle className="font-headline">AI Data Anomaly Analysis</CardTitle>
        </CardHeader>
        <CardContent>
          <DataAnalysisClient />
        </CardContent>
      </Card>
    </div>
  );
}
