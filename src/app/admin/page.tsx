
'use client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BrainCircuit, DollarSign, Shield, Users } from 'lucide-react';
import StatCard from '@/components/dashboard/stat-card';
import ReportChart from '@/components/dashboard/report-chart';
import AttendanceChart from '@/components/dashboard/attendance-chart';
import { attendanceData, incomeData } from '@/lib/mock-data';
import DataAnalysisClient from '@/components/dashboard/data-analysis-client';
import { useAppStore } from '@/hooks/use-store';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

export default function AdminDashboardPage() {
  const { userRole } = useAppStore();

  if (userRole !== 'admin') {
    return (
        <div className="flex items-center justify-center h-full">
            <Alert variant="destructive" className="max-w-md">
                <Shield className="h-4 w-4" />
                <AlertTitle>Access Denied</AlertTitle>
                <AlertDescription>
                    You do not have permission to view this page. Please switch to an admin role.
                </AlertDescription>
            </Alert>
        </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-3xl font-headline font-bold">Admin Dashboard</h1>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <StatCard 
          title="Total Income (All Branches)"
          value="GH₵125,430.50"
          icon={<DollarSign className="h-4 w-4 text-muted-foreground" />}
          description="+20.1% from last month"
        />
        <StatCard 
          title="Total Attendance (All Branches)"
          value="12,345"
          icon={<Users className="h-4 w-4 text-muted-foreground" />}
          description="+180 from last month"
        />
        <StatCard 
          title="Total New Members (All Branches)"
          value="+23"
          icon={<Users className="h-4 w-4 text-muted-foreground" />}
          description="+5 this month"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Consolidated Income Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <ReportChart data={incomeData} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Consolidated Attendance Overview</CardTitle>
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
