
import { Firestore, collection, collectionGroup, getDocs, query, where, Timestamp, FirestoreError } from 'firebase/firestore';
import { ServiceData, IncomeRecord, Expenditure, MonthlyContribution, Tither, Member } from './types';
import { FirestorePermissionError } from '@/firebase/errors';
import { errorEmitter } from '@/firebase/error-emitter';

type ReportCriteria = {
    reportType: string;
    periodType: string;
    year: string;
    month?: string;
    quarter?: string;
    branchId: string; // Can be 'all' for consolidated reports
}

async function getBranchNameMap(db: Firestore): Promise<Map<string, string>> {
    const usersSnapshot = await getDocs(collection(db, 'users'));
    const branchMap = new Map<string, string>();
    usersSnapshot.forEach(doc => {
        const user = doc.data();
        if (user.branchId && user.branchName) {
            branchMap.set(user.branchId, user.branchName);
        }
    });
    return branchMap;
}

export async function generateReportData(db: Firestore, criteria: ReportCriteria) {
    const { reportType, periodType, year, month, quarter, branchId } = criteria;

    let startDate: Date | null = null;
    let endDate: Date | null = null;
    
    if (reportType !== 'members') {
        const numericYear = parseInt(year);
        if (periodType === 'monthly' && month) {
            const numericMonth = parseInt(month);
            startDate = new Date(numericYear, numericMonth, 1);
            endDate = new Date(numericYear, numericMonth + 1, 0, 23, 59, 59);
        } else if (periodType === 'quarterly' && quarter) {
            const numericQuarter = parseInt(quarter);
            const startMonth = (numericQuarter - 1) * 3;
            startDate = new Date(numericYear, startMonth, 1);
            endDate = new Date(numericYear, startMonth + 3, 0, 23, 59, 59);
        } else {
            throw new Error("Invalid period specified for this report type.");
        }
    }
    
    const branchNameMap = await getBranchNameMap(db);
    
    let periodLabel: string;
    if (reportType === 'members') {
        periodLabel = branchId === 'all' ? 'All Members (All Branches)' : `All Members (${branchNameMap.get(branchId) || 'Unknown Branch'})`;
    } else if (startDate) {
        const dateLabel = periodType === 'monthly' ? `${startDate.toLocaleString('default', { month: 'long' })} ${year}` : `Q${quarter} ${year}`;
        const branchLabel = branchId === 'all' ? 'All Branches' : branchNameMap.get(branchId) || 'Unknown Branch';
        periodLabel = `${dateLabel} - ${branchLabel}`;
    } else {
        periodLabel = 'Report';
    }


    const fetchData = async (collectionName: string, dateField?: string) => {
        const isConsolidated = branchId === 'all';
        let dataQuery;

        if (isConsolidated) {
            dataQuery = collectionGroup(db, collectionName);
        } else {
            if (!branchId) {
                throw new Error("A branch ID is required to fetch data but was not provided.");
            }
            dataQuery = collection(db, `branches/${branchId}/${collectionName}`);
        }

        let finalQuery;
        if (dateField && startDate && endDate) {
             finalQuery = query(
                dataQuery,
                where(dateField, '>=', Timestamp.fromDate(startDate)),
                where(dateField, '<=', Timestamp.fromDate(endDate))
            );
        } else {
            finalQuery = query(dataQuery);
        }
        
        try {
            const snapshot = await getDocs(finalQuery);
            return snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data(),
                branchName: branchNameMap.get(doc.data().branchId) || 'Unknown',
            }));
        } catch (e) {
            if (e instanceof FirestoreError && e.code === 'permission-denied') {
                const pathForError = isConsolidated ? `All branches/${collectionName}` : `branches/${branchId}/${collectionName}`;
                const permissionError = new FirestorePermissionError({
                    path: pathForError,
                    operation: 'list',
                });
                errorEmitter.emit('permission-error', permissionError);
            }
            throw e;
        }
    };
    
    let data: any[] = [];
    let summary: any = {};

    switch (reportType) {
        case 'service_data':
            data = await fetchData('service_data', 'serviceDate');
            break;
        case 'income_summary':
            data = await fetchData('income', 'serviceDate');
            summary.totalIncome = data.reduce((acc, cur) => acc + (cur.firstOffering + cur.secondOffering + cur.childrenOffering + cur.tithes + cur.covenantOffering + cur.thanksgivingOffering + cur.specialDonations), 0);
            break;
        case 'expenditure_summary':
            data = await fetchData('expenditures', 'approvalDate');
            summary.totalExpenditure = data.reduce((acc, cur) => acc + cur.amount, 0);
            break;
        case 'income_vs_expenditure': {
            const incomeData = await fetchData('income', 'serviceDate');
            const expenditureData = await fetchData('expenditures', 'approvalDate');
            summary.totalIncome = incomeData.reduce((acc, cur) => acc + (cur.firstOffering + cur.secondOffering + cur.childrenOffering + cur.tithes + cur.covenantOffering + cur.thanksgivingOffering + cur.specialDonations), 0);
            summary.totalExpenditure = expenditureData.reduce((acc, cur) => acc + cur.amount, 0);
            summary.net = summary.totalIncome - summary.totalExpenditure;
            data = [{ id: '1', ...summary, branchName: branchId === 'all' ? 'All Branches' : branchNameMap.get(branchId) }]; // Use a dummy array
            break;
        }
        case 'monthly_contributions':
            data = await fetchData('monthly_contributions', 'monthYear');
            summary.totalContributions = data.reduce((acc, cur) => acc + cur.contributionAmount, 0);
            break;
        case 'tithers':
            data = await fetchData('tithers', 'date');
            summary.totalTithers = data.reduce((acc, cur) => acc + cur.amount, 0);
            break;
        case 'members':
            data = await fetchData('members');
            break;
        default:
            throw new Error("Unknown report type");
    }

    return { reportType, period: periodLabel, data, summary };
}
