
'use client';
import { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { DollarSign, ArrowLeftRight, HandCoins, Users, Loader2 } from 'lucide-react';
import StatCard from '@/components/dashboard/stat-card';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where, Timestamp, orderBy, limit, collectionGroup, getDocs } from 'firebase/firestore';
import { type UserProfile } from '@/firebase/auth/use-user';
import { IncomeRecord, Expenditure, Tither, ServiceData } from '@/lib/types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Line, LineChart } from 'recharts';
import { ChartContainer, ChartTooltipContent } from '@/components/ui/chart';
import { format, startOfMonth } from 'date-fns';

const chartConfig = {
  value: {
    label: "Amount",
    color: "hsl(var(--chart-1))",
  },
  attendance: {
    label: "People",
    color: "hsl(var(--chart-2))",
  }
};

const aggregateDataByMonth = (records: any[], dateField: string, valueField: string | ((rec: any) => number)) => {
    if (!records) return [];

    const monthlyData = new Map<string, number>();

    records.forEach(record => {
        if (!record[dateField]) return;
        const date = (record[dateField] as Timestamp).toDate();
        const monthKey = format(startOfMonth(date), 'MMM yyyy');
        const value = typeof valueField === 'function' ? valueField(record) : record[valueField];
        
        monthlyData.set(monthKey, (monthlyData.get(monthKey) || 0) + value);
    });

    const sortedKeys = Array.from(monthlyData.keys()).sort((a, b) => new Date(a).getTime() - new Date(b).getTime());

    return sortedKeys.map(key => ({
        month: key,
        value: monthlyData.get(key) || 0
    }));
};

export default function DashboardPage() {
  const { profile, isProfileLoading } = useUser();
  const firestore = useFirestore();

  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(null);

  const usersQuery = useMemoFirebase(() => {
    if (isProfileLoading || !firestore || profile?.role !== 'admin') return null;
    return collection(firestore, 'users');
  }, [firestore, profile?.role, isProfileLoading]);

  const { data: users, isLoading: isLoadingUsers } = useCollection<UserProfile>(usersQuery);
  
  const isAllBranches = selectedBranchId === 'all';
  
  // Queries
  const incomeQuery = useMemoFirebase(() => {
    if (!firestore || !selectedBranchId) return null;
    return isAllBranches ? collectionGroup(firestore, 'income') : collection(firestore, 'branches', selectedBranchId, 'income');
  }, [firestore, selectedBranchId, isAllBranches]);

  const expenditureQuery = useMemoFirebase(() => {
    if (!firestore || !selectedBranchId) return null;
    return isAllBranches ? collectionGroup(firestore, 'expenditures') : collection(firestore, 'branches', selectedBranchId, 'expenditures');
  }, [firestore, selectedBranchId, isAllBranches]);
  
  const tithersQuery = useMemoFirebase(() => {
    if (!firestore || !selectedBranchId) return null;
    return isAllBranches ? collectionGroup(firestore, 'tithers') : collection(firestore, 'branches', selectedBranchId, 'tithers');
  }, [firestore, selectedBranchId, isAllBranches]);

  const servicesQuery = useMemoFirebase(() => {
    if (!firestore || !selectedBranchId) return null;
    return isAllBranches ? collectionGroup(firestore, 'service_data') : collection(firestore, 'branches', selectedBranchId, 'service_data');
  }, [firestore, selectedBranchId, isAllBranches]);

  // Data Hooks
  const { data: incomeRecords, isLoading: isLoadingIncome } = useCollection<IncomeRecord>(incomeQuery);
  const { data: expenditureRecords, isLoading: isLoadingExpenditure } = useCollection<Expenditure>(expenditureQuery);
  const { data: titherRecords, isLoading: isLoadingTithers } = useCollection<Tither>(tithersQuery);
  const { data: serviceRecords, isLoading: isLoadingServices } = useCollection<ServiceData>(servicesQuery);


  const branchOptions = useMemo(() => {
    if (!users) return [];
    const branches = users
        .map(user => ({ name: user.branchName, id: user.branchId }))
        .filter((branch): branch is {name: string, id: string} => !!branch.name && !!branch.id && branch.id !== 'admin');
    
    const uniqueBranches = Array.from(new Map(branches.map(item => [item.id, item])).values());
    return uniqueBranches;
  }, [users]);
  
  useEffect(() => {
    if (profile?.role === 'branch' && profile.branchId) {
        setSelectedBranchId(profile.branchId);
    }
  }, [profile]);
  
  const totalIncome = useMemo(() => 
    incomeRecords?.reduce((sum, record) => sum + record.firstOffering + record.secondOffering + record.childrenOffering + record.tithes + record.covenantOffering + record.thanksgivingOffering + record.specialDonations, 0) ?? 0,
    [incomeRecords]
  );
  
  const totalExpenditure = useMemo(() => 
    expenditureRecords?.reduce((sum, record) => sum + record.amount, 0) ?? 0,
    [expenditureRecords]
  );

  const totalTithes = useMemo(() =>
    titherRecords?.reduce((sum, record) => sum + record.amount, 0) ?? 0,
    [titherRecords]
  );

   const totalAttendance = useMemo(() =>
    serviceRecords?.reduce((sum, record) => sum + record.attendance.total, 0) ?? 0,
    [serviceRecords]
  );

  const incomeChartData = useMemo(() => aggregateDataByMonth(incomeRecords, 'serviceDate', (rec) => rec.firstOffering + rec.secondOffering + rec.childrenOffering + rec.tithes + rec.covenantOffering + rec.thanksgivingOffering + rec.specialDonations), [incomeRecords]);
  const expenditureChartData = useMemo(() => aggregateDataByMonth(expenditureRecords, 'paymentDate', 'amount'), [expenditureRecords]);
  const tithersChartData = useMemo(() => aggregateDataByMonth(titherRecords, 'date', 'amount'), [titherRecords]);
  const attendanceChartData = useMemo(() => aggregateDataByMonth(serviceRecords, 'serviceDate', (rec) => rec.attendance.total), [serviceRecords]);

  const isLoadingData = isLoadingIncome || isLoadingExpenditure || isLoadingTithers || isLoadingServices;

  if (isProfileLoading || (profile?.role === 'admin' && isLoadingUsers)) {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  const branchName = profile?.role === 'admin' 
    ? (selectedBranchId === 'all' ? 'All Branches' : branchOptions.find(b => b.id === selectedBranchId)?.name) 
    : profile?.branchName;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-baseline justify-between">
        <h1 className="text-3xl font-headline font-bold">
            {profile?.role === 'admin' ? "Admin Dashboard" : `${profile?.branchName || 'Branch'} Dashboard`}
        </h1>
        {profile?.role === 'admin' && branchName && <p className="text-sm text-muted-foreground">Viewing data for {branchName}</p>}
      </div>

       {profile?.role === 'admin' && (
          <Card>
            <CardHeader>
                <CardTitle className='font-headline'>Branch Data Viewer</CardTitle>
                <CardDescription>Select a branch to view their key metrics and data.</CardDescription>
            </CardHeader>
            <CardContent>
                <Select onValueChange={setSelectedBranchId} value={selectedBranchId || ''}>
                    <SelectTrigger className="w-full md:w-1/3">
                        <SelectValue placeholder="Select a branch..." />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All Branches (Consolidated)</SelectItem>
                        {branchOptions.map(branch => (
                            <SelectItem key={branch.id} value={branch.id}>{branch.name}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </CardContent>
        </Card>
      )}

      
      {selectedBranchId && (
          isLoadingData ? (
             <div className="flex justify-center items-center h-40">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                <p className="ml-4 text-muted-foreground">Loading branch data...</p>
            </div>
          ) : (
             <div className="flex flex-col gap-8">
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <StatCard 
                        title="Total Income"
                        value={`GH₵${totalIncome.toFixed(2)}`}
                        icon={<DollarSign className="h-4 w-4 text-muted-foreground" />}
                    />
                    <StatCard 
                        title="Total Expenditure"
                        value={`GH₵${totalExpenditure.toFixed(2)}`}
                        icon={<ArrowLeftRight className="h-4 w-4 text-muted-foreground" />}
                    />
                    <StatCard 
                        title="Total Tithes Paid"
                        value={`GH₵${totalTithes.toFixed(2)}`}
                        icon={<HandCoins className="h-4 w-4 text-muted-foreground" />}
                    />
                    <StatCard 
                        title="Total Attendance"
                        value={totalAttendance.toLocaleString()}
                        icon={<Users className="h-4 w-4 text-muted-foreground" />}
                    />
                </div>
                 
                <div className="grid gap-4 md:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle className='font-headline'>Monthly Income</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <ChartContainer config={chartConfig} className="min-h-[200px] w-full">
                                <BarChart data={incomeChartData}>
                                    <CartesianGrid vertical={false} />
                                    <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} fontSize={12} />
                                    <YAxis tickFormatter={(val) => `GH₵${val/1000}k`} />
                                    <Tooltip content={<ChartTooltipContent />} />
                                    <Bar dataKey="value" fill="hsl(var(--chart-1))" radius={4} />
                                </BarChart>
                            </ChartContainer>
                        </CardContent>
                    </Card>
                     <Card>
                        <CardHeader>
                            <CardTitle className='font-headline'>Monthly Expenditure</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <ChartContainer config={chartConfig} className="min-h-[200px] w-full">
                                <BarChart data={expenditureChartData}>
                                    <CartesianGrid vertical={false} />
                                    <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} fontSize={12} />
                                    <YAxis tickFormatter={(val) => `GH₵${val/1000}k`} />
                                    <Tooltip content={<ChartTooltipContent />} />
                                    <Bar dataKey="value" fill="hsl(var(--destructive))" radius={4} />
                                </BarChart>
                            </ChartContainer>
                        </CardContent>
                    </Card>
                     <Card>
                        <CardHeader>
                            <CardTitle className='font-headline'>Monthly Tithes</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <ChartContainer config={chartConfig} className="min-h-[200px] w-full">
                                <BarChart data={tithersChartData}>
                                    <CartesianGrid vertical={false} />
                                    <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} fontSize={12} />
                                    <YAxis tickFormatter={(val) => `GH₵${val/1000}k`} />
                                    <Tooltip content={<ChartTooltipContent />} />
                                    <Bar dataKey="value" fill="hsl(var(--chart-2))" radius={4} />
                                </BarChart>
                            </ChartContainer>
                        </CardContent>
                    </Card>
                     <Card>
                        <CardHeader>
                            <CardTitle className='font-headline'>Monthly Attendance</CardTitle>
                        </CardHeader>
                        <CardContent>
                           <ChartContainer config={chartConfig} className="min-h-[200px] w-full">
                                <LineChart data={attendanceChartData}>
                                    <CartesianGrid vertical={false} />
                                    <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} fontSize={12} />
                                    <YAxis />
                                    <Tooltip content={<ChartTooltipContent />} />
                                    <Line type="monotone" dataKey="value" stroke="hsl(var(--chart-2))" strokeWidth={2} dot={false} />
                                </LineChart>
                            </ChartContainer>
                        </CardContent>
                    </Card>
                </div>
             </div>
          )
      )}


    </div>
  );
}
