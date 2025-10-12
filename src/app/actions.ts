'use server';

import {
  analyzeDataForAnomalies,
  type AnalyzeDataAnomaliesInput,
  type AnalyzeDataAnomaliesOutput
} from '@/ai/flows/analyze-data-anomalies';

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
