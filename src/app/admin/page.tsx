
'use client';
import { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { DollarSign, HandCoins, ArrowLeftRight, Loader2, Users } from 'lucide-react';
import StatCard from '@/components/dashboard/stat-card';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where, Timestamp } from 'firebase/firestore';
import { type UserProfile } from '@/firebase/auth/use-user';
import { IncomeRecord, Expenditure, Tither } from '@/lib/types';
import AccessDenied from '@/components/access-denied';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { ChartContainer, ChartTooltipContent } from '@/components/ui/chart';

const chartConfig = {
  value: {
    label: "Amount",
    color: "hsl(var(--chart-1))",
  },
}

export default function AdminDashboardPage() {
  const { profile, isProfileLoading } = useUser();
  const firestore = useFirestore();

  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(null);
  
  const usersQuery = useMemoFirebase(() => {
    if (!firestore || profile?.role !== 'admin') return null;
    return collection(firestore, 'users');
  }, [firestore, profile?.role]);

  const { data: users, isLoading: isLoadingUsers } = useCollection<UserProfile>(usersQuery);

  const branchOptions = useMemo(() => {
    if (!users) return [];
    const branches = users
        .map(user => ({ name: user.branchName, id: user.branchId }))
        .filter((branch): branch is {name: string, id: string} => !!branch.name && !!branch.id && branch.id !== 'admin');
    
    const uniqueBranches = Array.from(new Map(branches.map(item => [item.id, item])).values());
    return uniqueBranches;
  }, [users]);
  
  const incomeQuery = useMemoFirebase(() => {
    if (!firestore || !selectedBranchId) return null;
    return query(collection(firestore, 'branches', selectedBranchId, 'income'));
  }, [firestore, selectedBranchId]);

  const expenditureQuery = useMemoFirebase(() => {
    if (!firestore || !selectedBranchId) return null;
    return query(collection(firestore, 'branches', selectedBranchId, 'expenditures'));
  }, [firestore, selectedBranchId]);

  const tithersQuery = useMemoFirebase(() => {
    if (!firestore || !selectedBranchId) return null;
    return query(collection(firestore, 'branches', selectedBranchId, 'tithers'));
  }, [firestore, selectedBranchId]);

  const { data: incomeRecords, isLoading: isLoadingIncome } = useCollection<IncomeRecord>(incomeQuery);
  const { data: expenditureRecords, isLoading: isLoadingExpenditures } = useCollection<Expenditure>(expenditureQuery);
  const { data: titherRecords, isLoading: isLoadingTithers } = useCollection<Tither>(titherRecordsQuery);

  const totalIncome = useMemo(() => 
    incomeRecords?.reduce((sum, record) => sum + record.firstOffering + record.secondOffering + record.childrenOffering + record.tithes + record.covenantOffering + record.thanksgivingOffering + record.specialDonations, 0) || 0,
    [incomeRecords]
  );
  
  const totalExpenditure = useMemo(() => 
    expenditureRecords?.reduce((sum, record) => sum + record.amount, 0) || 0,
    [expenditureRecords]
  );

  const totalTithes = useMemo(() =>
    incomeRecords?.reduce((sum, record) => sum + record.tithes, 0) || 0,
    [incomeRecords]
  );

  const chartData = [
      { name: "Income", value: totalIncome, fill: "hsl(var(--chart-1))"},
      { name: "Expenditure", value: totalExpenditure, fill: "hsl(var(--destructive))"},
      { name: "Tithes", value: totalTithes, fill: "hsl(var(--chart-2))"},
  ]
  
  const isLoadingData = isLoadingIncome || isLoadingExpenditures || isLoadingTithers;

  if (isProfileLoading || isLoadingUsers) {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (profile?.role !== 'admin') {
    return <AccessDenied message="You do not have permission to view this page. Please switch to an admin role to see the consolidated dashboard." />;
  }

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-3xl font-headline font-bold">Admin Dashboard</h1>
      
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
                    {branchOptions.map(branch => (
                        <SelectItem key={branch.id} value={branch.id}>{branch.name}</SelectItem>
                    ))}
                </SelectContent>
            </Select>
          </CardContent>
      </Card>
      
      {selectedBranchId && (
          isLoadingData ? (
             <div className="flex justify-center items-center h-40">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                <p className="ml-4 text-muted-foreground">Loading branch data...</p>
            </div>
          ) : (
             <div className="flex flex-col gap-8">
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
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
                    title="Total Tithes"
                    value={`GH₵${totalTithes.toFixed(2)}`}
                    icon={<HandCoins className="h-4 w-4 text-muted-foreground" />}
                    />
                </div>

                 <Card>
                    <CardHeader>
                        <CardTitle className="font-headline">Financial Summary</CardTitle>
                    </CardHeader>
                    <CardContent>
                         <div className="h-[300px] w-full">
                            <ChartContainer config={chartConfig} className="min-h-[200px] w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                <BarChart accessibilityLayer data={chartData}>
                                    <XAxis
                                    dataKey="name"
                                    stroke="hsl(var(--foreground))"
                                    fontSize={12}
                                    tickLine={false}
                                    axisLine={false}
                                    />
                                    <YAxis
                                    stroke="hsl(var(--foreground))"
                                    fontSize={12}
                                    tickLine={false}
                                    axisLine={false}
                                    tickFormatter={(value) => `GH₵${value / 1000}k`}
                                    />
                                    <Tooltip cursor={{fill: 'hsl(var(--muted))'}} content={<ChartTooltipContent />} />
                                    <Bar dataKey="value" radius={[4, 4, 0, 0]} />
                                </BarChart>
                                </ResponsiveContainer>
                            </ChartContainer>
                        </div>
                    </CardContent>
                </Card>
             </div>
          )
      )}


    </div>
  );
}
