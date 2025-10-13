
import { Timestamp } from 'firebase/firestore';
import { format } from 'date-fns';

const flattenObject = (obj: any, parentKey = ''): Record<string, any> => {
    return Object.keys(obj).reduce((acc, key) => {
        const newKey = parentKey ? `${parentKey}_${key}` : key;
        if (typeof obj[key] === 'object' && obj[key] !== null && !Array.isArray(obj[key]) && !(obj[key] instanceof Timestamp)) {
            Object.assign(acc, flattenObject(obj[key], newKey));
        } else {
            acc[newKey] = obj[key];
        }
        return acc;
    }, {} as Record<string, any>);
};

const convertToCSV = (data: any[]) => {
    if (!data || data.length === 0) {
        return "";
    }

    const flattenedData = data.map(row => flattenObject(row));
    
    // Get all unique headers from all rows
    const headerSet = new Set<string>();
    flattenedData.forEach(row => {
        Object.keys(row).forEach(key => headerSet.add(key));
    });
    const headers = Array.from(headerSet);

    // Helper function to safely escape CSV fields
    const escapeField = (field: any): string => {
        if (field === null || field === undefined) {
            return '';
        }
        
        if (field instanceof Timestamp) {
            return format(field.toDate(), 'yyyy-MM-dd HH:mm:ss');
        }

        const stringField = String(field);
        
        if (stringField.includes(',') || stringField.includes('"') || stringField.includes('\n')) {
            return `"${stringField.replace(/"/g, '""')}"`;
        }
        return stringField;
    };

    const csvRows = [
        headers.join(','), // Header row
        ...flattenedData.map(row => 
            headers.map(header => escapeField(row[header])).join(',')
        )
    ];

    return csvRows.join('\r\n');
};


export const downloadAsCSV = (data: any[], filename: string) => {
    const csvString = convertToCSV(data);
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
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
