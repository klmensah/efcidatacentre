'use server';

/**
 * @fileOverview Analyzes data reports for anomalies and suggests possible reasons or actions.
 *
 * - analyzeDataForAnomalies - A function that analyzes reports for anomalies.
 * - AnalyzeDataAnomaliesInput - The input type for the analyzeDataForAnomalies function.
 * - AnalyzeDataAnomaliesOutput - The return type for the analyzeDataForAnomalies function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AnalyzeDataAnomaliesInputSchema = z.object({
  reportType: z.enum(['income', 'attendance', 'expenditures']).describe('The type of report to analyze.'),
  reportData: z.string().describe('The report data in a string format, such as JSON or CSV.'),
  previousReportData: z.string().optional().describe('The previous report data for comparison, in the same format as reportData.'),
});
export type AnalyzeDataAnomaliesInput = z.infer<typeof AnalyzeDataAnomaliesInputSchema>;

const AnalyzeDataAnomaliesOutputSchema = z.object({
  anomalies: z.array(z.string()).describe('A list of identified anomalies in the report.'),
  suggestions: z.array(z.string()).describe('A list of suggestions for possible reasons or actions related to the anomalies.'),
});
export type AnalyzeDataAnomaliesOutput = z.infer<typeof AnalyzeDataAnomaliesOutputSchema>;

export async function analyzeDataForAnomalies(input: AnalyzeDataAnomaliesInput): Promise<AnalyzeDataAnomaliesOutput> {
  return analyzeDataAnomaliesFlow(input);
}

const prompt = ai.definePrompt({
  name: 'analyzeDataAnomaliesPrompt',
  input: {schema: AnalyzeDataAnomaliesInputSchema},
  output: {schema: AnalyzeDataAnomaliesOutputSchema},
  prompt: `You are an AI assistant specialized in analyzing data reports for anomalies and providing suggestions.

You will receive a data report of type {{{reportType}}} in the following format:

Report Data:
{{reportData}}

{% if previousReportData %}
You also have access to the previous report data for comparison:

Previous Report Data:
{{previousReportData}}
{% endif %}

Identify any anomalies in the report and suggest possible reasons or actions related to these anomalies.
Anomalies can be unexpected increases or decreases in values, inconsistencies, or deviations from expected patterns.

Present the anomalies as a list of strings, and the suggestions as a list of strings as well.
`,
});

const analyzeDataAnomaliesFlow = ai.defineFlow(
  {
    name: 'analyzeDataAnomaliesFlow',
    inputSchema: AnalyzeDataAnomaliesInputSchema,
    outputSchema: AnalyzeDataAnomaliesOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
