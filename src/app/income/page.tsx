
'use client';
import { useState, useMemo, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { format } from "date-fns"
import { Calendar as CalendarIcon, UserCheck, Pencil, X, Loader2 } from "lucide-react"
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, addDoc, doc, updateDoc, Timestamp, query, where, getDocs, collectionGroup } from 'firebase/firestore';
import { Tither, IncomeRecord } from '@/lib/types';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';


const FormSchema = z.object({
  serviceDate: z.date({ required_error: "A service date is required." }),
  serviceType: z.enum(['sunday_service', 'teaching_service', 'prayer_service', 'all_night_miracle_service', 'convention']),
  firstOffering: z.coerce.number().min(0),
  secondOffering: z.coerce.number().min(0),
  childrenOffering: z.coerce.number().min(0),
  tithes: z.coerce.number().min(0),
  covenantOffering: z.coerce.number().min(0),
  thanksgivingOffering: z.coerce.number().min(0),
  specialDonations: z.coerce.number().min(0),
  totalIncome: z.coerce.number().min(0).optional(),
  depositDate: z.date({ required_error: "A deposit date is required." }),
  paymentMethod: z.enum(['cash', 'bank_transfer', 'cheque', 'momo_transfer']),
  paymentReference: z.string().optional(),
});


const defaultFormValues: Partial<z.infer<typeof FormSchema>> = {
    paymentReference: "",
    firstOffering: 0,
    secondOffering: 0,
    childrenOffering: 0,
    tithes: 0,
    covenantOffering: 0,
    thanksgivingOffering: 0,
    specialDonations: 0,
    totalIncome: 0,
};

export default function IncomePage() {
  const { toast } = useToast();
  const { profile } = useUser();
  const firestore = useFirestore();
  const [loadedTithers, setLoadedTithers] = useState<Tither[]>([]);
  const [showTithers, setShowTithers] = useState(false);
  const [editingRecord, setEditingRecord] = useState<IncomeRecord | null>(null);
  const [isServiceDatePickerOpen, setServiceDatePickerOpen] = useState(false);
  const [isDepositDatePickerOpen, setDepositDatePickerOpen] = useState(false);

  const form = useForm<z.infer<typeof FormSchema>>({
    resolver: zodResolver(FormSchema),
    defaultValues: defaultFormValues,
  });

  const incomeRecordsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    if (profile?.role === 'admin') {
      return collectionGroup(firestore, 'income');
    }
    if (!profile?.branchId) return null;
    return collection(firestore, 'branches', profile.branchId, 'income');
  }, [firestore, profile?.branchId, profile?.role]);

  const { data: incomeRecords, isLoading: isLoadingRecords } = useCollection<IncomeRecord>(incomeRecordsQuery);

  const serviceDate = form.watch("serviceDate");
  const isEditing = editingRecord !== null;
  
  const incomeFields = form.watch([
      "firstOffering", "secondOffering", "childrenOffering", "tithes", 
      "covenantOffering", "thanksgivingOffering", "specialDonations"
  ]);

  useEffect(() => {
    const total = incomeFields.reduce((sum, value) => sum + (Number(value) || 0), 0);
    form.setValue('totalIncome', total);
  }, [incomeFields, form]);


  async function handleLoadTithers() {
    if (!serviceDate || !firestore || !profile?.branchId) {
      toast({
        variant: "destructive",
        title: "Select Service Date",
        description: "Please select a service date before loading tithers.",
      });
      return;
    }

    const tithersQuery = query(
        collection(firestore, 'branches', profile.branchId, 'tithers'),
        where('date', '==', Timestamp.fromDate(serviceDate))
    );
    
    try {
        const querySnapshot = await getDocs(tithersQuery);
        const filteredTithers = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Tither));

        if (filteredTithers.length === 0) {
            toast({
                title: "No Tithers Found",
                description: `No tithers found for ${format(serviceDate, "PPP")}.`,
            });
            setLoadedTithers([]);
            setShowTithers(false);
            form.setValue('tithes', 0);
            return;
        }

        const totalTithes = filteredTithers.reduce((sum, tither) => sum + tither.amount, 0);
        
        form.setValue('tithes', totalTithes, { shouldValidate: true });
        setLoadedTithers(filteredTithers);
        setShowTithers(true);

        toast({
        title: "Tithers Loaded",
        description: `Total tithes of GH₵${totalTithes.toFixed(2)} loaded for ${format(serviceDate, "PPP")}.`,
        });
    } catch(e) {
        const permissionError = new FirestorePermissionError({
            path: `branches/${profile.branchId}/tithers`,
            operation: 'list',
        });
        errorEmitter.emit('permission-error', permissionError);
    }
  }

  function handleEdit(record: IncomeRecord) {
    if (profile?.role === 'admin' || !record.id) return;
    setEditingRecord(record);
    form.reset({
        ...record,
        serviceDate: (record.serviceDate as Timestamp).toDate(),
        depositDate: (record.depositDate as Timestamp).toDate(),
    });
    setShowTithers(false);
    setLoadedTithers([]);
  }

  function handleCancelEdit() {
    setEditingRecord(null);
    form.reset(defaultFormValues as any);
    setShowTithers(false);
    setLoadedTithers([]);
  }

  function onSubmit(data: z.infer<typeof FormSchema>) {
    if (!firestore || !profile?.branchId) return;
    
    const { totalIncome, ...restOfData } = data;
    const recordData = { ...restOfData, branchId: profile.branchId };

    if (isEditing && editingRecord?.id) {
        const docRef = doc(firestore, 'branches', profile.branchId, 'income', editingRecord.id);
        updateDoc(docRef, recordData)
            .then(() => {
                toast({
                    title: "Record Updated",
                    description: `Income for ${format(data.serviceDate, "PPP")} has been updated.`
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
        const collectionRef = collection(firestore, 'branches', profile.branchId, 'income');
        addDoc(collectionRef, recordData)
            .then(() => {
                toast({
                  title: "Income Recorded",
                  description: `Income for ${format(data.serviceDate, "PPP")} has been successfully recorded.`,
                });
                form.reset(defaultFormValues as any);
                setShowTithers(false);
                setLoadedTithers([]);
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
  
  const totalIncomeForRecord = (record: IncomeRecord) => {
    return record.firstOffering + record.secondOffering + record.childrenOffering + record.tithes + record.covenantOffering + record.thanksgivingOffering + record.specialDonations;
  }

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-3xl font-headline font-bold">Income Tracking</h1>
      
      {profile?.role === 'branch' ? (
        <Card className="flex-1">
          <CardHeader>
              <CardTitle className="font-headline">{isEditing ? 'Edit Income Record' : 'Log New Income'}</CardTitle>
              <CardDescription>{isEditing ? 'Modify the details of the existing income record.' : 'Enter the details of the income received from a service or event.'}</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <div className="grid md:grid-cols-2 gap-6">
                      <div className="space-y-6">
                          <Card>
                              <CardHeader>
                                  <CardTitle className='font-headline text-lg'>Service Details</CardTitle>
                              </CardHeader>
                              <CardContent className='space-y-4'>
                                  <FormField
                                      control={form.control}
                                      name="serviceDate"
                                      render={({ field }) => (
                                          <FormItem className="flex flex-col">
                                          <FormLabel>Service Date</FormLabel>
                                          <Popover open={isServiceDatePickerOpen} onOpenChange={setServiceDatePickerOpen}>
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
                                                    if (date) {
                                                      field.onChange(date);
                                                    }
                                                    setServiceDatePickerOpen(false);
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
                                      name="serviceType"
                                      render={({ field }) => (
                                          <FormItem>
                                          <FormLabel>Service Type</FormLabel>
                                          <Select onValueChange={field.onChange} value={field.value}>
                                              <FormControl>
                                              <SelectTrigger>
                                                  <SelectValue placeholder="Select a service type" />
                                              </SelectTrigger>
                                              </FormControl>
                                              <SelectContent>
                                                  <SelectItem value="sunday_service">Sunday Service</SelectItem>
                                                  <SelectItem value="teaching_service">Teaching Service</SelectItem>
                                                  <SelectItem value="prayer_service">Prayer Service</SelectItem>
                                                  <SelectItem value="all_night_miracle_service">All-night/Miracle Service</SelectItem>
                                                  <SelectItem value="convention">Convention</SelectItem>
                                              </SelectContent>
                                          </Select>
                                          <FormMessage />
                                          </FormItem>
                                      )}
                                  />
                              </CardContent>
                          </Card>
                          <Card>
                              <CardHeader>
                                  <CardTitle className='font-headline text-lg'>Offerings & Tithes</CardTitle>
                              </CardHeader>
                              <CardContent className='grid grid-cols-2 gap-4'>
                                  <FormField control={form.control} name="firstOffering" render={({ field }) => (
                                      <FormItem><FormLabel>First Offering</FormLabel><FormControl><Input type="number" placeholder="0.00" {...field} /></FormControl><FormMessage /></FormItem>
                                  )} />
                                  <FormField control={form.control} name="secondOffering" render={({ field }) => (
                                      <FormItem><FormLabel>Second Offering</FormLabel><FormControl><Input type="number" placeholder="0.00" {...field} /></FormControl><FormMessage /></FormItem>
                                  )} />
                                  <FormField control={form.control} name="childrenOffering" render={({ field }) => (
                                      <FormItem><FormLabel>Children Offering</FormLabel><FormControl><Input type="number" placeholder="0.00" {...field} /></FormControl><FormMessage /></FormItem>
                                  )} />
                                  <FormField control={form.control} name="tithes" render={({ field }) => (
                                      <FormItem><FormLabel>Tithes</FormLabel><FormControl><Input type="number" placeholder="0.00" {...field} readOnly={showTithers} /></FormControl><FormMessage /></FormItem>
                                  )} />
                                  <FormField control={form.control} name="covenantOffering" render={({ field }) => (
                                      <FormItem><FormLabel>Covenant Offering</FormLabel><FormControl><Input type="number" placeholder="0.00" {...field} /></FormControl><FormMessage /></FormItem>
                                  )} />
                                  <FormField control={form.control} name="thanksgivingOffering" render={({ field }) => (
                                      <FormItem><FormLabel>Thanksgiving</FormLabel><FormControl><Input type="number" placeholder="0.00" {...field} /></FormControl><FormMessage /></FormItem>
                                  )} />
                                  <FormField control={form.control} name="specialDonations" render={({ field }) => (
                                      <FormItem className="col-span-2"><FormLabel>Special Offerings/Donations</FormLabel><FormControl><Input type="number" placeholder="0.00" {...field} /></FormControl><FormMessage /></FormItem>
                                  )} />
                                  <FormField control={form.control} name="totalIncome" render={({ field }) => (
                                      <FormItem className="col-span-2"><FormLabel>Total Income</FormLabel><FormControl><Input type="number" placeholder="0.00" {...field} readOnly className="font-bold bg-green-100 dark:bg-green-900/50 text-green-800 dark:text-green-300" /></FormControl><FormMessage /></FormItem>
                                  )} />
                              </CardContent>
                          </Card>
                      </div>

                      <div className="space-y-6">
                          <Card>
                              <CardHeader>
                                  <CardTitle className='font-headline text-lg'>Deposit & Payment</CardTitle>
                              </CardHeader>
                              <CardContent className='space-y-4'>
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
                                                    if (date) {
                                                      field.onChange(date);
                                                    }
                                                    setDepositDatePickerOpen(false);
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
                                      name="paymentMethod"
                                      render={({ field }) => (
                                          <FormItem>
                                          <FormLabel>Payment Method</FormLabel>
                                          <Select onValueChange={field.onChange} value={field.value}>
                                              <FormControl>
                                              <SelectTrigger>
                                                  <SelectValue placeholder="Select a payment method" />
                                              </SelectTrigger>
                                              </FormControl>
                                              <SelectContent>
                                                  <SelectItem value="cash">Cash</SelectItem>
                                                  <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                                                  <SelectItem value="cheque">Cheque</SelectItem>
                                                  <SelectItem value="momo_transfer">MoMo Transfer</SelectItem>
                                              </SelectContent>
                                          </Select>
                                          <FormMessage />
                                          </FormItem>
                                      )}
                                  />
                                  <FormField control={form.control} name="paymentReference" render={({ field }) => (
                                      <FormItem><FormLabel>Payment Reference</FormLabel><FormControl><Input placeholder="e.g., Transaction ID" {...field} /></FormControl><FormMessage /></FormItem>
                                  )} />
                              </CardContent>
                          </Card>
                          <Card>
                              <CardHeader>
                                  <CardTitle className='font-headline text-lg'>Tither Information</CardTitle>
                              </CardHeader>
                              <CardContent className="space-y-4">
                                  <Button type="button" variant="outline" className="w-full" onClick={handleLoadTithers} disabled={isEditing}>
                                      <UserCheck className="mr-2 h-4 w-4"/>
                                      Load Tithers
                                  </Button>
                                  {showTithers && loadedTithers.length > 0 && (
                                      <div className="rounded-md border">
                                          <Table>
                                              <TableHeader>
                                                  <TableRow>
                                                      <TableHead>Tither Name</TableHead>
                                                      <TableHead className="text-right">Amount</TableHead>
                                                  </TableRow>
                                              </TableHeader>
                                              <TableBody>
                                                  {loadedTithers.map((tither) => (
                                                      <TableRow key={tither.id}>
                                                          <TableCell className="font-medium">{tither.name}</TableCell>
                                                          <TableCell className="text-right">GH₵{tither.amount.toFixed(2)}</TableCell>
                                                      </TableRow>
                                                  ))}
                                              </TableBody>
                                          </Table>
                                      </div>
                                  )}
                              </CardContent>
                          </Card>
                      </div>
                  </div>
                  <div className="flex justify-end gap-2">
                      {isEditing && (
                          <Button type="button" variant="outline" onClick={handleCancelEdit}>
                              <X className="mr-2 h-4 w-4" />
                              Cancel Edit
                          </Button>
                      )}
                      <Button type="submit">{isEditing ? 'Update Record' : 'Save Income Record'}</Button>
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
        ) : incomeRecords && incomeRecords.length > 0 && (
            <Card>
                <CardHeader>
                    <CardTitle className="font-headline">Saved Income Records</CardTitle>
                    {profile?.role === 'admin' && <CardDescription>Consolidated view of all branch income records. Data entry is disabled.</CardDescription>}
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Service Date</TableHead>
                                {profile?.role === 'admin' && <TableHead>Branch</TableHead>}
                                <TableHead>Service Type</TableHead>
                                <TableHead className="text-right">Total Income</TableHead>
                                <TableHead>Payment Method</TableHead>
                                {profile?.role === 'branch' && <TableHead className='text-right'>Actions</TableHead>}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {incomeRecords.map((record) => (
                                <TableRow key={record.id} onDoubleClick={() => handleEdit(record)} className={profile?.role === 'branch' ? "cursor-pointer" : ""}>
                                    <TableCell>{format((record.serviceDate as Timestamp).toDate(), "PPP")}</TableCell>
                                    {profile?.role === 'admin' && <TableCell>{(record as any).branch}</TableCell>}
                                    <TableCell className="capitalize">{record.serviceType.replace(/_/g, " ")}</TableCell>
                                    <TableCell className="text-right">GH₵{totalIncomeForRecord(record).toFixed(2)}</TableCell>
                                    <TableCell className="capitalize">{record.paymentMethod.replace(/_/g, " ")}</TableCell>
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
