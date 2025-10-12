
'use client';
import { useState, useMemo, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Download, Loader2, BarChart, LineChart } from "lucide-react"
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useUser, useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { type UserProfile } from '@/firebase/auth/use-user';
import { collection } from 'firebase/firestore';

const FormSchema = z.object({
  reportType: z.enum(['service_data', 'income_summary', 'expenditure_summary', 'income_vs_expenditure', 'monthly_contributions', 'tithers', 'members']),
  periodType: z.enum(['monthly', 'quarterly']),
  year: z.string().min(4, "Year is required."),
  month: z.string().optional(),
  quarter: z.string().optional(),
  branchId: z.string().optional(),
}).refine(data => {
    if (data.periodType === 'monthly') return !!data.month;
    if (data.periodType === 'quarterly') return !!data.quarter;
    return true;
}, {
    message: "Please select a month or quarter.",
    path: ["month"]
});

const currentYear = new Date().getFullYear();
const years = Array.from({ length: 10 }, (_, i) => (currentYear - i).toString());
const months = [
    { label: 'January', value: '0' }, { label: 'February', value: '1' }, { label: 'March', value: '2' },
    { label: 'April', value: '3' }, { label: 'May', value: '4' }, { label: 'June', value: '5' },
    { label: 'July', value: '6' }, { label: 'August', value: '7' }, { label: 'September', value: '8' },
    { label: 'October', value: '9' }, { label: 'November', value: '10' }, { label: 'December', value: '11' },
];
const quarters = [
    { label: 'Q1 (Jan-Mar)', value: '1' },
    { label: 'Q2 (Apr-Jun)', value: '2' },
    { label: 'Q3 (Jul-Sep)', value: '3' },
    { label: 'Q4 (Oct-Dec)', value: '4' },
];

export default function ReportsPage() {
  const [isGenerated, setIsGenerated] = useState(false);
  const [reportData, setReportData] = useState<any>(null);
  const { toast } = useToast();
  const { profile } = useUser();
  const firestore = useFirestore();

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


  const form = useForm<z.infer<typeof FormSchema>>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
        year: currentYear.toString(),
    }
  });

  const periodType = form.watch('periodType');

  useEffect(() => {
    form.reset({
        ...form.getValues(),
        month: undefined,
        quarter: undefined
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [periodType]);


  function onSubmit(data: z.infer<typeof FormSchema>) {
    console.log(data);
    // Here you would fetch data from Firestore based on the criteria
    // For now, we will just simulate it.
    
    // Logic to determine start and end dates from form data
    let startDate, endDate;
    const year = parseInt(data.year);
    if(data.periodType === 'monthly' && data.month) {
        const month = parseInt(data.month);
        startDate = new Date(year, month, 1);
        endDate = new Date(year, month + 1, 0);
    } else if (data.periodType === 'quarterly' && data.quarter) {
        const quarter = parseInt(data.quarter);
        const startMonth = (quarter - 1) * 3;
        startDate = new Date(year, startMonth, 1);
        endDate = new Date(year, startMonth + 3, 0);
    }

    if(!startDate || !endDate) {
        toast({ title: "Invalid Period", description: "Please select a valid reporting period.", variant: "destructive"});
        return;
    }

    setReportData({
        type: data.reportType,
        period: `${data.periodType} - ${data.month || `Q${data.quarter}`} ${data.year}`,
        // Dummy data for preview
        preview: `Preview for ${data.reportType.replace(/_/g, ' ')}`,
    });
    
    setIsGenerated(true);
    toast({
      title: "Report Generated",
      description: `Your report is ready for preview and export.`,
    });
  }

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-3xl font-headline font-bold">Generate Reports</h1>
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">Report Criteria</CardTitle>
          <CardDescription>Select criteria to generate and export your report.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-6 items-end">
                <FormField
                  control={form.control}
                  name="reportType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Report Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a report type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="service_data">Service Data</SelectItem>
                          <SelectItem value="income_summary">Income Summary</SelectItem>
                          <SelectItem value="expenditure_summary">Expenditure Summary</SelectItem>
                          <SelectItem value="income_vs_expenditure">Income vs. Expenditure</SelectItem>
                          <SelectItem value="monthly_contributions">Monthly Contributions</SelectItem>
                          <SelectItem value="tithers">Tithers Report</SelectItem>
                          <SelectItem value="members">Member Directory</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 {profile?.role === 'admin' && (
                  <FormField
                    control={form.control}
                    name="branchId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Branch</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                                {isLoadingUsers ? <Loader2 className='h-4 w-4 animate-spin' /> : <SelectValue placeholder="Select a branch" />}
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="all">All Branches</SelectItem>
                            {branchOptions.map(branch => (
                              <SelectItem key={branch.id} value={branch.id}>{branch.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
                 <FormField
                    control={form.control}
                    name="periodType"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Period</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                            <SelectTrigger>
                                <SelectValue placeholder="Select period type" />
                            </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                            <SelectItem value="monthly">Monthly</SelectItem>
                            <SelectItem value="quarterly">Quarterly</SelectItem>
                            </SelectContent>
                        </Select>
                        <FormMessage />
                        </FormItem>
                    )}
                />

                {periodType === 'monthly' && (
                     <FormField
                        control={form.control}
                        name="month"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Month</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <FormControl><SelectTrigger><SelectValue placeholder="Select month" /></SelectTrigger></FormControl>
                                    <SelectContent>
                                        {months.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                )}
                {periodType === 'quarterly' && (
                     <FormField
                        control={form.control}
                        name="quarter"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Quarter</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <FormControl><SelectTrigger><SelectValue placeholder="Select quarter" /></SelectTrigger></FormControl>
                                    <SelectContent>
                                        {quarters.map(q => <SelectItem key={q.value} value={q.value}>{q.label}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                )}

                <FormField
                    control={form.control}
                    name="year"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Year</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl><SelectTrigger><SelectValue placeholder="Select year" /></SelectTrigger></FormControl>
                                <SelectContent>
                                    {years.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}
                                </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                    )}
                />
              </div>
              <div className="flex justify-between items-center pt-4">
                <Button type="submit">Generate Report</Button>
                <div className="flex gap-2">
                    <Button variant="outline" disabled={!isGenerated} onClick={() => toast({title: "Coming Soon!", description: "PDF export will be available in a future update."})}>
                        <Download className="mr-2 h-4 w-4" />
                        Export PDF
                    </Button>
                    <Button variant="outline" disabled={!isGenerated} onClick={() => toast({title: "Coming Soon!", description: "CSV export will be available in a future update."})}>
                        <Download className="mr-2 h-4 w-4" />
                        Export CSV
                    </Button>
                </div>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
      {isGenerated && (
          <Card>
              <CardHeader>
                  <CardTitle className='font-headline'>Report Preview</CardTitle>
                  <CardDescription>{reportData.period}</CardDescription>
              </CardHeader>
              <CardContent>
                  <div className="p-8 border-dashed border-2 rounded-lg text-center text-muted-foreground flex flex-col items-center justify-center min-h-[200px]">
                      <BarChart className="h-12 w-12 mb-4" />
                      <p className="font-semibold">{reportData.type.replace(/_/g, ' ')}</p>
                      <p>Report preview would be displayed here.</p>
                  </div>
              </CardContent>
          </Card>
      )}
    </div>
  );
}

    