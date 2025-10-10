
'use client';
import { useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { format } from "date-fns"
import { Calendar as CalendarIcon, UserPlus, Pencil, X } from "lucide-react"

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
import { useAppStore } from '@/hooks/use-store';
import AccessDenied from '@/components/access-denied';
import { useUser } from '@/firebase';

const FormSchema = z.object({
  date: z.date({ required_error: "A date is required." }),
  name: z.string().min(2, { message: "Name is required." }),
  amount: z.coerce.number().min(0, { message: "Amount must be a positive number." }),
});

type TitherFormValues = z.infer<typeof FormSchema>;

const defaultFormValues: Partial<TitherFormValues> = {
  name: '',
  amount: 0,
};

export default function TithersPage() {
  const { toast } = useToast();
  const { profile } = useUser();
  const userRole = profile?.role;
  const { tithers, addTither, updateTither, members } = useAppStore();
  const [editingTitherIndex, setEditingTitherIndex] = useState<number | null>(null);
  const [isDatePickerOpen, setDatePickerOpen] = useState(false);

  const form = useForm<TitherFormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: defaultFormValues,
  });
  
  const isEditing = editingTitherIndex !== null;

  const memberOptions = useMemo(() => members.map(member => ({
    label: member.fullName,
    value: member.fullName,
  })), [members]);

  function handleEdit(index: number) {
    if (userRole === 'admin') return;
    const titherToEdit = tithers[index];
    setEditingTitherIndex(index);
    form.reset({
        ...titherToEdit,
        date: new Date(titherToEdit.date) // convert date string back to Date object
    });
  }

  function handleCancelEdit() {
    setEditingTitherIndex(null);
    form.reset(defaultFormValues);
  }

  function onSubmit(data: TitherFormValues) {
    const newTitherRecord = {
        id: isEditing ? tithers[editingTitherIndex!].id : new Date().toISOString(),
        date: format(data.date, 'yyyy-MM-dd'),
        name: data.name,
        amount: data.amount,
    };

    if (isEditing) {
        updateTither(editingTitherIndex!, newTitherRecord);
        toast({
            title: "Tither Updated",
            description: `Record for ${data.name} has been updated.`
        });
        handleCancelEdit();
    } else {
        addTither(newTitherRecord);
        toast({
          title: "Tither Added",
          description: `${data.name} has been added to the tithers list.`,
        });
        form.reset(defaultFormValues);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-3xl font-headline font-bold">Tither Management</h1>
      <div className="grid lg:grid-cols-3 gap-8 items-start">
        {userRole === 'branch' ? (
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
                                          captionLayout="dropdown-buttons"
                                          fromYear={new Date().getFullYear() - 10}
                                          toYear={new Date().getFullYear()}
                                          selected={field.value}
                                          onSelect={(date) => {
                                              field.onChange(date)
                                              setDatePickerOpen(false)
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
                              name="name"
                              render={({ field }) => (
                                  <FormItem className="flex flex-col">
                                      <FormLabel>Tither Name</FormLabel>
                                      <Combobox
                                          options={memberOptions}
                                          value={field.value}
                                          onChange={field.onChange}
                                          placeholder="Select or enter a name..."
                                          searchPlaceholder="Search member..."
                                          emptyPlaceholder="No member found. You can enter a new name."
                                      />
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
        <div className={cn("lg:col-span-2", userRole === 'admin' && 'lg:col-span-3')}>
            <Card>
                <CardHeader>
                    <CardTitle className="font-headline">Tithers List</CardTitle>
                    {userRole === 'admin' && <CardDescription>Consolidated view of all branch tithers. Data entry is disabled.</CardDescription>}
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Date</TableHead>
                                <TableHead>Name</TableHead>

                                <TableHead className="text-right">Amount</TableHead>
                                {userRole === 'branch' && <TableHead className='text-right'>Actions</TableHead>}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {tithers.map((tither, index) => (
                                <TableRow key={tither.id} onDoubleClick={() => handleEdit(index)} className={userRole === 'branch' ? "cursor-pointer" : ""}>
                                    <TableCell>{format(new Date(tither.date), "PPP")}</TableCell>
                                    <TableCell className="font-medium">{tither.name}</TableCell>
                                    <TableCell className="text-right">GH₵{tither.amount.toFixed(2)}</TableCell>
                                    {userRole === 'branch' && (
                                      <TableCell className="text-right">
                                          <Button variant="ghost" size="icon" onClick={() => handleEdit(index)}>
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
        </div>
      </div>
    </div>
  );
}

    
