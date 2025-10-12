'use client';
import { useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, AlertCircle, Sparkles } from 'lucide-react';
import { runDataAnomalyAnalysis } from '@/app/actions';
import { type AnalyzeDataAnomaliesInput, type AnalyzeDataAnomaliesOutput } from '@/ai/flows/analyze-data-anomalies';
import { useToast } from '@/hooks/use-toast';
import { subMonths, getMonth, getYear } from 'date-fns';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collectionGroup, query, where, Timestamp } from 'firebase/firestore';
import { IncomeRecord, Expenditure, ServiceData } from '@/lib/types';


const FormSchema = z.object({
  reportType: z.enum(['income_summary', 'expenditure_summary', 'attendance']),
});

export default function DataAnalysisClient() {
  const [analysisResult, setAnalysisResult] = useState<AnalyzeDataAnomaliesOutput | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const firestore = useFirestore();

  const timeRange = useMemo(() => {
    const now = new Date();
    const twoMonthsAgo = subMonths(now, 2);
    const startOfTwoMonthsAgo = new Date(twoMonthsAgo.getFullYear(), twoMonthsAgo.getMonth(), 1);
    return { now, startOfTwoMonthsAgo };
  }, []);

  const incomeQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(
      collectionGroup(firestore, 'income'),
      where('serviceDate', '>=', Timestamp.fromDate(timeRange.startOfTwoMonthsAgo))
    );
  }, [firestore, timeRange.startOfTwoMonthsAgo]);

  const expenditureQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(
      collectionGroup(firestore, 'expenditures'),
       where('paymentDate', '>=', Timestamp.fromDate(timeRange.startOfTwoMonthsAgo))
    );
  }, [firestore, timeRange.startOfTwoMonthsAgo]);

  const serviceDataQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(
      collectionGroup(firestore, 'service_data'),
       where('serviceDate', '>=', Timestamp.fromDate(timeRange.startOfTwoMonthsAgo))
    );
  }, [firestore, timeRange.startOfTwoMonthsAgo]);

  const { data: incomeRecords } = useCollection<IncomeRecord>(incomeQuery);
  const { data: expenditureRecords } = useCollection<Expenditure>(expenditureQuery);
  const { data: serviceRecords } = useCollection<ServiceData>(serviceDataQuery);

  const form = useForm<z.infer<typeof FormSchema>>({
    resolver: zodResolver(FormSchema),
  });

  async function onSubmit(data: z.infer<typeof FormSchema>) {
    setIsLoading(true);
    setAnalysisResult(null);

    const { now } = timeRange;
    const currentMonth = getMonth(now);
    const currentYear = getYear(now);
    const prevMonthDate = subMonths(now, 1);
    const prevMonth = getMonth(prevMonthDate);
    const prevYear = getYear(prevMonthDate);

    let reportData = '';
    let previousReportData = '';
    let analysisType: AnalyzeDataAnomaliesInput['reportType'] | null = null;


    try {
        switch (data.reportType) {
            case 'income_summary': 
                analysisType = 'income';
                const currentMonthIncome = incomeRecords?.filter(r => getMonth((r.serviceDate as Timestamp).toDate()) === currentMonth && getYear((r.serviceDate as Timestamp).toDate()) === currentYear);
                const prevMonthIncome = incomeRecords?.filter(r => getMonth((r.serviceDate as Timestamp).toDate()) === prevMonth && getYear((r.serviceDate as Timestamp).toDate()) === prevYear);
                reportData = JSON.stringify(currentMonthIncome);
                previousReportData = JSON.stringify(prevMonthIncome);
                break;
            
            case 'attendance': 
                analysisType = 'attendance';
                const currentMonthAttendance = serviceRecords?.filter(r => getMonth((r.serviceDate as Timestamp).toDate()) === currentMonth && getYear((r.serviceDate as Timestamp).toDate()) === currentYear).map(r => r.attendance);
                const prevMonthAttendance = serviceRecords?.filter(r => getMonth((r.serviceDate as Timestamp).toDate()) === prevMonth && getYear((r.serviceDate as Timestamp).toDate()) === prevYear).map(r => r.attendance);
                reportData = JSON.stringify(currentMonthAttendance);
                previousReportData = JSON.stringify(prevMonthAttendance);
                break;
            
            case 'expenditure_summary': 
                analysisType = 'expenditures';
                const currentMonthExpenditures = expenditureRecords?.filter(r => getMonth((r.paymentDate as Timestamp).toDate()) === currentMonth && getYear((r.paymentDate as Timestamp).toDate()) === currentYear);
                const prevMonthExpenditures = expenditureRecords?.filter(r => getMonth((r.paymentDate as Timestamp).toDate()) === prevMonth && getYear((r.paymentDate as Timestamp).toDate()) === prevYear);
                reportData = JSON.stringify(currentMonthExpenditures);
                previousReportData = JSON.stringify(prevMonthExpenditures);
                break;
        }
        
        if (!reportData || reportData === '[]' || !analysisType) {
            toast({
                variant: 'destructive',
                title: 'Not Enough Data',
                description: `There is no data for the current month for the selected report type, or analysis is not supported for this type.`,
            });
            setIsLoading(false);
            return;
        }

        const analysisInput: AnalyzeDataAnomaliesInput = {
            reportType: analysisType,
            reportData,
            previousReportData,
        };

        const result = await runDataAnomalyAnalysis(analysisInput);
        setAnalysisResult(result);

    } catch (error) {
      console.error(error);
      toast({
        variant: "destructive",
        title: "Analysis Failed",
        description: "An error occurred while analyzing the data. Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <p className="text-muted-foreground">
        Select a report type to analyze for anomalies. The AI will identify unusual patterns and provide suggestions based on the current and previous month's data.
      </p>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="flex items-end gap-4">
          <FormField
            control={form.control}
            name="reportType"
            render={({ field }) => (
              <FormItem className="flex-1">
                <FormLabel>Report Type</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a report type..." />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="income_summary">Income Summary</SelectItem>
                    <SelectItem value="expenditure_summary">Expenditure Summary</SelectItem>
                    <SelectItem value="attendance">Attendance</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Analyzing...
              </>
            ) : (
              'Analyze Data'
            )}
          </Button>
        </form>
      </Form>

      {analysisResult && (
        <div className="grid md:grid-cols-2 gap-4 mt-4">
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertTitle className="font-headline">Anomalies Detected</AlertTitle>
            <AlertDescription>
              {analysisResult.anomalies.length > 0 ? (
                <ul className="list-disc pl-5 mt-2 space-y-1">
                  {analysisResult.anomalies.map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2">No significant anomalies were detected in the data.</p>
              )}
            </AlertDescription>
          </Alert>
          <Alert>
            <Sparkles className="h-4 w-4" />
            <AlertTitle className="font-headline">AI Suggestions</AlertTitle>
            <AlertDescription>
             {analysisResult.suggestions.length > 0 ? (
                <ul className="list-disc pl-5 mt-2 space-y-1">
                    {analysisResult.suggestions.map((item, index) => (
                    <li key={index}>{item}</li>
                    ))}
                </ul>
                ) : (
                <p className="mt-2">No specific suggestions at this time.</p>
                )}
            </AlertDescription>
          </Alert>
        </div>
      )}
    </div>
  );
}
