'use client';
import { useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { format } from "date-fns"
import { Calendar as CalendarIcon, UserPlus, Pencil, X, Loader2 } from "lucide-react"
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
import { Combobox } from '@/components/ui/combobox';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, addDoc, doc, updateDoc, Timestamp, query, collectionGroup, orderBy } from 'firebase/firestore';
import { Tither, Member } from '@/lib/types';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';


const FormSchema = z.object({
  date: z.date({ required_error: "A date is required." }),
  membershipId: z.string().min(1, { message: "Membership ID is required." }),
  memberName: z.string().min(2, { message: "Name is required." }),
  amount: z.coerce.number().min(0.01, { message: "Amount must be greater than 0." }),
});

type TitherFormValues = z.infer<typeof FormSchema>;

const defaultFormValues: Partial<TitherFormValues> = {
  membershipId: '',
  memberName: '',
  amount: 0,
};

export default function TithersPage() {
  const { toast } = useToast();
  const { profile } = useUser();
  const firestore = useFirestore();
  const [editingRecord, setEditingRecord] = useState<Tither | null>(null);
  const [isDatePickerOpen, setDatePickerOpen] = useState(false);

  const form = useForm<TitherFormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: defaultFormValues,
  });

  const tithersQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    if (profile?.role === 'admin') {
      return query(collectionGroup(firestore, 'tithers'), orderBy('date', 'desc'));
    }
    if (!profile?.branchId) return null;
    return query(collection(firestore, 'branches', profile.branchId, 'tithers'), orderBy('date', 'desc'));
  }, [firestore, profile?.branchId, profile?.role]);

  const { data: tithers, isLoading: isLoadingTithers } = useCollection<Tither>(tithersQuery);

  const membersQuery = useMemoFirebase(() => {
    if (!firestore || !profile?.branchId) return null;
    return collection(firestore, 'branches', profile.branchId, 'members');
  }, [firestore, profile?.branchId]);

  const { data: members } = useCollection<Member>(membersQuery);
  
  const isEditing = editingRecord !== null;

  const memberOptions = useMemo(() => members?.map(member => ({
    label: `${member.fullName} (${member.membershipNumber})`,
    value: member.membershipNumber,
    name: member.fullName,
  })) || [], [members]);

  function handleEdit(record: Tither) {
    if (profile?.role === 'admin' || !record.id) return;
    setEditingRecord(record);
    form.reset({
        ...record,
        date: (record.date as Timestamp).toDate()
    });
  }

  function handleCancelEdit() {
    setEditingRecord(null);
    form.reset(defaultFormValues);
  }

  function onSubmit(data: TitherFormValues) {
    if (!firestore || !profile?.branchId) return;

    const recordData = { ...data, branchId: profile.branchId };

    if (isEditing && editingRecord?.id) {
        const docRef = doc(firestore, 'branches', profile.branchId, 'tithers', editingRecord.id);
        updateDoc(docRef, recordData)
            .then(() => {
                toast({
                    title: "Tither Updated",
                    description: `Record for ${data.memberName} has been updated.`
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
        const collectionRef = collection(firestore, 'branches', profile.branchId, 'tithers');
        addDoc(collectionRef, recordData)
            .then(() => {
                toast({
                  title: "Tither Added",
                  description: `${data.memberName} has been added to the tithers list.`,
                });
                form.reset(defaultFormValues);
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
      <h1 className="text-3xl font-headline font-bold">Tither Management</h1>
      <div className="grid lg:grid-cols-3 gap-8 items-start">
        {profile?.role === 'branch' ? (
          <div className="lg:col-span-1">
              <Card>
                  <CardHeader>
                      <CardTitle className="font-headline">{isEditing ? 'Edit Tither' : 'Add New Tither'}</CardTitle>
                      <CardDescription>{isEditing ? 'Modify the details for this tither.' : 'Add a new tither to the list.'}</CardDescription>
                  </CardHeader>
                  <CardContent>
                  <Form {...form}>
                      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                          <FormField
                              control={form.control}
                              name="date"
                              render={({ field }) => (
                                  <FormItem className="flex flex-col">
                                  <FormLabel>Date</FormLabel>
                                  <Popover open={isDatePickerOpen} onOpenChange={setDatePickerOpen}>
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
                                          selected={field.value}
                                          onSelect={(date) => {
                                            field.onChange(date);
                                            setDatePickerOpen(false);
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
                              name="membershipId"
                              render={({ field }) => (
                                  <FormItem className="flex flex-col">
                                      <FormLabel>Tither</FormLabel>
                                       <Combobox
                                          options={memberOptions}
                                          value={field.value}
                                          onChange={(selectedValue) => { // `selectedValue` is the membershipId
                                            const selectedMember = memberOptions.find(opt => opt.value === selectedValue);
                                            form.setValue('memberName', selectedMember?.name || '');
                                            form.setValue('membershipId', selectedMember?.value || '');
                                            form.trigger(['memberName', 'membershipId']);
                                          }}
                                          placeholder="Select member..."
                                          searchPlaceholder="Search members..."
                                          emptyPlaceholder="No member found."
                                      />
                                      <FormMessage />
                                  </FormItem>
                              )}
                          />
                          <FormField
                              control={form.control}
                              name="memberName"
                              render={({ field }) => (
                                  <FormItem>
                                      <FormLabel>Tither Name</FormLabel>
                                      <FormControl>
                                          <Input {...field} readOnly placeholder="Auto-populated" />
                                      </FormControl>
                                      <FormMessage />
                                  </FormItem>
                              )}
                          />
                           <FormField
                              control={form.control}
                              name="membershipId"
                              render={({ field }) => (
                                  <FormItem>
                                      <FormLabel>Membership ID</FormLabel>
                                      <FormControl>
                                          <Input {...field} readOnly placeholder="Auto-populated" />
                                      </FormControl>
                                      <FormMessage />
                                  </FormItem>
                              )}
                          />
                          <FormField control={form.control} name="amount" render={({ field }) => (
                              <FormItem><FormLabel>Amount</FormLabel><FormControl><Input type="number" placeholder="0.00" {...field} /></FormControl><FormMessage /></FormItem>
                          )} />
                          <div className="flex justify-end gap-2">
                              {isEditing && (
                                  <Button type="button" variant="outline" onClick={handleCancelEdit}>
                                      <X className="mr-2 h-4 w-4" />
                                      Cancel
                                  </Button>
                              )}
                              <Button type="submit" className="w-full">
                                  {isEditing ? 'Update Tither' : <><UserPlus className="mr-2 h-4 w-4" /> Add Tither</>}
                              </Button>
                          </div>
                      </form>
                  </Form>
                  </CardContent>
              </Card>
          </div>
        ) : <div className="lg:col-span-1" />}
        <div className={cn("lg:col-span-2", profile?.role === 'admin' && 'lg:col-span-3')}>
            <Card>
                <CardHeader>
                    <CardTitle className="font-headline">Tithers List</CardTitle>
                    {profile?.role === 'admin' && <CardDescription>Consolidated view of all branch tithers. Data entry is disabled.</CardDescription>}
                </CardHeader>
                <CardContent>
                    {isLoadingTithers ? (
                        <div className="flex justify-center items-center h-40">
                            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                        </div>
                    ) : tithers && tithers.length > 0 ? (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Date</TableHead>
                                    {profile?.role === 'admin' && <TableHead>Branch</TableHead>}
                                    <TableHead>Membership ID</TableHead>
                                    <TableHead>Name</TableHead>
                                    <TableHead className="text-right">Amount</TableHead>
                                    {profile?.role === 'branch' && <TableHead className='text-right'>Actions</TableHead>}
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {tithers.map((tither) => (
                                    <TableRow key={tither.id} onDoubleClick={() => handleEdit(tither)} className={profile?.role === 'branch' ? "cursor-pointer" : ""}>
                                        <TableCell>{format((tither.date as Timestamp).toDate(), "PPP")}</TableCell>
                                        {profile?.role === 'admin' && <TableCell>{(tither as any).branch}</TableCell>}
                                        <TableCell>{tither.membershipId}</TableCell>
                                        <TableCell className="font-medium">{tither.memberName}</TableCell>
                                        <TableCell className="text-right">GH₵{tither.amount.toFixed(2)}</TableCell>
                                        {profile?.role === 'branch' && (
                                        <TableCell className="text-right">
                                            <Button variant="ghost" size="icon" onClick={() => handleEdit(tither)}>
                                                <Pencil className="h-4 w-4" />
                                            </Button>
                                        </TableCell>
                                        )}
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    ) : (
                        <div className="text-center py-12 text-muted-foreground">
                            No tithers recorded yet.
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
      </div>
    </div>
  );
}
