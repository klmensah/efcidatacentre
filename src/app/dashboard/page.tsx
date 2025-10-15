
'use client';
import { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { DollarSign, ArrowLeftRight, HandCoins, Users, Loader2, Banknote, Landmark, TrendingUp, Gift } from 'lucide-react';
import StatCard from '@/components/dashboard/stat-card';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, collectionGroup, where, Timestamp } from 'firebase/firestore';
import { type UserProfile } from '@/firebase/auth/use-user';
import { IncomeRecord, Expenditure, Tither, ServiceData, MonthlyContribution, Member } from '@/lib/types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Line, LineChart, PieChart, Pie } from 'recharts';
import { ChartContainer, ChartTooltipContent, ChartConfig } from '@/components/ui/chart';
import { format, startOfMonth, getYear, getMonth, isToday, parseISO } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { useToast } from '@/hooks/use-toast';
import useSWR from 'swr';

const chartConfig = {
  value: {
    label: "Amount",
    color: "hsl(var(--chart-1))",
  },
  attendance: {
    label: "People",
    color: "hsl(var(--chart-2))",
  }
} satisfies ChartConfig;

const aggregateDataByMonth = (records: any[], dateField: string, valueField: string | ((rec: any) => number), dataKey: string = 'value') => {
    if (!records) return [];

    const monthlyData = new Map<string, number>();

    records.forEach(record => {
        if (!record[dateField] || !record[dateField].toDate) return;
        const date = record[dateField].toDate();
        const monthKey = format(startOfMonth(date), 'MMM yyyy');
        const value = typeof valueField === 'function' ? valueField(record) : record[valueField];
        
        monthlyData.set(monthKey, (monthlyData.get(monthKey) || 0) + value);
    });

    const sortedKeys = Array.from(monthlyData.keys()).sort((a, b) => new Date(a).getTime() - new Date(b).getTime());

    return sortedKeys.map(key => ({
        month: key,
        [dataKey]: monthlyData.get(key) || 0
    }));
};

const fetcher = (query: any) => useCollection(query);

export default function DashboardPage() {
  const { profile, isProfileLoading } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();

  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(null);

  const currentYear = getYear(new Date());
  const yearStartDate = new Date(currentYear, 0, 1);
  const yearEndDate = new Date(currentYear, 11, 31, 23, 59, 59);

  const usersQuery = useMemoFirebase(() => {
    if (isProfileLoading || !firestore || profile?.role !== 'admin') return null;
    return collection(firestore, 'users');
  }, [firestore, profile?.role, isProfileLoading]);

  const { data: users, isLoading: isLoadingUsers } = useCollection<UserProfile>(usersQuery);
  
  const branchOptions = useMemo(() => {
    if (isProfileLoading || !users) return [];
    const branches = users
        .map(user => ({ name: user.branchName, id: user.branchId }))
        .filter((branch): branch is {name: string, id: string} => !!branch.name && !!branch.id && branch.id !== 'admin');
    
    const uniqueBranches = Array.from(new Map(branches.map(item => [item.id, item])).values());
    return uniqueBranches;
  }, [users, isProfileLoading]);
  
  useEffect(() => {
    if (profile?.role === 'branch' && profile.branchId) {
        setSelectedBranchId(profile.branchId);
    }
  }, [profile]);

  useEffect(() => {
    if (profile?.role === 'admin' && branchOptions.length > 0) {
      setSelectedBranchId(branchOptions[0].id);
    }
  }, [branchOptions, profile?.role]);

  const incomeQuery = useMemoFirebase(() => {
    if (!firestore || !selectedBranchId) return null;
    return query(
      collection(firestore, 'branches', selectedBranchId, 'income'),
      where('serviceDate', '>=', Timestamp.fromDate(yearStartDate)),
      where('serviceDate', '<=', Timestamp.fromDate(yearEndDate))
    );
  }, [firestore, selectedBranchId]);

  const expenditureQuery = useMemoFirebase(() => {
    if (!firestore || !selectedBranchId) return null;
    return query(
      collection(firestore, 'branches', selectedBranchId, 'expenditures'),
      where('paymentDate', '>=', Timestamp.fromDate(yearStartDate)),
      where('paymentDate', '<=', Timestamp.fromDate(yearEndDate))
    );
  }, [firestore, selectedBranchId]);
  
  const tithersQuery = useMemoFirebase(() => {
    if (!firestore || !selectedBranchId) return null;
    return query(
      collection(firestore, 'branches', selectedBranchId, 'tithers'),
      where('date', '>=', Timestamp.fromDate(yearStartDate)),
      where('date', '<=', Timestamp.fromDate(yearEndDate))
    );
  }, [firestore, selectedBranchId]);

  const servicesQuery = useMemoFirebase(() => {
    if (!firestore || !selectedBranchId) return null;
    return query(
      collection(firestore, 'branches', selectedBranchId, 'service_data'),
      where('serviceDate', '>=', Timestamp.fromDate(yearStartDate)),
      where('serviceDate', '<=', Timestamp.fromDate(yearEndDate))
    );
  }, [firestore, selectedBranchId]);

  const contributionsQuery = useMemoFirebase(() => {
    if (!firestore || !selectedBranchId) return null;
     return query(
      collection(firestore, 'branches', selectedBranchId, 'monthly_contributions'),
      where('depositDate', '>=', Timestamp.fromDate(yearStartDate)),
      where('depositDate', '<=', Timestamp.fromDate(yearEndDate))
    );
  }, [firestore, selectedBranchId]);
  
  const membersQuery = useMemoFirebase(() => {
    if (!firestore || isProfileLoading) return null;
    if (profile && profile.role === 'admin') {
      return collectionGroup(firestore, 'members');
    }
    if (profile && profile.role === 'branch' && profile.branchId) {
      return collection(firestore, 'branches', profile.branchId, 'members');
    }
    return null;
  }, [firestore, profile, isProfileLoading]);

  // SWR for members to re-fetch periodically
  const { data: members, isLoading: isLoadingMembers } = useSWR(membersQuery, fetcher, {
    refreshInterval: 60000 * 60, // Refresh every hour
  });

  const todaysBirthdays = useMemo(() => {
    if (!members) return [];
    return members.filter(member => {
        if (!member.dateOfBirth) return false;
        
        let dob: Date;
        if (member.dateOfBirth instanceof Timestamp) {
            dob = member.dateOfBirth.toDate();
        } else if (typeof member.dateOfBirth === 'string') {
            dob = parseISO(member.dateOfBirth);
        } else {
            return false;
        }
        
        const today = new Date();
        return dob.getDate() === today.getDate() && dob.getMonth() === today.getMonth();
    });
  }, [members]);
  

  // Data Hooks
  const { data: incomeRecords, isLoading: isLoadingIncome } = useCollection<IncomeRecord>(incomeQuery);
  const { data: expenditureRecords, isLoading: isLoadingExpenditure } = useCollection<Expenditure>(expenditureQuery);
  const { data: titherRecords, isLoading: isLoadingTithers } = useCollection<Tither>(tithersQuery);
  const { data: serviceRecords, isLoading: isLoadingServices } = useCollection<ServiceData>(servicesQuery);
  const { data: contributionRecords, isLoading: isLoadingContributions } = useCollection<MonthlyContribution>(contributionsQuery);

  const totalIncome = useMemo(() => 
    incomeRecords?.reduce((sum, record) => sum + record.firstOffering + record.secondOffering + record.childrenOffering + record.tithes + record.covenantOffering + record.thanksgivingOffering + record.specialDonations, 0) ?? 0,
    [incomeRecords]
  );
  
  const totalExpenditure = useMemo(() => 
    expenditureRecords?.reduce((sum, record) => sum + record.amount, 0) ?? 0,
    [expenditureRecords]
  );

  const totalContributions = useMemo(() =>
    contributionRecords?.reduce((sum, record) => sum + record.contributionAmount, 0) ?? 0,
    [contributionRecords]
  );

  const balance = useMemo(() =>
    totalIncome - (totalExpenditure + totalContributions),
    [totalIncome, totalExpenditure, totalContributions]
  );

  const tithersChartData = useMemo(() => aggregateDataByMonth(titherRecords, 'date', 'amount'), [titherRecords]);
  
  const attendanceChartData = useMemo(() => aggregateDataByMonth(serviceRecords, 'serviceDate', (rec) => rec.attendance.total, 'attendance'), [serviceRecords]);

  const peakTithers = useMemo(() => {
    if (!tithersChartData || tithersChartData.length === 0) return { month: 'N/A', value: 0 };
    return tithersChartData.reduce((max, current) => current.value > max.value ? current : max, tithersChartData[0]);
  }, [tithersChartData]);

  const peakAttendance = useMemo(() => {
    if (!attendanceChartData || attendanceChartData.length === 0) return { month: 'N/A', attendance: 0 };
    return attendanceChartData.reduce((max, current) => current.attendance > max.attendance ? current : max, attendanceChartData[0]);
  }, [attendanceChartData]);


  const incomeChartData = useMemo(() => aggregateDataByMonth(incomeRecords, 'serviceDate', (rec) => rec.firstOffering + rec.secondOffering + rec.childrenOffering + rec.tithes + rec.covenantOffering + rec.thanksgivingOffering + rec.specialDonations), [incomeRecords]);
  const expenditureChartData = useMemo(() => aggregateDataByMonth(expenditureRecords, 'paymentDate', 'amount'), [expenditureRecords]);
  
  const isLoadingData = isLoadingIncome || isLoadingExpenditure || isLoadingTithers || isLoadingServices || isLoadingContributions || isLoadingMembers;

  if (isProfileLoading || (profile?.role === 'admin' && isLoadingUsers)) {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  const branchName = profile?.role === 'admin' 
    ? (branchOptions.find(b => b.id === selectedBranchId)?.name) 
    : profile?.branchName;

  const handleSendGreeting = (memberName: string) => {
    toast({
        title: "Greeting Sent!",
        description: `A birthday message has been sent to ${memberName}.`
    });
  }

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
                <CardDescription>Select a branch to view their key metrics and data for the current year ({currentYear}).</CardDescription>
            </CardHeader>
            <CardContent>
                <Select onValueChange={setSelectedBranchId} value={selectedBranchId || ''}>
                    <SelectTrigger className="w-full md:w-1/3">
                        <SelectValue placeholder="Select a branch..." />
                    </SelectTrigger>
                    <SelectContent>
                        {branchOptions.map(branch => (
                            <SelectItem key={branch.id} value={branch.id}>{branch.name}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </CardContent>
        </Card>
      )}

      
      {selectedBranchId ? (
          isLoadingData ? (
             <div className="flex justify-center items-center h-40">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                <p className="ml-4 text-muted-foreground">Loading branch data...</p>
            </div>
          ) : (
             <div className="flex flex-col gap-8">
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    <div className="lg:col-span-2 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        <StatCard 
                            title="Total Income"
                            value={`GHS ${totalIncome.toFixed(2)}`}
                            icon={<DollarSign className="h-4 w-4 text-muted-foreground" />}
                            description={`YTD for ${currentYear}`}
                            valueClassName="text-green-600"
                        />
                        <StatCard 
                            title="Total Expenditure"
                            value={`GHS ${totalExpenditure.toFixed(2)}`}
                            icon={<ArrowLeftRight className="h-4 w-4 text-muted-foreground" />}
                            description={`YTD for ${currentYear}`}
                            valueClassName="text-red-600"
                        />
                        <StatCard 
                            title="Monthly Contributions"
                            value={`GHS ${totalContributions.toFixed(2)}`}
                            icon={<Landmark className="h-4 w-4 text-muted-foreground" />}
                            description={`YTD for ${currentYear}`}
                            valueClassName="text-orange-600"
                        />
                        <StatCard 
                            title="Net Balance"
                            value={`GHS ${balance.toFixed(2)}`}
                            icon={<Banknote className="h-4 w-4 text-muted-foreground" />}
                            description={`YTD for ${currentYear}`}
                            valueClassName={balance >= 0 ? "text-blue-600" : "text-orange-600"}
                        />
                        <StatCard 
                            title="Peak Tithes"
                            value={`GHS ${peakTithers.value.toFixed(2)}`}
                            icon={<HandCoins className="h-4 w-4 text-muted-foreground" />}
                            description={`In ${peakTithers.month}`}
                        />
                        <StatCard 
                            title="Peak Attendance"
                            value={peakAttendance.attendance.toLocaleString()}
                            icon={<Users className="h-4 w-4 text-muted-foreground" />}
                            description={`In ${peakAttendance.month}`}
                        />
                    </div>
                     <Card className="lg:col-span-1">
                        <CardHeader>
                            <CardTitle className="font-headline flex items-center gap-2">
                                <Gift className="h-5 w-5 text-primary" />
                                Today's Birthdays
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {todaysBirthdays.length > 0 ? (
                                todaysBirthdays.map(member => (
                                    <div key={member.id} className="flex items-center justify-between gap-4">
                                        <div className="flex items-center gap-3">
                                            <Avatar className="h-9 w-9">
                                                <AvatarImage src={member.passportPhotoUrl} alt={member.fullName} />
                                                <AvatarFallback>{member.fullName.charAt(0)}</AvatarFallback>
                                            </Avatar>
                                            <div>
                                                <p className="font-medium text-sm">{member.fullName}</p>
                                                <p className="text-xs text-muted-foreground">{member.branchName}</p>
                                            </div>
                                        </div>
                                        <Button size="sm" variant="outline" onClick={() => handleSendGreeting(member.fullName)}>
                                            Send Greetings
                                        </Button>
                                    </div>
                                ))
                            ) : (
                                <p className="text-sm text-muted-foreground text-center py-4">No birthdays today.</p>
                            )}
                        </CardContent>
                    </Card>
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
                                    <YAxis tickFormatter={(val) => `GHS${(val/1000).toLocaleString()}k`} width={80} />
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
                                    <YAxis tickFormatter={(val) => `GHS${(val/1000).toLocaleString()}k`} width={80} />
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
                           <ChartContainer config={chartConfig} className="min-h-[200px] w-full flex items-center justify-center">
                                <PieChart>
                                    <Tooltip content={<ChartTooltipContent nameKey="month" />} />
                                    <Pie data={tithersChartData} dataKey="value" nameKey="month" cx="50%" cy="50%" outerRadius={80} fill="hsl(var(--chart-2))" />
                                </PieChart>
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
                                    <Line type="monotone" dataKey="attendance" stroke="hsl(var(--chart-2))" strokeWidth={2} dot={false} />
                                </LineChart>
                            </ChartContainer>
                        </CardContent>
                    </Card>
                </div>
             </div>
          )
      ) : profile?.role === 'admin' && (
        <div className="flex justify-center items-center h-40">
          <p className="text-muted-foreground">Please select a branch to view its data.</p>
        </div>
      )}


    </div>
  );
}

    