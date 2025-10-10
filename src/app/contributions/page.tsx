import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Wrench } from 'lucide-react';

export default function ContributionsPage() {
  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-3xl font-headline font-bold">Monthly Contribution Summary</h1>
      <Card className="flex-1">
        <CardHeader></CardHeader>
        <CardContent className="flex flex-col items-center justify-center text-center gap-4 min-h-[400px]">
            <div className="p-4 bg-muted rounded-full">
                <Wrench className="h-12 w-12 text-muted-foreground" />
            </div>
            <CardTitle className="font-headline">Under Construction</CardTitle>
            <p className="text-muted-foreground max-w-md">This page is currently being developed. Please check back later for the full monthly contribution summary form.</p>
        </CardContent>
      </Card>
    </div>
  );
}
