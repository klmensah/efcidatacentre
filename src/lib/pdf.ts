
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { format } from 'date-fns';
import { Timestamp } from 'firebase/firestore';
import { ReportData } from './types';

// Extend the jsPDF interface to include autoTable
declare module 'jspdf' {
  interface jsPDF {
    autoTable: (options: any) => jsPDF;
  }
}

const getHeadersAndBody = (reportType: string, data: any[]) => {
    let headers: string[] = [];
    let body: (string | number)[][] = [];

    const getTotalIncome = (record: any) => record.firstOffering + record.secondOffering + record.childrenOffering + record.tithes + record.covenantOffering + record.thanksgivingOffering + record.specialDonations;

    switch (reportType) {
        case 'service_data':
            headers = ['Date', 'Branch', 'Type', 'Preacher', 'Attendance', 'Sermon Title'];
            body = data.map(row => [
                format((row.serviceDate as Timestamp).toDate(), 'PP'),
                row.branchName,
                row.serviceType.replace(/_/g, ' '),
                row.preacher,
                row.attendance.total,
                row.sermon.title,
            ]);
            break;
        case 'income_summary':
            headers = ['Date', 'Branch', 'Type', '1st Off.', '2nd Off.', 'Children', 'Tithes', 'Covenant', 'Thanks.', 'Special', 'Total'];
            body = data.map(row => [
                format((row.serviceDate as Timestamp).toDate(), 'PP'),
                row.branchName,
                row.serviceType.replace(/_/g, ' '),
                row.firstOffering.toFixed(2),
                row.secondOffering.toFixed(2),
                row.childrenOffering.toFixed(2),
                row.tithes.toFixed(2),
                row.covenantOffering.toFixed(2),
                row.thanksgivingOffering.toFixed(2),
                row.specialDonations.toFixed(2),
                `GHS ${getTotalIncome(row).toFixed(2)}`,
            ]);
            break;
        case 'expenditure_summary':
            headers = ['Approval Date', 'Branch', 'Description', 'Type', 'Amount'];
            body = data.map(row => [
                format((row.approvalDate as Timestamp).toDate(), 'PP'),
                row.branchName,
                row.description,
                row.expenditureType.replace(/_/g, ' '),
                `GHS ${row.amount.toFixed(2)}`,
            ]);
            break;
        case 'monthly_contributions':
            headers = ['Month/Year', 'Branch', 'Deposited By', 'Amount'];
            body = data.map(row => [
                format((row.monthYear as Timestamp).toDate(), 'MMM yyyy'),
                row.branchName,
                row.depositedBy,
                `GHS ${row.contributionAmount.toFixed(2)}`,
            ]);
            break;
        case 'tithers':
            headers = ['Date', 'Branch', 'Membership ID', 'Amount'];
            body = data.map(row => [
                format((row.date as Timestamp).toDate(), 'PP'),
                row.branchName,
                row.membershipId,
                `GHS ${row.amount.toFixed(2)}`,
            ]);
            break;
        case 'members':
            headers = ['ID', 'Branch', 'Name', 'Phone', 'Department'];
            body = data.map(row => [
                row.membershipNumber,
                row.branchName,
                row.fullName,
                row.contact.phone,
                row.department || 'N/A',
            ]);
            break;
        case 'income_vs_expenditure':
            // This case is handled separately as it doesn't have a simple data array
            return { headers: [], body: [] };
        default:
            return { headers: [], body: [] };
    }
    return { headers, body };
}


export const downloadAsPDF = (title: string, reportData: ReportData, filename: string) => {
    const { reportType, period, data, summary } = reportData;
    const doc = new jsPDF({ orientation: reportType === 'income_summary' ? 'landscape' : 'portrait' });

    doc.setFontSize(18);
    doc.text(title, 14, 22);
    doc.setFontSize(11);
    doc.setTextColor(100);
    doc.text(`Period: ${period}`, 14, 30);
    
    let startY = 40;

    if (reportType === 'income_vs_expenditure') {
        const incomeVsData = [
            ['Total Income', `GHS ${summary.totalIncome.toFixed(2)}`],
            ['Total Expenditure', `GHS ${summary.totalExpenditure.toFixed(2)}`],
            ['Net Balance', `GHS ${summary.net.toFixed(2)}`],
        ];
        doc.autoTable({
            startY,
            head: [['Metric', 'Amount']],
            body: incomeVsData,
            theme: 'striped',
            headStyles: { fillColor: [38, 38, 38] },
            styles: { font: 'helvetica', fontSize: 10 },
            didDrawCell: (data: any) => {
                 if (data.row.index === incomeVsData.length - 1) { // Final "Net" row
                    doc.setFont(doc.getFont().fontName, 'bold');
                 }
            }
        });

    } else {
        const { headers, body } = getHeadersAndBody(reportType, data);
        let finalBody = body;
        let footers = [];

        if (summary) {
             if (reportType === 'income_summary' && summary.totalIncome !== undefined) {
                const emptyCells = Array(headers.length - 2).fill('');
                footers.push(['Total', ...emptyCells, `GHS ${summary.totalIncome.toFixed(2)}`]);
            } else if (reportType === 'expenditure_summary' && summary.totalExpenditure !== undefined) {
                footers.push(['Total', '', '', '', `GHS ${summary.totalExpenditure.toFixed(2)}`]);
            } else if (reportType === 'monthly_contributions' && summary.totalContributions !== undefined) {
                footers.push(['Total', '', '', `GHS ${summary.totalContributions.toFixed(2)}`]);
            } else if (reportType === 'tithers' && summary.totalTithers !== undefined) {
                footers.push(['Total', '', '', `GHS ${summary.totalTithers.toFixed(2)}`]);
            }
        }
        
        if (footers.length > 0) {
            finalBody = [...body, ...footers];
        }

        doc.autoTable({
            startY,
            head: [headers],
            body: finalBody,
            theme: 'striped',
            headStyles: { fillColor: [38, 38, 38] },
            styles: { font: 'helvetica', fontSize: reportType === 'income_summary' ? 8 : 10 },
            didDrawCell: (data: any) => {
                 if (footers.length > 0 && data.row.index >= body.length) {
                    doc.setFont(doc.getFont().fontName, 'bold');
                 }
            }
        });
    }

    doc.save(`${filename}.pdf`);
};
