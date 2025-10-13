
import { Timestamp } from 'firebase/firestore';
import { format } from 'date-fns';
import { ReportData } from './types';

const flattenObject = (obj: any, parentKey = ''): Record<string, any> => {
    return Object.keys(obj).reduce((acc, key) => {
        const newKey = parentKey ? `${parentKey}_${key}` : key;
        if (key !== 'id' && typeof obj[key] === 'object' && obj[key] !== null && !Array.isArray(obj[key]) && !(obj[key] instanceof Timestamp)) {
            Object.assign(acc, flattenObject(obj[key], newKey));
        } else if (key !== 'id') {
            acc[newKey] = obj[key];
        }
        return acc;
    }, {} as Record<string, any>);
};

const escapeField = (field: any): string => {
    if (field === null || field === undefined) {
        return '';
    }
    
    if (field instanceof Timestamp) {
        // Consistent date formatting
        return format(field.toDate(), 'yyyy-MM-dd');
    }

    const stringField = String(field);
    
    if (stringField.includes(',') || stringField.includes('"') || stringField.includes('\n')) {
        return `"${stringField.replace(/"/g, '""')}"`;
    }
    return stringField;
};

const convertToCSV = (reportData: ReportData) => {
    const { data, reportType, summary } = reportData;
    if (!data || data.length === 0) {
        return "";
    }

    let headers: string[] = [];
    let csvRows: string[] = [];

    switch (reportType) {
        case 'service_data':
            headers = ['Service Date', 'Branch', 'Service Type', 'Preacher', 'Total Attendance', 'Sermon Title'];
            csvRows = [
                headers.join(','),
                ...data.map(row => [
                    escapeField(row.serviceDate),
                    escapeField(row.branchName),
                    escapeField(row.serviceType?.replace(/_/g, ' ')),
                    escapeField(row.preacher),
                    escapeField(row.attendance?.total),
                    escapeField(row.sermon?.title)
                ].join(','))
            ];
            break;
        
        case 'income_summary': {
            const getTotalIncome = (record: any) => record.firstOffering + record.secondOffering + record.childrenOffering + record.tithes + record.covenantOffering + record.thanksgivingOffering + record.specialDonations;
            headers = ['Service Date', 'Branch', 'Service Type', '1st Offering', '2nd Offering', 'Children', 'Tithes', 'Covenant', 'Thanksgiving', 'Special', 'Total Income'];
            const body = data.map(row => [
                    escapeField(row.serviceDate),
                    escapeField(row.branchName),
                    escapeField(row.serviceType?.replace(/_/g, ' ')),
                    escapeField(row.firstOffering),
                    escapeField(row.secondOffering),
                    escapeField(row.childrenOffering),
                    escapeField(row.tithes),
                    escapeField(row.covenantOffering),
                    escapeField(row.thanksgivingOffering),
                    escapeField(row.specialDonations),
                    escapeField(getTotalIncome(row)),
            ].join(','));
            
            const totalRow = Array(headers.length).fill('');
            totalRow[0] = 'Total';
            totalRow[headers.length - 1] = escapeField(summary.totalIncome);

            csvRows = [headers.join(','), ...body, totalRow.join(',')];
            break;
        }

        case 'expenditure_summary': {
            headers = ['Approval Date', 'Branch', 'Description', 'Type', 'Amount'];
            const body = data.map(row => [
                    escapeField(row.approvalDate),
                    escapeField(row.branchName),
                    escapeField(row.description),
                    escapeField(row.expenditureType?.replace(/_/g, ' ')),
                    escapeField(row.amount),
            ].join(','));

            const totalRow = Array(headers.length).fill('');
            totalRow[0] = 'Total';
            totalRow[headers.length - 1] = escapeField(summary.totalExpenditure);

            csvRows = [headers.join(','), ...body, totalRow.join(',')];
            break;
        }

        case 'monthly_contributions': {
            headers = ['Month/Year', 'Branch', 'Deposited By', 'Amount'];
            const body = data.map(row => [
                    escapeField(row.monthYear),
                    escapeField(row.branchName),
                    escapeField(row.depositedBy),
                    escapeField(row.contributionAmount),
            ].join(','));
            
            const totalRow = Array(headers.length).fill('');
            totalRow[0] = 'Total';
            totalRow[headers.length - 1] = escapeField(summary.totalContributions);

            csvRows = [headers.join(','), ...body, totalRow.join(',')];
            break;
        }

        case 'tithers': {
            headers = ['Date', 'Branch', 'Membership ID', 'Amount'];
             const body = data.map(row => [
                    escapeField(row.date),
                    escapeField(row.branchName),
                    escapeField(row.membershipId),
                    escapeField(row.amount),
            ].join(','));
            
            const totalRow = Array(headers.length).fill('');
            totalRow[0] = 'Total';
            totalRow[headers.length - 1] = escapeField(summary.totalTithers);

            csvRows = [headers.join(','), ...body, totalRow.join(',')];
            break;
        }

        case 'members':
            headers = ['Membership ID', 'Full Name', 'Contact', 'Department', 'Branch'];
            csvRows = [
                headers.join(','),
                ...data.map(row => [
                    escapeField(row.membershipNumber),
                    escapeField(row.fullName),
                    escapeField(row.contact?.phone),
                    escapeField(row.department || 'N/A'),
                    escapeField(row.branchName)
                ].join(','))
            ];
            break;
        
        default: {
            // Generic handling for other report types
            const flattenedData = data.map(row => flattenObject(row));
            
            const headerSet = new Set<string>();
            flattenedData.forEach(row => {
                Object.keys(row).forEach(key => headerSet.add(key));
            });
            const dynamicHeaders = Array.from(headerSet);

            csvRows = [
                dynamicHeaders.join(','),
                ...flattenedData.map(row => 
                    dynamicHeaders.map(header => escapeField(row[header])).join(',')
                )
            ];
        }
    }
    
    return csvRows.join('\r\n');
};


export const downloadAsCSV = (reportData: ReportData, filename: string) => {
    const csvString = convertToCSV(reportData);
    const blob = new Blob([`\uFEFF${csvString}`], { type: 'text/csv;charset=utf-8;' }); // Add BOM for Excel
    const link = document.createElement("a");
    if (link.download !== undefined) {
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", `${filename}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
};
