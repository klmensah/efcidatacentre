
'use client';
import { useState, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { format } from "date-fns"
import { Calendar as CalendarIcon, Pencil, X } from "lucide-react"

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
import { ServiceData } from '@/lib/types';
import { Loader2 } from 'lucide-react';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

const FormSchema = z.object({
  serviceDate: z.date({ required_error: "A service date is required." }),
  serviceType: z.enum(['sunday_service', 'teaching_service', 'prayer_service', 'all_night_miracle_service', 'convention']),
  preacher: z.string().min(2, 'Preacher name is required.'),
  attendance: z.object({
    male: z.coerce.number().min(0),
    female: z.coerce.number().min(0),
    children: z.coerce.number().min(0),
    firstTimers: z.coerce.number().min(0),
    salvationDecisions: z.coerce.number().min(0),
    total: z.coerce.number().min(0),
  }),
  sermon: z.object({
    title: z.string().min(3, 'Sermon title is required.'),
    anchorScripture: z.string().min(3, 'Anchor scripture is required.'),
    summary: z.string().min(10, 'Summary is required.'),
  }),
  remarks: z.string().optional(),
});

type ServiceFormValues = z.infer<typeof FormSchema> & { branch?: string };

const defaultFormValues: Partial<ServiceFormValues> = {
    branch: '',
    preacher: '',
    attendance: {
        male: 0,
        female: 0,
        children: 0,
        firstTimers: 0,
        salvationDecisions: 0,
        total: 0,
    },
    sermon: {
        title: '',
        anchorScripture: '',
        summary: '',
    },
    remarks: '',
};

export default function ServicesPage() {
  const { toast } = useToast();
  const { profile } = useUser();
  const firestore = useFirestore();
  const [editingRecord, setEditingRecord] = useState<ServiceData | null>(null);
  const [isDatePickerOpen, setDatePickerOpen] = useState(false);
  
  const form = useForm<ServiceFormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: defaultFormValues,
  });

  const isEditing = editingRecord !== null;

  const serviceRecordsQuery = useMemoFirebase(() => {
      if (!firestore) return null;
      if (profile?.role === 'admin') {
        return query(collectionGroup(firestore, 'service_data'));
      }
      if (!profile?.branchId || profile.branchId === 'admin') return null;
      return collection(firestore, 'branches', profile.branchId, 'service_data');
  }, [firestore, profile?.branchId, profile?.role]);

  const { data: serviceRecords, isLoading: isLoadingRecords } = useCollection<ServiceData>(serviceRecordsQuery);

  const male = form.watch("attendance.male");
  const female = form.watch("attendance.female");
  const children = form.watch("attendance.children");

  useEffect(() => {
    const total = (Number(male) || 0) + (Number(female) || 0) + (Number(children) || 0);
    form.setValue('attendance.total', total);
  }, [male, female, children, form]);

  useEffect(() => {
    if (profile?.branchName) {
      form.setValue('branch', profile.branchName);
    }
  }, [profile?.branchName, form]);

  function handleEdit(record: ServiceData) {
    if (profile?.role === 'admin' || !record.id) return;
    setEditingRecord(record);
    const formData = {
        ...record,
        serviceDate: (record.serviceDate as Timestamp).toDate(),
    };
    delete (formData as any).id;
    delete (formData as any).branchId;
    form.reset(formData as ServiceFormValues);
  }

  function handleCancelEdit() {
    setEditingRecord(null);
    form.reset(defaultFormValues as any);
  }

  function onSubmit(data: ServiceFormValues) {
    if (!firestore || !profile?.branchId || !profile?.branchName) return;

    const recordData = {
        ...data,
        branchId: profile.branchId,
        branch: profile.branchName,
    };
    delete recordData.branch;


    if (isEditing && editingRecord?.id) {
        const docRef = doc(firestore, 'branches', profile.branchId, 'service_data', editingRecord.id);
        updateDoc(docRef, recordData)
            .then(() => {
                toast({
                    title: "Record Updated",
                    description: `Service log for ${format(data.serviceDate, "PPP")} has been updated.`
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
        const collectionRef = collection(firestore, 'branches', profile.branchId, 'service_data');
        addDoc(collectionRef, recordData)
            .then(() => {
                toast({
                  title: "Service Logged",
                  description: `Service for ${format(data.serviceDate, "PPP")} has been successfully logged.`,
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
        <h1 className="text-3xl font-headline font-bold">Service Data Logging</h1>
        
        {profile?.role === 'branch' ? (
          <Card className="flex-1">
              <CardHeader>
                  <CardTitle className="font-headline">{isEditing ? 'Edit Service Log' : 'Log New Service'}</CardTitle>
                  <CardDescription>{isEditing ? 'Modify the details of the service log.' : 'Enter details for a church service.'}</CardDescription>
              </CardHeader>
              <CardContent>
              <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                      <div className="grid lg:grid-cols-3 gap-6">
                          {/* Column 1: Service Details */}
                          <div className="space-y-6">
                              <Card>
                                  <CardHeader><CardTitle className='font-headline text-lg'>Service Details</CardTitle></CardHeader>
                                  <CardContent className='space-y-4'>
                                      <FormField control={form.control} name="serviceDate" render={({ field }) => (
                                          <FormItem className="flex flex-col"><FormLabel>Service Date</FormLabel><Popover open={isDatePickerOpen} onOpenChange={setDatePickerOpen}><PopoverTrigger asChild><FormControl><Button variant={"outline"} className={cn("pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>
                                              {field.value ? (format(field.value, "PPP")) : (<span>Pick a date</span>)}
                                              <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                              </Button></FormControl></PopoverTrigger><PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" selected={field.value} onSelect={(date) => { field.onChange(date!); setDatePickerOpen(false); }} disabled={(date) => date > new Date() || date < new Date("1900-01-01")} captionLayout="dropdown-buttons" fromYear={new Date().getFullYear() - 10} toYear={new Date().getFullYear()} initialFocus /></PopoverContent></Popover><FormMessage /></FormItem>
                                      )} />
                                      <FormField control={form.control} name="serviceType" render={({ field }) => (
                                          <FormItem><FormLabel>Service Type</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Select a service type" /></SelectTrigger></FormControl><SelectContent>
                                              <SelectItem value="sunday_service">Sunday Service</SelectItem>
                                              <SelectItem value="teaching_service">Teaching Service</SelectItem>
                                              <SelectItem value="prayer_service">Prayer Service</SelectItem>
                                              <SelectItem value="all_night_miracle_service">All-night/Miracle Service</SelectItem>
                                              <SelectItem value="convention">Convention</SelectItem>
                                          </SelectContent></Select><FormMessage /></FormItem>
                                      )} />
                                      <FormField control={form.control} name="branch" render={({ field }) => (
                                          <FormItem><FormLabel>Branch</FormLabel><FormControl><Input placeholder="e.g., Headquarters" {...field} readOnly /></FormControl><FormMessage /></FormItem>
                                      )} />
                                      <FormField control={form.control} name="preacher" render={({ field }) => (
                                          <FormItem><FormLabel>Preacher</FormLabel><FormControl><Input placeholder="e.g., Rev. John Doe" {...field} /></FormControl><FormMessage /></FormItem>
                                      )} />
                                  </CardContent>
                              </Card>
                          </div>
                          {/* Column 2: Attendance */}
                          <div className="space-y-6">
                             <Card>
                                  <CardHeader><CardTitle className='font-headline text-lg'>Attendance</CardTitle></CardHeader>
                                  <CardContent className='space-y-4'>
                                      <div className='grid grid-cols-2 gap-4'>
                                          <FormField control={form.control} name="attendance.male" render={({ field }) => (
                                              <FormItem><FormLabel>Male</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                                          )} />
                                          <FormField control={form.control} name="attendance.female" render={({ field }) => (
                                              <FormItem><FormLabel>Female</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                                          )} />
                                          <FormField control={form.control} name="attendance.children" render={({ field }) => (
                                              <FormItem><FormLabel>Children</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                                          )} />
                                          <FormField control={form.control} name="attendance.total" render={({ field }) => (
                                              <FormItem><FormLabel>Total Attendance</FormLabel><FormControl><Input type="number" {...field} readOnly className="font-bold" /></FormControl><FormMessage /></FormItem>
                                          )} />
                                          <FormField control={form.control} name="attendance.firstTimers" render={({ field }) => (
                                              <FormItem className="col-span-2"><FormLabel>First Timers</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                                          )} />
                                          <FormField control={form.control} name="attendance.salvationDecisions" render={({ field }) => (
                                              <FormItem className="col-span-2"><FormLabel>Salvation Decisions & Rededications</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                                          )} />
                                      </div>
                                  </CardContent>
                             </Card>
                          </div>
                          {/* Column 3: Sermon & Remarks */}
                          <div className="space-y-6">
                             <Card>
                                  <CardHeader><CardTitle className='font-headline text-lg'>Sermon</CardTitle></CardHeader>
                                  <CardContent className='space-y-4'>
                                       <FormField control={form.control} name="sermon.title" render={({ field }) => (
                                          <FormItem><FormLabel>Title</FormLabel><FormControl><Input placeholder="Title of the sermon" {...field} /></FormControl><FormMessage /></FormItem>
                                      )} />
                                      <FormField control={form.control} name="sermon.anchorScripture" render={({ field }) => (
                                          <FormItem><FormLabel>Anchor Scripture</FormLabel><FormControl><Input placeholder="e.g., John 3:16" {...field} /></FormControl><FormMessage /></FormItem>
                                      )} />
                                      <FormField control={form.control} name="sermon.summary" render={({ field }) => (
                                          <FormItem><FormLabel>Brief Summary</FormLabel><FormControl><Textarea placeholder="Provide a brief summary of the sermon..." {...field} /></FormControl><FormMessage /></FormItem>
                                      )} />
                                  </CardContent>
                             </Card>
                              <FormField control={form.control} name="remarks" render={({ field }) => (
                                  <FormItem><FormLabel>Remarks / Challenges</FormLabel><FormControl><Textarea placeholder="Any challenges or remarks..." {...field} /></FormControl><FormMessage /></FormItem>
                              )} />
                          </div>
                      </div>
                      <div className="flex justify-end gap-2">
                          {isEditing && (
                              <Button type="button" variant="outline" onClick={handleCancelEdit}>
                                  <X className="mr-2 h-4 w-4" />
                                  Cancel Edit
                              </Button>
                          )}
                          <Button type="submit">{isEditing ? 'Update Log' : 'Save Service Log'}</Button>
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
        ) : serviceRecords && serviceRecords.length > 0 ? (
            <Card>
                <CardHeader>
                    <CardTitle className="font-headline">Saved Service Logs</CardTitle>
                    {profile?.role === 'admin' && <CardDescription>Consolidated view of all branch service logs. Data entry is disabled.</CardDescription>}
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Service Date</TableHead>
                                {profile?.role === 'admin' && <TableHead>Branch</TableHead>}
                                <TableHead>Service Type</TableHead>
                                <TableHead>Preacher</TableHead>
                                <TableHead className="text-right">Total Attendance</TableHead>
                                {profile?.role === 'branch' && <TableHead className='text-right'>Actions</TableHead>}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {serviceRecords.map((record) => (
                                <TableRow key={record.id} onDoubleClick={() => handleEdit(record)} className={profile?.role === 'branch' ? "cursor-pointer" : ""}>
                                    <TableCell>{format((record.serviceDate as Timestamp).toDate(), "PPP")}</TableCell>
                                    {profile?.role === 'admin' && <TableCell>{record.branch}</TableCell>}
                                    <TableCell className="capitalize">{record.serviceType.replace(/_/g, " ")}</TableCell>
                                    <TableCell className="font-medium">{record.preacher}</TableCell>
                                    <TableCell className="text-right">{record.attendance.total}</TableCell>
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
        ) : null}
    </div>
  );
}

    
