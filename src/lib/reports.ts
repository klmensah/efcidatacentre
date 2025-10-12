
import { Firestore, collection, getDocs, query, where, Timestamp, collectionGroup, FirestoreError } from 'firebase/firestore';
import { ServiceData, IncomeRecord, Expenditure, MonthlyContribution, Tither, Member } from './types';
import { FirestorePermissionError } from '@/firebase/errors';
import { errorEmitter } from '@/firebase/error-emitter';


type ReportCriteria = {
    reportType: string;
    periodType: string;
    year: string;
    month?: string;
    quarter?: string;
    branchId?: string;
}

export async function generateReportData(db: Firestore, criteria: ReportCriteria) {
    const { reportType, periodType, year, month, quarter, branchId } = criteria;

    let startDate: Date, endDate: Date;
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
        throw new Error("Invalid period specified.");
    }
    
    const periodLabel = periodType === 'monthly'
        ? `${startDate.toLocaleString('default', { month: 'long' })} ${year}`
        : `Q${quarter} ${year}`;

    const branchNameMap = new Map<string, string>();
    if (branchId === 'all') {
        const usersSnapshot = await getDocs(collection(db, 'users'));
        usersSnapshot.forEach(doc => {
            const user = doc.data();
            if(user.branchId && user.branchName) {
                branchNameMap.set(user.branchId, user.branchName);
            }
        });
    }

    const fetchData = async (collectionName: string, dateField: string) => {
        let q;
        let pathForError = '';
        if (branchId && branchId !== 'all') {
             pathForError = `branches/${branchId}/${collectionName}`;
             q = query(
                collection(db, pathForError),
                where(dateField, '>=', Timestamp.fromDate(startDate)),
                where(dateField, '<=', Timestamp.fromDate(endDate))
            );
        } else {
             pathForError = collectionName;
             q = query(
                collectionGroup(db, collectionName),
                where(dateField, '>=', Timestamp.fromDate(startDate)),
                where(dateField, '<=', Timestamp.fromDate(endDate))
            );
        }
        
        try {
            const snapshot = await getDocs(q);
            return snapshot.docs.map(doc => {
                const docData = { id: doc.id, ...doc.data() };
                if (branchId === 'all') {
                    return { ...docData, branchName: branchNameMap.get((docData as any).branchId) || 'Unknown' };
                }
                return docData;
            });
        } catch (e) {
            if (e instanceof FirestoreError && e.code === 'permission-denied') {
                const permissionError = new FirestorePermissionError({
                    path: pathForError,
                    operation: 'list',
                });
                errorEmitter.emit('permission-error', permissionError);
            }
            // Re-throw other errors
            throw e;
        }
    }
    
    let data: any[] = [];
    let summary: any = {};

    switch (reportType) {
        case 'service_data':
            data = await fetchData('service_data', 'serviceDate') as ServiceData[];
            break;
        case 'income_summary':
            data = await fetchData('income', 'serviceDate') as IncomeRecord[];
            summary.totalIncome = data.reduce((acc, cur) => acc + (cur.firstOffering + cur.secondOffering + cur.childrenOffering + cur.tithes + cur.covenantOffering + cur.thanksgivingOffering + cur.specialDonations), 0);
            break;
        case 'expenditure_summary':
            data = await fetchData('expenditures', 'paymentDate') as Expenditure[];
            summary.totalExpenditure = data.reduce((acc, cur) => acc + cur.amount, 0);
            break;
        case 'income_vs_expenditure': {
            const incomeData = await fetchData('income', 'serviceDate') as IncomeRecord[];
            const expenditureData = await fetchData('expenditures', 'paymentDate') as Expenditure[];
            summary.totalIncome = incomeData.reduce((acc, cur) => acc + (cur.firstOffering + cur.secondOffering + cur.childrenOffering + cur.tithes + cur.covenantOffering + cur.thanksgivingOffering + cur.specialDonations), 0);
            summary.totalExpenditure = expenditureData.reduce((acc, cur) => acc + cur.amount, 0);
            summary.net = summary.totalIncome - summary.totalExpenditure;
            data = [{ id: '1', ...summary }]; // Data for this report is just the summary
            break;
        }
        case 'monthly_contributions':
            data = await fetchData('monthly_contributions', 'monthYear') as MonthlyContribution[];
            summary.totalContributions = data.reduce((acc, cur) => acc + cur.contributionAmount, 0);
            break;
        case 'tithers':
            data = await fetchData('tithers', 'date') as Tither[];
            break;
        case 'members': {
             let q;
             let pathForError = '';
            if (branchId && branchId !== 'all') {
                pathForError = `branches/${branchId}/members`;
                q = query(collection(db, pathForError));
            } else {
                pathForError = 'members';
                q = query(collectionGroup(db, pathForError));
            }
            try {
                const snapshot = await getDocs(q);
                 data = snapshot.docs.map(doc => {
                    const docData = { id: doc.id, ...doc.data() } as Member;
                     if (branchId === 'all') {
                        return { ...docData, branchName: branchNameMap.get(docData.branchId) || 'Unknown' };
                    }
                    return docData;
                });
            } catch (e) {
                if (e instanceof FirestoreError && e.code === 'permission-denied') {
                    const permissionError = new FirestorePermissionError({
                        path: pathForError,
                        operation: 'list',
                    });
                    errorEmitter.emit('permission-error', permissionError);
                }
                throw e;
            }
            break;
        }
        default:
            throw new Error("Unknown report type");
    }

    return { reportType, period: periodLabel, data, summary };
}
