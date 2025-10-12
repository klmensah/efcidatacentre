
'use client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DollarSign, Users, Loader2 } from 'lucide-react';
import StatCard from '@/components/dashboard/stat-card';
import Link from 'next/link';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where, Timestamp, limit, orderBy } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { ServiceData, IncomeRecord } from '@/lib/types';
import { format } from 'date-fns';


export default function DashboardPage() {
  const { profile } = useUser();
  const firestore = useFirestore();
  const [latestService, setLatestService] = useState<ServiceData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const servicesQuery = useMemoFirebase(() => {
    if (!firestore || !profile?.branchId) return null;
    return query(
      collection(firestore, 'branches', profile.branchId, 'service_data'),
      orderBy('serviceDate', 'desc'),
      limit(1)
    );
  }, [firestore, profile?.branchId]);

  const { data: latestServiceData, isLoading: isLoadingService } = useCollection<ServiceData>(servicesQuery);

  const incomeQuery = useMemoFirebase(() => {
    if (!firestore || !profile?.branchId || !latestService?.serviceDate) return null;
    return query(
      collection(firestore, 'branches', profile.branchId, 'income'),
      where('serviceDate', '==', latestService.serviceDate),
      limit(1)
    )
  }, [firestore, profile?.branchId, latestService?.serviceDate]);
  
  const { data: incomeData, isLoading: isLoadingIncome } = useCollection<IncomeRecord>(incomeQuery);


  useEffect(() => {
    if (latestServiceData && latestServiceData.length > 0) {
      setLatestService(latestServiceData[0]);
    } else if (!isLoadingService) {
      // If there's no service data and we're not loading, there's no latest service.
      setLatestService(null);
    }
  }, [latestServiceData, isLoadingService]);

  useEffect(() => {
    // Determine loading state. If service is loading, we are loading.
    // If service is done loading but we don't have a latest service, we are also done (no income to fetch).
    // If we have a service, then the loading state depends on the income query.
    if (isLoadingService) {
      setIsLoading(true);
    } else if (!latestService) {
      setIsLoading(false);
    } else {
      setIsLoading(isLoadingIncome);
    }
  }, [isLoadingService, isLoadingIncome, latestService]);

  const todayIncome = incomeData?.[0] ? 
    (incomeData[0].firstOffering + incomeData[0].secondOffering + incomeData[0].childrenOffering + incomeData[0].tithes + incomeData[0].covenantOffering + incomeData[0].thanksgivingOffering + incomeData[0].specialDonations)
    : 0;

  const todayAttendance = latestService?.attendance.total ?? 0;
  const newMembers = latestService?.attendance.firstTimers ?? 0;

  if (isLoading) {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }
  
  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-baseline justify-between">
        <h1 className="text-3xl font-headline font-bold">{profile?.branchName || 'Branch'} Dashboard</h1>
        {latestService && <p className="text-sm text-muted-foreground">Latest data from {format((latestService.serviceDate as Timestamp).toDate(), "PPP")}</p>}
      </div>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <StatCard 
          title="Latest Service Income"
          value={`GH₵${todayIncome.toFixed(2)}`}
          icon={<DollarSign className="h-4 w-4 text-muted-foreground" />}
          description={latestService ? `From ${format((latestService.serviceDate as Timestamp).toDate(), "PPP")} service` : "No service data"}
        />
        <StatCard 
          title="Latest Service Attendance"
          value={todayAttendance.toString()}
          icon={<Users className="h-4 w-4 text-muted-foreground" />}
           description={latestService ? `On ${format((latestService.serviceDate as Timestamp).toDate(), "PPP")}`: "No service data"}
        />
        <StatCard 
          title="First Timers"
          value={`+${newMembers}`}
          icon={<Users className="h-4 w-4 text-muted-foreground" />}
          description={latestService ? `On ${format((latestService.serviceDate as Timestamp).toDate(), "PPP")}`: "No service data"}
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
