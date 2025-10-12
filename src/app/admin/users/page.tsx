
'use client';
import { useState } from 'react';
import { useMemoFirebase } from '@/firebase/provider';
import { useCollection, useFirestore } from '@/firebase';
import { collection, doc, updateDoc } from 'firebase/firestore';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Loader2, ShieldCheck, UserCog } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { type UserProfile } from '@/firebase/auth/use-user';
import { useUser } from '@/firebase';
import AccessDenied from '@/components/access-denied';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

export default function UserManagementPage() {
  const firestore = useFirestore();
  const { toast } = useToast();
  const { profile, isProfileLoading } = useUser();
  const [userToUpdate, setUserToUpdate] = useState<UserProfile | null>(null);
  const [isDialogOpen, setDialogOpen] = useState(false);

  const usersQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'users');
  }, [firestore]);

  const { data: users, isLoading } = useCollection<UserProfile>(usersQuery);

  const handleRoleChange = (user: UserProfile) => {
    setUserToUpdate(user);
    setDialogOpen(true);
  };

  const confirmRoleChange = () => {
    if (!firestore || !userToUpdate) return;
    
    const newRole = userToUpdate.role === 'admin' ? 'branch' : 'admin';
    const userRef = doc(firestore, 'users', userToUpdate.uid);
    const updateData = { role: newRole };

    updateDoc(userRef, updateData)
      .then(() => {
        toast({
          title: 'User Role Updated',
          description: `${userToUpdate.displayName}'s role has been changed to ${newRole}.`,
        });
      })
      .catch((serverError) => {
        const permissionError = new FirestorePermissionError({
            path: userRef.path,
            operation: 'update',
            requestResourceData: updateData,
        });
        errorEmitter.emit('permission-error', permissionError);
      });

    setDialogOpen(false);
    setUserToUpdate(null);
  };
  
  if (isProfileLoading) {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (profile?.role !== 'admin') {
    return <AccessDenied message="You do not have permission to view this page." />;
  }

  const getStatusBadgeVariant = (status: UserProfile['status']) => {
    switch (status) {
      case 'approved': return 'default';
      case 'pending': return 'outline';
      case 'rejected': return 'destructive';
      default: return 'secondary';
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-3xl font-headline font-bold">User Management</h1>

      <Card>
        <CardHeader>
          <CardTitle className="font-headline">All Users</CardTitle>
          <CardDescription>
            Manage user roles and view account statuses.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center items-center h-40">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Branch</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users && users.length > 0 ? (
                  users.map((user) => (
                    <TableRow key={(user as any).id}>
                      <TableCell className="flex items-center gap-3">
                        <Avatar>
                          <AvatarImage src={user.photoURL ?? undefined} alt={user.displayName ?? ''} />
                          <AvatarFallback>
                            {user.displayName?.charAt(0).toUpperCase() ?? user.email?.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <span className="font-medium">{user.displayName}</span>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{user.email}</TableCell>
                      <TableCell>{user.branchName || 'N/A'}</TableCell>
                      <TableCell>
                        <Badge variant={user.role === 'admin' ? 'secondary' : 'outline'}>
                            {user.role === 'admin' ? <ShieldCheck className="mr-1 h-3.5 w-3.5" /> : null}
                            {user.role}
                        </Badge>
                      </TableCell>
                       <TableCell>
                        <Badge variant={getStatusBadgeVariant(user.status)}>
                          {user.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {user.uid !== profile.uid && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleRoleChange(user)}
                            >
                                <UserCog className="mr-2 h-4 w-4" />
                                Switch Role
                            </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center h-24 text-muted-foreground">
                      No users found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      
      <AlertDialog open={isDialogOpen} onOpenChange={setDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will change the role for <span className="font-bold">{userToUpdate?.displayName}</span> from <span className="font-bold">{userToUpdate?.role}</span> to <span className="font-bold">{userToUpdate?.role === 'admin' ? 'branch' : 'admin'}</span>. 
              They will gain or lose administrative privileges.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmRoleChange}>Confirm Change</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

    </div>
  );
}
