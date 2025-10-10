'use server';

import { 
  summarizeSermonAndExtractActions,
  type SummarizeSermonAndExtractActionsInput,
  type SummarizeSermonAndExtractActionsOutput
} from '@/ai/flows/summarize-sermon-and-extract-actions';
import {
  analyzeDataForAnomalies,
  type AnalyzeDataAnomaliesInput,
  type AnalyzeDataAnomaliesOutput
} from '@/ai/flows/analyze-data-anomalies';

export async function runSermonAnalysis(
  input: SummarizeSermonAndExtractActionsInput
): Promise<SummarizeSermonAndExtractActionsOutput> {
  try {
    const result = await summarizeSermonAndExtractActions(input);
    return result;
  } catch (error) {
    console.error("Sermon analysis failed:", error);
    throw new Error("Failed to analyze sermon. Please try again.");
  }
}

export async function runDataAnomalyAnalysis(
  input: AnalyzeDataAnomaliesInput
): Promise<AnalyzeDataAnomaliesOutput> {
  try {
    const result = await analyzeDataForAnomalies(input);
    return result;
  } catch (error) {
    console.error("Data anomaly analysis failed:", error);
    throw new Error("Failed to analyze data. Please try again.");
  }
}
