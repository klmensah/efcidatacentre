'use client';
import { useState, useMemo, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Download, Loader2, Sparkles } from "lucide-react"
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
import { ReportData } from '@/lib/types';
import { generateReportData } from '@/lib/reports';
import ReportPreview from '@/components/reports/report-preview';
import { downloadAsCSV } from '@/lib/csv';
import { downloadAsPDF } from '@/lib/pdf';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import DataAnalysisClient from '@/components/dashboard/data-analysis-client';

const FormSchema = z.object({
  reportType: z.enum(['service_data', 'income_summary', 'expenditure_summary', 'income_vs_expenditure', 'monthly_contributions', 'tithers', 'members']),
  periodType: z.enum(['monthly', 'quarterly']),
  year: z.string().min(4, "Year is required."),
  month: z.string().optional(),
  quarter: z.string().optional(),
  branchId: z.string().min(1, "Please select a branch."),
}).refine(data => {
    if (data.reportType === 'members') return true;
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
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const { profile, isProfileLoading } = useUser();
  const firestore = useFirestore();

  const usersQuery = useMemoFirebase(() => {
    if (!firestore || profile?.role !== 'admin' || isProfileLoading) return null;
    return collection(firestore, 'users');
  }, [firestore, profile?.role, isProfileLoading]);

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
        branchId: profile?.role === 'admin' ? '' : profile?.branchId,
    }
  });

  const periodType = form.watch('periodType');
  const reportType = form.watch('reportType');

  useEffect(() => {
    form.reset({
        ...form.getValues(),
        month: undefined,
        quarter: undefined
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [periodType]);
  
  useEffect(() => {
    if (profile && profile.role !== 'admin' && profile.branchId) {
        form.setValue('branchId', profile.branchId);
    }
  }, [profile, form]);

  async function onSubmit(data: z.infer<typeof FormSchema>) {
    if (!firestore) return;
    setIsLoading(true);
    setIsGenerated(false);
    setReportData(null);
    
    try {
      const result = await generateReportData(firestore, data);
      if (result) {
        setReportData(result);
        setIsGenerated(true);
        toast({
            title: "Report Generated",
            description: `Your report is ready for preview and export.`,
        });
      }
    } catch (error: any) {
      console.error("Report generation failed: ", error);
      // Don't show toast here if it's a permission error, as the global listener will handle it.
      if (error.name !== 'FirebaseError') {
        toast({
            variant: "destructive",
            title: "Error Generating Report",
            description: error.message || "An unexpected error occurred.",
        });
      }
    } finally {
        setIsLoading(false);
    }
  }

  function handleExport(format: 'csv' | 'pdf') {
     if (!reportData) {
        toast({ title: "No report data", description: "Generate a report before exporting.", variant: "destructive"});
        return;
    }
    
    const title = `${reportType.replace(/_/g, ' ')} Report - ${reportData.period}`;
    const filename = `${reportType}_${new Date().toISOString().split('T')[0]}`;

    if (format === 'csv') {
        downloadAsCSV(reportData.data, filename);
        toast({ title: "Exported as CSV", description: "Your report has been downloaded."});
    } else {
        downloadAsPDF(title, reportData, filename);
        toast({ title: "Exported as PDF", description: "Your report has been downloaded."});
    }
  }

  const showPeriodSelectors = reportType !== 'members';
  const analysisReady = !isProfileLoading && !isLoadingUsers;

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-3xl font-headline font-bold">Reports & Analysis</h1>

      <Tabs defaultValue="reports" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="reports">Generate Reports</TabsTrigger>
            <TabsTrigger value="analysis" disabled={profile?.role !== 'admin'}>
                <Sparkles className="mr-2 h-4 w-4" />
                AI Analysis
            </TabsTrigger>
        </TabsList>
        <TabsContent value="reports">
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
                        {profile?.role === 'admin' ? (
                        <FormField
                            control={form.control}
                            name="branchId"
                            render={({ field }) => (
                            <FormItem>
                                <FormLabel>Branch</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl>
                                    <SelectTrigger>
                                        {isLoadingUsers ? <Loader2 className='h-4 w-4 animate-spin' /> : <SelectValue placeholder="Select a branch" />}
                                    </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                    {branchOptions.map(branch => (
                                    <SelectItem key={branch.id} value={branch.id}>{branch.name}</SelectItem>
                                    ))}
                                </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                            )}
                        />
                        ) : (
                            <FormItem>
                                <FormLabel>Branch</FormLabel>
                                <Input value={profile?.branchName || ''} disabled />
                            </FormItem>
                        )}
                        {showPeriodSelectors && <FormField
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
                        />}

                        {showPeriodSelectors && periodType === 'monthly' && (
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
                        {showPeriodSelectors && periodType === 'quarterly' && (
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

                        {showPeriodSelectors && <FormField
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
                        />}
                    </div>
                    <div className="flex justify-between items-center pt-4">
                        <Button type="submit" disabled={isLoading}>
                            {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin"/> Generating...</> : "Generate Report"}
                        </Button>
                        <div className="flex gap-2">
                            <Button variant="outline" disabled={!isGenerated} onClick={() => handleExport('pdf')}>
                                <Download className="mr-2 h-4 w-4" />
                                Export PDF
                            </Button>
                            <Button variant="outline" disabled={!isGenerated} onClick={() => handleExport('csv')}>
                                <Download className="mr-2 h-4 w-4" />
                                Export CSV
                            </Button>
                        </div>
                    </div>
                    </form>
                </Form>
                </CardContent>
            </Card>
        </TabsContent>
        <TabsContent value="analysis">
             <Card>
                <CardHeader>
                    <CardTitle className="font-headline">AI-Powered Data Anomaly Detection</CardTitle>
                    <CardDescription>Let AI analyze your branch data to find unusual patterns or potential issues.</CardDescription>
                </CardHeader>
                <CardContent>
                    {analysisReady ? <DataAnalysisClient /> : <div className="flex items-center justify-center h-40"><Loader2 className="h-6 w-6 animate-spin mr-2" /> <span>Loading analysis tool...</span></div>}
                </CardContent>
             </Card>
        </TabsContent>
      </Tabs>
      
      {isGenerated && reportData && (
          <ReportPreview reportData={reportData} />
      )}

      {isLoading && !isGenerated && (
        <div className="flex justify-center items-center h-40">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            <p className="ml-4 text-muted-foreground">Fetching report data...</p>
        </div>
      )}
    </div>
  );
}
