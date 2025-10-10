import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BrainCircuit, DollarSign, Users } from 'lucide-react';
import StatCard from '@/components/dashboard/stat-card';
import ReportChart from '@/components/dashboard/report-chart';
import AttendanceChart from '@/components/dashboard/attendance-chart';
import { attendanceData, incomeData } from '@/lib/mock-data';
import DataAnalysisClient from '@/components/dashboard/data-analysis-client';
import Link from 'next/link';

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-3xl font-headline font-bold">Branch Dashboard</h1>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <StatCard 
          title="Today's Income"
          value="GH₵1,430.50"
          icon={<DollarSign className="h-4 w-4 text-muted-foreground" />}
          description="From today's service"
        />
        <StatCard 
          title="Today's Attendance"
          value="145"
          icon={<Users className="h-4 w-4 text-muted-foreground" />}
          description="+10 from last service"
        />
        <StatCard 
          title="New Members"
          value="+3"
          icon={<Users className="h-4 w-4 text-muted-foreground" />}
          description="Joined today"
        />
      </div>

      <Card>
        <CardHeader>
            <CardTitle className="font-headline">Quick Actions</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Link href="/services" className="bg-primary/10 text-primary p-4 rounded-lg text-center hover:bg-primary/20 transition-colors">
                <p className="font-semibold">Log Service</p>
            </Link>
            <Link href="/income" className="bg-primary/10 text-primary p-4 rounded-lg text-center hover:bg-primary/20 transition-colors">
                <p className="font-semibold">Log Income</p>
            </Link>
            <Link href="/expenditures" className="bg-primary/10 text-primary p-4 rounded-lg text-center hover:bg-primary/20 transition-colors">
                <p className="font-semibold">Log Expenditure</p>
            </Link>
             <Link href="/members" className="bg-primary/10 text-primary p-4 rounded-lg text-center hover:bg-primary/20 transition-colors">
                <p className="font-semibold">Add Member</p>
            </Link>
        </CardContent>
      </Card>

    </div>
  );
}
