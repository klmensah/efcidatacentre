

const convertToCSV = (data: any[]) => {
    if (!data || data.length === 0) {
        return "";
    }
    
    // Helper function to safely escape CSV fields
    const escapeField = (field: any): string => {
        if (field === null || field === undefined) {
            return '';
        }
        const stringField = String(field);
        // If the field contains a comma, double quote, or newline, wrap it in double quotes
        if (stringField.includes(',') || stringField.includes('"') || stringField.includes('\n')) {
            // Within a double-quoted field, any double quotes must be escaped by another double quote
            return `"${stringField.replace(/"/g, '""')}"`;
        }
        return stringField;
    };

    const header = Object.keys(data[0]);
    const csv = [
        header.map(escapeField).join(','), // Escape headers as well
        ...data.map(row => header.map(fieldName => escapeField(row[fieldName])).join(','))
    ].join('\r\n');

    return csv;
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
