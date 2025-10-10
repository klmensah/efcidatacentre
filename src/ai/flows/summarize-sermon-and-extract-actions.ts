'use server';

/**
 * @fileOverview A sermon summarization and action item extraction AI agent.
 *
 * - summarizeSermonAndExtractActions - A function that handles the sermon summarization and action item extraction process.
 * - SummarizeSermonAndExtractActionsInput - The input type for the summarizeSermonAndExtractActions function.
 * - SummarizeSermonAndExtractActionsOutput - The return type for the summarizeSermonAndExtractActions function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SummarizeSermonAndExtractActionsInputSchema = z.object({
  preacher: z.string().describe('The name of the preacher.'),
  branch: z.string().describe('The branch or location where the sermon was preached.'),
  title: z.string().describe('The title of the sermon.'),
  scripture: z.string().describe('The anchor scripture for the sermon.'),
  summary: z.string().describe('A brief summary of the sermon.'),
});
export type SummarizeSermonAndExtractActionsInput = z.infer<typeof SummarizeSermonAndExtractActionsInputSchema>;

const SummarizeSermonAndExtractActionsOutputSchema = z.object({
  summary: z.string().describe('A concise summary of the sermon.'),
  actionItems: z.array(z.string()).describe('Key action items for the congregation.'),
});
export type SummarizeSermonAndExtractActionsOutput = z.infer<typeof SummarizeSermonAndExtractActionsOutputSchema>;

export async function summarizeSermonAndExtractActions(
  input: SummarizeSermonAndExtractActionsInput
): Promise<SummarizeSermonAndExtractActionsOutput> {
  return summarizeSermonAndExtractActionsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'summarizeSermonAndExtractActionsPrompt',
  input: {schema: SummarizeSermonAndExtractActionsInputSchema},
  output: {schema: SummarizeSermonAndExtractActionsOutputSchema},
  prompt: `You are a helpful assistant tasked with summarizing sermons and extracting action items.

  Given the following sermon details, generate a concise summary and extract key action items for the congregation.

  Preacher: {{{preacher}}}
  Branch: {{{branch}}}
  Title: {{{title}}}
  Scripture: {{{scripture}}}
  Summary: {{{summary}}}

  Summary:
  {{{@jsonPath summary}}},

  Action Items:
  {{{@jsonPath actionItems}}}
  `,
});

const summarizeSermonAndExtractActionsFlow = ai.defineFlow(
  {
    name: 'summarizeSermonAndExtractActionsFlow',
    inputSchema: SummarizeSermonAndExtractActionsInputSchema,
    outputSchema: SummarizeSermonAndExtractActionsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
