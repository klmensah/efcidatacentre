'use client';
import { useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { format } from 'date-fns';
import { Calendar as CalendarIcon, UserPlus, Pencil, X, Eye, Search } from 'lucide-react';

import { cn } from '@/lib/utils';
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
import { membersData as initialMembersData, type Member } from '@/lib/mock-data';


const FormSchema = z.object({
  membershipNumber: z.string().min(1, 'Membership number is required.'),
  fullName: z.string().min(2, 'Full name is required.'),
  address: z.string().min(5, 'Address is required.'),
  dateOfBirth: z.date({ required_error: 'Date of birth is required.' }),
  contactPhone: z.string().min(10, 'A valid phone number is required.'),
  contactEmail: z.string().email('Invalid email address.').optional().or(z.literal('')),
  nextOfKinName: z.string().min(2, 'Next of kin name is required.'),
  nextOfKinPhone: z.string().min(10, 'A valid phone number is required.'),
  department: z.string().optional(),
  passportPhotoUrl: z.string().url('Please enter a valid URL.').optional().or(z.literal('')),
});

type MemberFormValues = z.infer<typeof FormSchema>;

const defaultFormValues: Partial<MemberFormValues> = {
  membershipNumber: '',
  fullName: '',
  address: '',
  contactPhone: '',
  contactEmail: '',
  nextOfKinName: '',
  nextOfKinPhone: '',
  department: '',
  passportPhotoUrl: '',
};

export default function MembersPage() {
  const { toast } = useToast();
  const [savedMembers, setSavedMembers] = useState<Member[]>(initialMembersData.map(m => ({
    ...m,
    // This is a bit of a hack to make the contact and next of kin data fit the old form structure
    // A better solution would be to update the form to handle the nested structure
    // but for now this keeps the app working.
    contactPhone: m.contact.phone,
    contactEmail: m.contact.email,
    nextOfKinName: m.nextOfKin.name,
    nextOfKinPhone: m.nextOfKin.phone,
  } as any)));
  const [editingMemberIndex, setEditingMemberIndex] = useState<number | null>(null);
  const [isDatePickerOpen, setDatePickerOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const form = useForm<MemberFormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: defaultFormValues,
  });

  const isEditing = editingMemberIndex !== null;

  const filteredMembers = useMemo(() => {
    if (!searchTerm) return savedMembers;
    return savedMembers.filter(member => 
      member.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      member.membershipNumber.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [savedMembers, searchTerm]);

  function handleEdit(index: number) {
    const memberToEdit = savedMembers[index];
    setEditingMemberIndex(index);
    form.reset({
        ...memberToEdit,
        dateOfBirth: new Date(memberToEdit.dateOfBirth)
    });
  }

  function handleCancelEdit() {
    setEditingMemberIndex(null);
    form.reset(defaultFormValues);
  }

  function handleViewPhoto(url: string | undefined) {
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      toast({
        variant: "destructive",
        title: "No Photo",
        description: "There is no photo link for this member.",
      });
    }
  }

  function onSubmit(data: MemberFormValues) {
    const newMemberRecord: Member = {
      id: isEditing ? savedMembers[editingMemberIndex!].id : new Date().toISOString(),
      ...data,
      dateOfBirth: data.dateOfBirth.toISOString(),
      contact: {
        phone: data.contactPhone,
        email: data.contactEmail,
      },
      nextOfKin: {
        name: data.nextOfKinName,
        phone: data.nextOfKinPhone,
      }
    };

    if (isEditing) {
      const updatedMembers = [...savedMembers];
      updatedMembers[editingMemberIndex!] = newMemberRecord;
      setSavedMembers(updatedMembers);
      toast({
        title: 'Member Updated',
        description: `Record for ${data.fullName} has been updated.`,
      });
      handleCancelEdit();
    } else {
      setSavedMembers((prevMembers) => [...prevMembers, newMemberRecord]);
      toast({
        title: 'Member Added',
        description: `${data.fullName} has been added to the directory.`,
      });
      form.reset(defaultFormValues);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-3xl font-headline font-bold">Member Directory</h1>
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">{isEditing ? 'Edit Member' : 'Add New Member'}</CardTitle>
          <CardDescription>
            {isEditing ? 'Modify the details for this member.' : 'Enter the details for a new church member.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Personal Information */}
                <div className="space-y-4">
                  <FormField control={form.control} name="membershipNumber" render={({ field }) => (
                      <FormItem><FormLabel>Membership No.</FormLabel><FormControl><Input placeholder="e.g., EFCI-001" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="fullName" render={({ field }) => (
                      <FormItem><FormLabel>Full Name</FormLabel><FormControl><Input placeholder="e.g., John Doe" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                   <FormField control={form.control} name="dateOfBirth" render={({ field }) => (
                      <FormItem className="flex flex-col"><FormLabel>Date of Birth</FormLabel><Popover open={isDatePickerOpen} onOpenChange={setDatePickerOpen}><PopoverTrigger asChild><FormControl><Button variant={'outline'} className={cn('pl-3 text-left font-normal',!field.value && 'text-muted-foreground')}>
                        {field.value ? (format(field.value, 'PPP')) : (<span>Pick a date</span>)}
                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button></FormControl></PopoverTrigger><PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" selected={field.value} onSelect={(date) => {field.onChange(date); setDatePickerOpen(false);}} disabled={(date) => date > new Date() || date < new Date('1900-01-01')} initialFocus /></PopoverContent></Popover><FormMessage /></FormItem>
                    )} />
                </div>
                {/* Contact Information */}
                <div className="space-y-4">
                  <FormField control={form.control} name="address" render={({ field }) => (
                      <FormItem><FormLabel>Address</FormLabel><FormControl><Input placeholder="e.g., 123 Main St, Accra" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="contactPhone" render={({ field }) => (
                      <FormItem><FormLabel>Contact Phone</FormLabel><FormControl><Input placeholder="e.g., 024-123-4567" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="contactEmail" render={({ field }) => (
                      <FormItem><FormLabel>Email (Optional)</FormLabel><FormControl><Input placeholder="e.g., john.doe@email.com" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                </div>
                {/* Church & Kin Information */}
                <div className="space-y-4">
                    <FormField control={form.control} name="department" render={({ field }) => (
                        <FormItem><FormLabel>Department (Optional)</FormLabel><FormControl><Input placeholder="e.g., Ushering" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="nextOfKinName" render={({ field }) => (
                        <FormItem><FormLabel>Next of Kin</FormLabel><FormControl><Input placeholder="e.g., Jane Doe" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="nextOfKinPhone" render={({ field }) => (
                        <FormItem><FormLabel>Next of Kin Phone</FormLabel><FormControl><Input placeholder="e.g., 024-765-4321" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                </div>
                <div className="md:col-span-2 lg:col-span-3">
                  <FormField control={form.control} name="passportPhotoUrl" render={({ field }) => (
                        <FormItem><FormLabel>Passport Photo Link</FormLabel><FormControl><Input placeholder="https://example.com/photo.jpg" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                {isEditing && (
                  <Button type="button" variant="outline" onClick={handleCancelEdit}>
                    <X className="mr-2 h-4 w-4" /> Cancel
                  </Button>
                )}
                <Button type="submit">
                  {isEditing ? 'Update Member' : <><UserPlus className="mr-2 h-4 w-4" /> Add Member</>}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>

      {savedMembers.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle className="font-headline">Members List</CardTitle>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Search members..." 
                  className="pl-10 w-64"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Membership #</TableHead>
                  <TableHead>Full Name</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredMembers.map((member, index) => (
                  <TableRow key={member.id} onDoubleClick={() => handleEdit(savedMembers.findIndex(m => m.id === member.id))} className="cursor-pointer">
                    <TableCell className="font-medium">{member.membershipNumber}</TableCell>
                    <TableCell>{member.fullName}</TableCell>
                    <TableCell>{member.contact.phone}</TableCell>
                    <TableCell>{member.department || 'N/A'}</TableCell>
                    <TableCell className="text-right">
                       <Button variant="ghost" size="icon" onClick={() => handleViewPhoto(member.passportPhotoUrl)} disabled={!member.passportPhotoUrl}>
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleEdit(savedMembers.findIndex(m => m.id === member.id))}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                    </TableCell>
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
