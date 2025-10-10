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
import { incomeReport, attendanceReport, expenditureReport } from '@/lib/mock-data';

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
  input: Pick<AnalyzeDataAnomaliesInput, 'reportType'>
): Promise<AnalyzeDataAnomaliesOutput> {
  
  let reportData = '';
  let previousReportData = '';

  switch (input.reportType) {
    case 'income':
      reportData = JSON.stringify(incomeReport.current);
      previousReportData = JSON.stringify(incomeReport.previous);
      break;
    case 'attendance':
      reportData = JSON.stringify(attendanceReport.current);
      previousReportData = JSON.stringify(attendanceReport.previous);
      break;
    case 'expenditures':
      reportData = JSON.stringify(expenditureReport.current);
      previousReportData = JSON.stringify(expenditureReport.previous);
      break;
    default:
      throw new Error("Invalid report type");
  }

  const analysisInput: AnalyzeDataAnomaliesInput = {
    reportType: input.reportType,
    reportData,
    previousReportData
  };
  
  try {
    const result = await analyzeDataForAnomalies(analysisInput);
    return result;
  } catch (error) {
    console.error("Data anomaly analysis failed:", error);
    throw new Error("Failed to analyze data. Please try again.");
  }
}
