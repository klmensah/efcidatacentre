'use client';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, ListTodo, FileText, Sparkles } from 'lucide-react';
import { runSermonAnalysis } from '@/app/actions';
import { type SummarizeSermonAndExtractActionsOutput } from '@/ai/flows/summarize-sermon-and-extract-actions';
import { useToast } from '@/hooks/use-toast';

const FormSchema = z.object({
  preacher: z.string().min(2, { message: 'Preacher name is required.' }),
  branch: z.string().min(2, { message: 'Branch name is required.' }),
  title: z.string().min(3, { message: 'Sermon title is required.' }),
  scripture: z.string().min(3, { message: 'Anchor scripture is required.' }),
  summary: z.string().min(20, { message: 'Summary must be at least 20 characters.' }),
});

export default function SermonClientPage() {
  const [analysisResult, setAnalysisResult] = useState<SummarizeSermonAndExtractActionsOutput | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const form = useForm<z.infer<typeof FormSchema>>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      preacher: '',
      branch: '',
      title: '',
      scripture: '',
      summary: '',
    },
  });

  async function onSubmit(data: z.infer<typeof FormSchema>) {
    setIsLoading(true);
    setAnalysisResult(null);
    try {
      const result = await runSermonAnalysis(data);
      setAnalysisResult(result);
      toast({
        title: "Analysis Complete",
        description: "Sermon summary and action items have been generated.",
      });
    } catch (error) {
      console.error(error);
      toast({
        variant: "destructive",
        title: "Analysis Failed",
        description: "An error occurred during AI analysis. Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="grid md:grid-cols-2 gap-8 items-start">
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">Enter Sermon Details</CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid sm:grid-cols-2 gap-4">
                <FormField control={form.control} name="preacher" render={({ field }) => (
                  <FormItem><FormLabel>Preacher</FormLabel><FormControl><Input placeholder="e.g., Rev. John Doe" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="branch" render={({ field }) => (
                  <FormItem><FormLabel>Branch</FormLabel><FormControl><Input placeholder="e.g., Headquarters" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
              </div>
              <FormField control={form.control} name="title" render={({ field }) => (
                <FormItem><FormLabel>Sermon Title</FormLabel><FormControl><Input placeholder="Title of the sermon" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="scripture" render={({ field }) => (
                <FormItem><FormLabel>Anchor Scripture</FormLabel><FormControl><Input placeholder="e.g., John 3:16" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="summary" render={({ field }) => (
                <FormItem><FormLabel>Brief Summary</FormLabel><FormControl><Textarea placeholder="Provide a brief summary of the sermon..." className="min-h-[120px]" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <Button type="submit" disabled={isLoading} className="w-full">
                {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Analyzing...</> : <><Sparkles className="mr-2 h-4 w-4" /> Generate AI Summary & Actions</>}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>

      <div className="space-y-6">
        <h2 className="text-2xl font-headline font-bold">AI Generated Content</h2>
        {isLoading && (
            <div className="flex items-center justify-center rounded-lg border border-dashed p-12 text-center">
                <div className="flex flex-col items-center gap-2 text-muted-foreground">
                    <Loader2 className="h-8 w-8 animate-spin text-primary"/>
                    <p>AI is processing the sermon...</p>
                </div>
            </div>
        )}
        {analysisResult ? (
          <div className="space-y-4">
            <Alert>
              <FileText className="h-4 w-4" />
              <AlertTitle className="font-headline">AI Summary</AlertTitle>
              <AlertDescription>
                {analysisResult.summary}
              </AlertDescription>
            </Alert>
            <Alert>
              <ListTodo className="h-4 w-4" />
              <AlertTitle className="font-headline">Action Items</AlertTitle>
              <AlertDescription>
                <ul className="list-disc space-y-1 pl-5 mt-2">
                  {analysisResult.actionItems.map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          </div>
        ) : !isLoading && (
            <div className="flex items-center justify-center rounded-lg border border-dashed p-12 text-center">
                <div className="flex flex-col items-center gap-2 text-muted-foreground">
                    <Sparkles className="h-8 w-8"/>
                    <p>Results will appear here after analysis.</p>
                </div>
            </div>
        )}
      </div>
    </div>
  );
}
