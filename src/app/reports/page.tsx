
'use client';
import { useState, useMemo, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { format } from "date-fns"
import { Calendar as CalendarIcon, Download } from "lucide-react"

import { cn } from "@/lib/utils"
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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { useUser, useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { type UserProfile } from '@/firebase/auth/use-user';
import { collection } from 'firebase/firestore';

const FormSchema = z.object({
  reportType: z.enum(['income_summary', 'expenditure_summary', 'income_vs_expenditure', 'tithers', 'monthly_contributions']),
  branch: z.string().optional(),
  startDate: z.date({
    required_error: "A start date is required.",
  }),
  endDate: z.date({
    required_error: "An end date is required.",
  }),
});

export default function ReportsPage() {
  const [isGenerated, setIsGenerated] = useState(false);
  const { toast } = useToast();
  const [isStartDatePickerOpen, setStartDatePickerOpen] = useState(false);
  const [isEndDatePickerOpen, setEndDatePickerOpen] = useState(false);
  const { profile } = useUser();
  const userRole = profile?.role;
  const firestore = useFirestore();

  const usersQuery = useMemoFirebase(() => {
    if (!firestore || userRole !== 'admin') return null;
    return collection(firestore, 'users');
  }, [firestore, userRole]);

  const { data: users } = useCollection<UserProfile>(usersQuery);

  const branchOptions = useMemo(() => {
    if (!users) return [];
    const branchNames = users
        .map(user => user.branchName)
        .filter((name): name is string => !!name && name !== 'Admin');
    return [...new Set(branchNames)];
  }, [users]);


  const form = useForm<z.infer<typeof FormSchema>>({
    resolver: zodResolver(FormSchema),
  });

  function onSubmit(data: z.infer<typeof FormSchema>) {
    console.log(data);
    setIsGenerated(true);
    toast({
      title: "Report Generated",
      description: `Your report from ${format(data.startDate, "PPP")} to ${format(data.endDate, "PPP")} is ready.`,
    });
  }

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-3xl font-headline font-bold">Generate Reports</h1>
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">Report Criteria</CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 items-end">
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
                          <SelectItem value="income_summary">Income Summary</SelectItem>
                          <SelectItem value="expenditure_summary">Expenditure Summary</SelectItem>
                          <SelectItem value="income_vs_expenditure">Income vs Expenditure</SelectItem>
                          <SelectItem value="tithers">Tithers Report</SelectItem>
                          <SelectItem value="monthly_contributions">Monthly Contributions</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 {userRole === 'admin' && (
                  <FormField
                    control={form.control}
                    name="branch"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Branch</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a branch" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="all">All Branches</SelectItem>
                            {branchOptions.map(branchName => (
                              <SelectItem key={branchName} value={branchName}>{branchName}</SelectItem>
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
                  name="startDate"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>Start Date</FormLabel>
                      <Popover open={isStartDatePickerOpen} onOpenChange={setStartDatePickerOpen}>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant={"outline"}
                              className={cn(
                                "pl-3 text-left font-normal",
                                !field.value && "text-muted-foreground"
                              )}
                            >
                              {field.value ? (
                                format(field.value, "PPP")
                              ) : (
                                <span>Pick a date</span>
                              )}
                              <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            captionLayout="dropdown-buttons"
                            fromYear={new Date().getFullYear() - 10}
                            toYear={new Date().getFullYear()}
                            selected={field.value}
                            onSelect={(date) => {
                                field.onChange(date)
                                setStartDatePickerOpen(false)
                            }}
                            disabled={(date) =>
                              date > new Date() || date < new Date("1900-01-01")
                            }
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 <FormField
                  control={form.control}
                  name="endDate"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>End Date</FormLabel>
                      <Popover open={isEndDatePickerOpen} onOpenChange={setEndDatePickerOpen}>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant={"outline"}
                              className={cn(
                                "pl-3 text-left font-normal",
                                !field.value && "text-muted-foreground"
                              )}
                            >
                              {field.value ? (
                                format(field.value, "PPP")
                              ) : (
                                <span>Pick a date</span>
                              )}
                              <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            captionLayout="dropdown-buttons"
                            fromYear={new Date().getFullYear() - 10}
                            toYear={new Date().getFullYear()}
                            selected={field.value}
                            onSelect={(date) => {
                                field.onChange(date)
                                setEndDatePickerOpen(false)
                            }}
                            disabled={(date) =>
                              date > new Date() || date < new Date("1900-01-01")
                            }
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="flex justify-between items-center">
                <Button type="submit">Generate Report</Button>
                <div className="flex gap-2">
                    <Button variant="outline" disabled={!isGenerated}>
                        <Download className="mr-2 h-4 w-4" />
                        Export PDF
                    </Button>
                    <Button variant="outline" disabled={!isGenerated}>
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
              </CardHeader>
              <CardContent>
                  <div className="p-8 border-dashed border-2 rounded-lg text-center text-muted-foreground">
                      <p>Report preview would be displayed here.</p>
                  </div>
              </CardContent>
          </Card>
      )}
    </div>
  );
}
