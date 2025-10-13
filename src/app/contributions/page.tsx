
'use client';
import { useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { format } from "date-fns"
import { Calendar as CalendarIcon, Calculator, Pencil, X, Loader2 } from "lucide-react"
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, addDoc, doc, updateDoc, Timestamp, query, where, getDocs, collectionGroup } from 'firebase/firestore';
import { MonthlyContribution, IncomeRecord } from '@/lib/types';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';


const FormSchema = z.object({
  monthYear: z.date({ required_error: "A month/year is required." }),
  totalIncome: z.coerce.number().min(0),
  contributionAmount: z.coerce.number().min(0),
  depositDate: z.date({ required_error: "A deposit date is required." }),
  receiptNumber: z.string().min(1, "Receipt number is required."),
  depositedBy: z.string().min(2, "Deposited by name is required."),
});


const defaultFormValues: Partial<z.infer<typeof FormSchema>> = {
    totalIncome: 0,
    contributionAmount: 0,
    receiptNumber: '',
    depositedBy: '',
};

export default function ContributionsPage() {
  const { toast } = useToast();
  const { profile } = useUser();
  const firestore = useFirestore();
  const [editingRecord, setEditingRecord] = useState<MonthlyContribution | null>(null);
  const [isMonthPickerOpen, setMonthPickerOpen] = useState(false);
  const [isDepositDatePickerOpen, setDepositDatePickerOpen] = useState(false);

  const form = useForm<z.infer<typeof FormSchema>>({
    resolver: zodResolver(FormSchema),
    defaultValues: defaultFormValues,
  });

  const contributionRecordsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    if (profile?.role === 'admin') {
      return query(collectionGroup(firestore, 'monthly_contributions'));
    }
    if (!profile?.branchId) return null;
    return collection(firestore, 'branches', profile.branchId, 'monthly_contributions');
  }, [firestore, profile?.branchId, profile?.role]);

  const { data: contributionRecords, isLoading: isLoadingRecords } = useCollection<MonthlyContribution>(contributionRecordsQuery);

  const isEditing = editingRecord !== null;

  async function handleCalculate() {
    const selectedMonthYear = form.getValues("monthYear");
    if (!selectedMonthYear || !firestore || !profile?.branchId) {
      toast({
        variant: "destructive",
        title: "Select Month/Year",
        description: "Please select a month and year to calculate the total income.",
      });
      return;
    }

    const targetMonth = selectedMonthYear.getMonth();
    const targetYear = selectedMonthYear.getFullYear();
    const startDate = new Date(targetYear, targetMonth, 1);
    const endDate = new Date(targetYear, targetMonth + 1, 0);

    const incomeQuery = query(
        collection(firestore, 'branches', profile.branchId, 'income'),
        where('serviceDate', '>=', Timestamp.fromDate(startDate)),
        where('serviceDate', '<=', Timestamp.fromDate(endDate))
    );

    try {
        const querySnapshot = await getDocs(incomeQuery);
        const monthlyIncomeRecords = querySnapshot.docs.map(doc => doc.data() as IncomeRecord);
        
        const totalIncome = monthlyIncomeRecords.reduce((sum, record) => 
            sum + record.firstOffering + record.secondOffering + record.childrenOffering + record.tithes + record.covenantOffering + record.thanksgivingOffering + record.specialDonations, 0);

        const contributionAmount = totalIncome * 0.20;

        form.setValue('totalIncome', totalIncome, { shouldValidate: true });
        form.setValue('contributionAmount', contributionAmount, { shouldValidate: true });

        toast({
            title: "Calculation Complete",
            description: `Total income for ${format(selectedMonthYear, 'MMMM yyyy')} is GH₵${totalIncome.toFixed(2)}. Contribution is GH₵${contributionAmount.toFixed(2)}.`,
        });
    } catch(e) {
        const permissionError = new FirestorePermissionError({
            path: `branches/${profile.branchId}/income`,
            operation: 'list',
        });
        errorEmitter.emit('permission-error', permissionError);
    }
  }

  function handleEdit(record: MonthlyContribution) {
    if (profile?.role === 'admin' || !record.id) return;
    setEditingRecord(record);
    form.reset({
        ...record,
        monthYear: (record.monthYear as Timestamp).toDate(),
        depositDate: (record.depositDate as Timestamp).toDate(),
    });
  }

  function handleCancelEdit() {
    setEditingRecord(null);
    form.reset(defaultFormValues as any);
  }

  function onSubmit(data: z.infer<typeof FormSchema>) {
    if (!firestore || !profile?.branchId) return;

    const recordData = { ...data, branchId: profile.branchId };
    
    if (isEditing && editingRecord?.id) {
        const docRef = doc(firestore, 'branches', profile.branchId, 'monthly_contributions', editingRecord.id);
        updateDoc(docRef, recordData)
            .then(() => {
                toast({
                    title: "Record Updated",
                    description: `Contribution for ${format(data.monthYear, "MMMM yyyy")} has been updated.`
                });
                handleCancelEdit();
            })
             .catch(serverError => {
                const permissionError = new FirestorePermissionError({
                    path: docRef.path,
                    operation: 'update',
                    requestResourceData: recordData,
                });
                errorEmitter.emit('permission-error', permissionError);
            });
    } else {
        const collectionRef = collection(firestore, 'branches', profile.branchId, 'monthly_contributions');
        addDoc(collectionRef, recordData)
            .then(() => {
                toast({
                  title: "Contribution Recorded",
                  description: `Contribution for ${format(data.monthYear, "MMMM yyyy")} has been successfully recorded.`,
                });
                form.reset(defaultFormValues as any);
            })
            .catch(serverError => {
                 const permissionError = new FirestorePermissionError({
                    path: collectionRef.path,
                    operation: 'create',
                    requestResourceData: recordData,
                });
                errorEmitter.emit('permission-error', permissionError);
            });
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-3xl font-headline font-bold">Monthly Contribution Summary</h1>
      
      {profile?.role === 'branch' ? (
        <Card className="flex-1">
          <CardHeader>
              <CardTitle className="font-headline">{isEditing ? 'Edit Contribution Record' : 'Log New Contribution'}</CardTitle>
              <CardDescription>{isEditing ? 'Modify the details of the contribution record.' : 'Enter details for a new monthly contribution.'}</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 items-end">
                      <FormField
                          control={form.control}
                          name="monthYear"
                          render={({ field }) => (
                              <FormItem className="flex flex-col">
                                  <FormLabel>Month / Year</FormLabel>
                                  <Popover open={isMonthPickerOpen} onOpenChange={setMonthPickerOpen}>
                                      <PopoverTrigger asChild>
                                          <FormControl>
                                              <Button variant="outline" className={cn("pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>
                                                  {field.value ? format(field.value, "MMMM yyyy") : <span>Pick a month</span>}
                                                  <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                              </Button>
                                          </FormControl>
                                      </PopoverTrigger>
                                      <PopoverContent className="w-auto p-0" align="start">
                                          <Calendar
                                              mode="single"
                                              selected={field.value}
                                              onSelect={(date) => {
                                                if (date) {
                                                  field.onChange(date);
                                                }
                                                setMonthPickerOpen(false);
                                              }}
                                              onMonthChange={field.onChange}
                                              captionLayout="dropdown-buttons"
                                              fromYear={2020}
                                              toYear={new Date().getFullYear()}
                                              disabled={(date) => date > new Date()}
                                              classNames={{
                                                day: "hidden",
                                                thead: "hidden",
                                                caption_label: "w-full",
                                                month: "w-full",
                                                months: "w-full",
                                                caption_dropdowns: "w-full flex justify-center gap-2",
                                                vhidden: "hidden"
                                              }}
                                          />
                                      </PopoverContent>
                                  </Popover>
                                  <FormMessage />
                              </FormItem>
                          )}
                      />
                      <Button type="button" variant="secondary" onClick={handleCalculate} className="mb-2">
                          <Calculator className="mr-2 h-4 w-4" />
                          Calculate
                      </Button>
                      <div />
                      <FormField control={form.control} name="totalIncome" render={({ field }) => (
                          <FormItem><FormLabel>Total Income</FormLabel><FormControl><Input type="number" {...field} readOnly /></FormControl><FormMessage /></FormItem>
                      )} />
                      <FormField control={form.control} name="contributionAmount" render={({ field }) => (
                          <FormItem><FormLabel>20% of Total Income</FormLabel><FormControl><Input type="number" {...field} readOnly className="font-bold bg-red-100 dark:bg-red-900/50 text-red-800 dark:text-red-300" /></FormControl><FormMessage /></FormItem>
                      )} />
                      <div />
                      <FormField control={form.control} name="depositedBy" render={({ field }) => (
                          <FormItem><FormLabel>Deposited By</FormLabel><FormControl><Input placeholder="e.g., John Doe" {...field} /></FormControl><FormMessage /></FormItem>
                      )} />
                      <FormField
                          control={form.control}
                          name="depositDate"
                          render={({ field }) => (
                              <FormItem className="flex flex-col">
                              <FormLabel>Deposit Date</FormLabel>
                              <Popover open={isDepositDatePickerOpen} onOpenChange={setDepositDatePickerOpen}>
                                  <PopoverTrigger asChild>
                                  <FormControl>
                                      <Button
                                      variant={"outline"}
                                      className={cn("pl-3 text-left font-normal", !field.value && "text-muted-foreground")}
                                      >
                                      {field.value ? (format(field.value, "PPP")) : (<span>Pick a date</span>)}
                                      <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                      </Button>
                                  </FormControl>
                                  </PopoverTrigger>
                                  <PopoverContent className="w-auto p-0" align="start">
                                  <Calendar
                                      mode="single"
                                      selected={field.value}
                                      onSelect={(date) => {
                                        if (date) {
                                          field.onChange(date);
                                        }
                                        setDepositDatePickerOpen(false);
                                      }}
                                      disabled={(date) => date > new Date() || date < new Date("1900-01-01")}
                                      captionLayout="dropdown-buttons" fromYear={new Date().getFullYear() - 10} toYear={new Date().getFullYear()}
                                      initialFocus
                                  />
                                  </PopoverContent>
                              </Popover>
                              <FormMessage />
                              </FormItem>
                          )}
                      />
                       <FormField control={form.control} name="receiptNumber" render={({ field }) => (
                          <FormItem><FormLabel>Receipt Number</FormLabel><FormControl><Input placeholder="e.g., R-12345" {...field} /></FormControl><FormMessage /></FormItem>
                      )} />
                  </div>
                  <div className="flex justify-end gap-2">
                      {isEditing && (
                          <Button type="button" variant="outline" onClick={handleCancelEdit}>
                              <X className="mr-2 h-4 w-4" />
                              Cancel Edit
                          </Button>
                      )}
                      <Button type="submit">{isEditing ? 'Update Record' : 'Save Contribution'}</Button>
                  </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      ) : null}
      
      {isLoadingRecords ? (
          <div className="flex justify-center items-center h-40">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
      ) : contributionRecords && contributionRecords.length > 0 && (
            <Card>
                <CardHeader>
                    <CardTitle className="font-headline">Saved Contribution Records</CardTitle>
                    {profile?.role === 'admin' && <CardDescription>Consolidated view of all branch contributions. Data entry is disabled.</CardDescription>}
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Month/Year</TableHead>
                                {profile?.role === 'admin' && <TableHead>Branch</TableHead>}
                                <TableHead>Deposited By</TableHead>
                                <TableHead className="text-right">Amount</TableHead>
                                <TableHead>Deposit Date</TableHead>
                                {profile?.role === 'branch' && <TableHead className='text-right'>Actions</TableHead>}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {contributionRecords.map((record) => (
                                <TableRow key={record.id} onDoubleClick={() => handleEdit(record)} className={profile?.role === 'branch' ? "cursor-pointer" : ""}>
                                    <TableCell>{format((record.monthYear as Timestamp).toDate(), "MMMM yyyy")}</TableCell>
                                    {profile?.role === 'admin' && <TableCell>{(record as any).branch}</TableCell>}
                                    <TableCell className="font-medium">{record.depositedBy}</TableCell>
                                    <TableCell className="text-right">GH₵{record.contributionAmount.toFixed(2)}</TableCell>
                                    <TableCell>{format((record.depositDate as Timestamp).toDate(), "PPP")}</TableCell>
                                    {profile?.role === 'branch' && (
                                      <TableCell className="text-right">
                                          <Button variant="ghost" size="icon" onClick={() => handleEdit(record)}>
                                              <Pencil className="h-4 w-4" />
                                          </Button>
                                      </TableCell>
                                    )}
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        )}

    </div>
  );
}
