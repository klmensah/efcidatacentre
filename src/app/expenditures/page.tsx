
'use client';
import { useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { format } from "date-fns"
import { Calendar as CalendarIcon, Pencil, X, Loader2 } from "lucide-react"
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, addDoc, doc, updateDoc, Timestamp, query, collectionGroup } from 'firebase/firestore';
import { Expenditure } from '@/lib/types';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';


const FormSchema = z.object({
  expenditureType: z.enum(['equipment', 'light_bill', 'water_bill', 'decor', 'salaries', 'maintenance', 'miscellaneous', 'other']),
  approvalDate: z.date({ required_error: "An approval date is required." }),
  amount: z.coerce.number().min(0.01, 'Amount must be greater than 0.'),
  description: z.string().min(3, 'Description is required.'),
  receiptNumber: z.string().optional(),
  paymentDate: z.date({ required_error: "A payment date is required." }),
  approvedBy: z.string().min(2, 'Approver name is required.'),
  remarks: z.string().optional(),
});


const defaultFormValues: Partial<z.infer<typeof FormSchema>> = {
    amount: 0,
    description: '',
    receiptNumber: '',
    approvedBy: '',
    remarks: '',
};

export default function ExpendituresPage() {
  const { toast } = useToast();
  const { profile } = useUser();
  const firestore = useFirestore();
  const [editingRecord, setEditingRecord] = useState<Expenditure | null>(null);
  const [isApprovalDatePickerOpen, setApprovalDatePickerOpen] = useState(false);
  const [isPaymentDatePickerOpen, setPaymentDatePickerOpen] = useState(false);

  const form = useForm<z.infer<typeof FormSchema>>({
    resolver: zodResolver(FormSchema),
    defaultValues: defaultFormValues,
  });

  const expenditureRecordsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    if (profile?.role === 'admin') {
        return query(collectionGroup(firestore, 'expenditures'));
    }
    if (!profile?.branchId) return null;
    return collection(firestore, 'branches', profile.branchId, 'expenditures');
  }, [firestore, profile?.branchId, profile?.role]);

  const { data: expenditureRecords, isLoading: isLoadingRecords } = useCollection<Expenditure>(expenditureRecordsQuery);

  const isEditing = editingRecord !== null;

  function handleEdit(record: Expenditure) {
    if (profile?.role === 'admin' || !record.id) return;
    setEditingRecord(record);
    form.reset({
        ...record,
        approvalDate: (record.approvalDate as Timestamp).toDate(),
        paymentDate: (record.paymentDate as Timestamp).toDate(),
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
        const docRef = doc(firestore, 'branches', profile.branchId, 'expenditures', editingRecord.id);
        updateDoc(docRef, recordData)
            .then(() => {
                toast({
                    title: "Record Updated",
                    description: `Expenditure for ${data.description} has been updated.`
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
        const collectionRef = collection(firestore, 'branches', profile.branchId, 'expenditures');
        addDoc(collectionRef, recordData)
            .then(() => {
                toast({
                  title: "Expenditure Recorded",
                  description: `Expenditure for ${data.description} has been successfully recorded.`,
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
      <h1 className="text-3xl font-headline font-bold">Expenditure Tracking</h1>
      
      {profile?.role === 'branch' ? (
        <Card className="flex-1">
          <CardHeader>
              <CardTitle className="font-headline">{isEditing ? 'Edit Expenditure Record' : 'Log New Expenditure'}</CardTitle>
              <CardDescription>{isEditing ? 'Modify the details of the existing expenditure record.' : 'Enter the details of an expense.'}</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                      <FormField
                          control={form.control}
                          name="expenditureType"
                          render={({ field }) => (
                              <FormItem>
                              <FormLabel>Expenditure Type</FormLabel>
                              <Select onValueChange={field.onChange} value={field.value}>
                                  <FormControl>
                                  <SelectTrigger>
                                      <SelectValue placeholder="Select a type" />
                                  </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                      <SelectItem value="equipment">Equipment</SelectItem>
                                      <SelectItem value="light_bill">Light Bill</SelectItem>
                                      <SelectItem value="water_bill">Water Bill</SelectItem>
                                      <SelectItem value="decor">Decor</SelectItem>
                                      <SelectItem value="salaries">Salaries</SelectItem>
                                      <SelectItem value="maintenance">Maintenance</SelectItem>
                                      <SelectItem value="miscellaneous">Miscellaneous</SelectItem>
                                      <SelectItem value="other">Other</SelectItem>
                                  </SelectContent>
                              </Select>
                              <FormMessage />
                              </FormItem>
                          )}
                      />
                      <FormField control={form.control} name="amount" render={({ field }) => (
                          <FormItem><FormLabel>Amount</FormLabel><FormControl><Input type="number" placeholder="0.00" {...field} /></FormControl><FormMessage /></FormItem>
                      )} />
                       <FormField control={form.control} name="approvedBy" render={({ field }) => (
                          <FormItem><FormLabel>Approved By</FormLabel><FormControl><Input placeholder="e.g., Finance Committee" {...field} /></FormControl><FormMessage /></FormItem>
                      )} />
                      <FormField
                          control={form.control}
                          name="approvalDate"
                          render={({ field }) => (
                              <FormItem className="flex flex-col">
                              <FormLabel>Date Approved</FormLabel>
                              <Popover open={isApprovalDatePickerOpen} onOpenChange={setApprovalDatePickerOpen}>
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
                                      captionLayout="dropdown-buttons"
                                      fromYear={new Date().getFullYear() - 10}
                                      toYear={new Date().getFullYear()}
                                      selected={field.value}
                                      onSelect={(date) => {
                                        if (date) {
                                          field.onChange(date);
                                        }
                                        setApprovalDatePickerOpen(false);
                                      }}
                                      disabled={(date) => date > new Date() || date < new Date("1900-01-01")}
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
                          name="paymentDate"
                          render={({ field }) => (
                              <FormItem className="flex flex-col">
                              <FormLabel>Payment Date</FormLabel>
                              <Popover open={isPaymentDatePickerOpen} onOpenChange={setPaymentDatePickerOpen}>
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
                                      captionLayout="dropdown-buttons"
                                      fromYear={new Date().getFullYear() - 10}
                                      toYear={new Date().getFullYear()}
                                      selected={field.value}
                                      onSelect={(date) => {
                                        if (date) {
                                          field.onChange(date);
                                        }
                                        setPaymentDatePickerOpen(false);
                                      }}
                                      disabled={(date) => date > new Date() || date < new Date("1900-01-01")}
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
                      <FormField control={form.control} name="description" render={({ field }) => (
                          <FormItem className="lg:col-span-3"><FormLabel>Description</FormLabel><FormControl><Textarea placeholder="Briefly describe the expenditure..." {...field} /></FormControl><FormMessage /></FormItem>
                      )} />
                      <FormField control={form.control} name="remarks" render={({ field }) => (
                          <FormItem className="lg:col-span-3"><FormLabel>Remarks (Optional)</FormLabel><FormControl><Textarea placeholder="Any additional comments..." {...field} /></FormControl><FormMessage /></FormItem>
                      )} />
                  </div>
                  <div className="flex justify-end gap-2">
                      {isEditing && (
                          <Button type="button" variant="outline" onClick={handleCancelEdit}>
                              <X className="mr-2 h-4 w-4" />
                              Cancel Edit
                          </Button>
                      )}
                      <Button type="submit">{isEditing ? 'Update Record' : 'Save Expenditure'}</Button>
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
        ) : expenditureRecords && expenditureRecords.length > 0 && (
            <Card>
                <CardHeader>
                    <CardTitle className="font-headline">Saved Expenditure Records</CardTitle>
                    {profile?.role === 'admin' && <CardDescription>Consolidated view of all branch expenditures. Data entry is disabled.</CardDescription>}
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Payment Date</TableHead>
                                 {profile?.role === 'admin' && <TableHead>Branch</TableHead>}
                                <TableHead>Description</TableHead>
                                <TableHead>Type</TableHead>
                                <TableHead className="text-right">Amount</TableHead>
                                {profile?.role === 'branch' && <TableHead className='text-right'>Actions</TableHead>}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {expenditureRecords.map((record) => (
                                <TableRow key={record.id} onDoubleClick={() => handleEdit(record)} className={profile?.role === 'branch' ? "cursor-pointer" : ""}>
                                    <TableCell>{format((record.paymentDate as Timestamp).toDate(), "PPP")}</TableCell>
                                    {profile?.role === 'admin' && <TableCell>{(record as any).branch}</TableCell>}
                                    <TableCell className="font-medium">{record.description}</TableCell>
                                    <TableCell className="capitalize">{record.expenditureType.replace(/_/g, " ")}</TableCell>
                                    <TableCell className="text-right">GH₵{record.amount.toFixed(2)}</TableCell>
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
