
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

const convertToCSV = (data: any[], reportType: string) => {
    if (!data || data.length === 0) {
        return "";
    }

    if (reportType === 'service_data') {
        const headers = ['Service Date', 'Branch', 'Service Type', 'Preacher', 'Total Attendance', 'Sermon Title'];
        const csvRows = [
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
        return csvRows.join('\r\n');
    }

    // Generic handling for other report types
    const flattenedData = data.map(row => flattenObject(row));
    
    const headerSet = new Set<string>();
    flattenedData.forEach(row => {
        Object.keys(row).forEach(key => headerSet.add(key));
    });
    const headers = Array.from(headerSet);

    const csvRows = [
        headers.join(','),
        ...flattenedData.map(row => 
            headers.map(header => escapeField(row[header])).join(',')
        )
    ];

    return csvRows.join('\r\n');
};


export const downloadAsCSV = (reportData: ReportData, filename: string) => {
    const csvString = convertToCSV(reportData.data, reportData.reportType);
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
