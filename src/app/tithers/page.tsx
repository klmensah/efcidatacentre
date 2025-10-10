'use client';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { format } from "date-fns"
import { Calendar as CalendarIcon, UserPlus, Pencil, X, Check, ChevronsUpDown } from "lucide-react"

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
import { tithersData as initialTithersData, type Tither, membersData as initialMembersData, type Member } from '@/lib/mock-data';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from '@/components/ui/command';

const FormSchema = z.object({
  date: z.date({ required_error: "A date is required." }),
  name: z.string().min(2, { message: "Name is required." }),
  amount: z.coerce.number().min(0, { message: "Amount must be a positive number." }),
});

type TitherFormValues = z.infer<typeof FormSchema>;

const defaultFormValues = {
  name: '',
  amount: 0,
};

export default function TithersPage() {
  const { toast } = useToast();
  const [savedTithers, setSavedTithers] = useState<Tither[]>(initialTithersData);
  const [editingTitherIndex, setEditingTitherIndex] = useState<number | null>(null);
  const [isDatePickerOpen, setDatePickerOpen] = useState(false);
  const [members] = useState<Member[]>(initialMembersData);
  const [isComboBoxOpen, setComboBoxOpen] = useState(false);

  const form = useForm<TitherFormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: defaultFormValues,
  });
  
  const isEditing = editingTitherIndex !== null;

  function handleEdit(index: number) {
    const titherToEdit = savedTithers[index];
    setEditingTitherIndex(index);
    form.reset({
        ...titherToEdit,
        date: new Date(titherToEdit.date) // convert date string back to Date object
    });
  }

  function handleCancelEdit() {
    setEditingTitherIndex(null);
    form.reset(defaultFormValues as any);
  }

  function onSubmit(data: TitherFormValues) {
    const newTitherRecord: Tither = {
        id: isEditing ? savedTithers[editingTitherIndex!].id : new Date().toISOString(),
        date: format(data.date, 'yyyy-MM-dd'),
        name: data.name,
        amount: data.amount,
    };

    if (isEditing) {
        const updatedTithers = [...savedTithers];
        updatedTithers[editingTitherIndex!] = newTitherRecord;
        setSavedTithers(updatedTithers);
        toast({
            title: "Tither Updated",
            description: `Record for ${data.name} has been updated.`
        });
        handleCancelEdit();
    } else {
        setSavedTithers(prevTithers => [...prevTithers, newTitherRecord]);
        toast({
          title: "Tither Added",
          description: `${data.name} has been added to the tithers list.`,
        });
        form.reset(defaultFormValues as any);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-3xl font-headline font-bold">Tither Management</h1>
      <div className="grid lg:grid-cols-3 gap-8 items-start">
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
                              <Popover open={isComboBoxOpen} onOpenChange={setComboBoxOpen}>
                                <PopoverTrigger asChild>
                                  <FormControl>
                                    <Button
                                      variant="outline"
                                      role="combobox"
                                      className={cn(
                                        "justify-between",
                                        !field.value && "text-muted-foreground"
                                      )}
                                    >
                                      {field.value
                                        ? members.find(
                                            (member) => member.fullName === field.value
                                          )?.fullName
                                        : "Select member"}
                                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                    </Button>
                                  </FormControl>
                                </PopoverTrigger>
                                <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                                  <Command>
                                    <CommandInput placeholder="Search member..." />
                                    <CommandEmpty>No member found.</CommandEmpty>
                                    <CommandGroup>
                                      {members.map((member) => (
                                        <CommandItem
                                          value={member.fullName}
                                          key={member.id}
                                          onSelect={() => {
                                            form.setValue("name", member.fullName)
                                            setComboBoxOpen(false)
                                          }}
                                        >
                                          <Check
                                            className={cn(
                                              "mr-2 h-4 w-4",
                                              member.fullName === field.value
                                                ? "opacity-100"
                                                : "opacity-0"
                                            )}
                                          />
                                          {member.fullName}
                                        </CommandItem>
                                      ))}
                                    </CommandGroup>
                                  </Command>
                                </PopoverContent>
                              </Popover>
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
        <div className="lg:col-span-2">
            <Card>
                <CardHeader>
                    <CardTitle className="font-headline">Tithers List</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Date</TableHead>
                                <TableHead>Name</TableHead>

                                <TableHead className="text-right">Amount</TableHead>
                                <TableHead className='text-right'>Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {savedTithers.map((tither, index) => (
                                <TableRow key={tither.id} onDoubleClick={() => handleEdit(index)} className="cursor-pointer">
                                    <TableCell>{format(new Date(tither.date), "PPP")}</TableCell>
                                    <TableCell className="font-medium">{tither.name}</TableCell>
                                    <TableCell className="text-right">GH₵{tither.amount.toFixed(2)}</TableCell>
                                    <TableCell className="text-right">
                                        <Button variant="ghost" size="icon" onClick={() => handleEdit(index)}>
                                            <Pencil className="h-4 w-4" />
                                        </Button>
                                    </TableCell>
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
