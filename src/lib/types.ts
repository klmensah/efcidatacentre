

export type Sermon = {
  title: string;
  anchorScripture: string;
  summary: string;
};

export type ServiceData = {
  id?: string;
  serviceDate: any; // Can be Timestamp or string
  serviceType: 'sunday_service' | 'teaching_service' | 'prayer_service' | 'all_night_miracle_service' | 'convention';
  branchId: string;
  branch: string;
  preacher: string;
  attendance: {
    male: number;
    female: number;
    children: number;
    firstTimers: number;
    salvationDecisions: number;
    total: number;
  };
  sermon: Sermon;
  remarks?: string;
};

export type Expenditure = {
  id?: string;
  branchId: string;
  expenditureType: 'equipment' | 'light_bill' | 'water_bill' | 'decor' | 'salaries' | 'maintenance' | 'miscellaneous' | 'other';
  approvalDate: any;
  amount: number;
  description: string;
  receiptNumber?: string;
  paymentDate: any;
  approvedBy: string;
  remarks?: string;
};

export type MonthlyContribution = {
  id?: string;
  branchId: string;
  monthYear: any;
  totalIncome: number;
  contributionAmount: number;
  depositDate: any;
  receiptNumber: string;
  depositedBy: string;
};

export type Tither = {
  id?: string;
  branchId: string;
  date: any;
  membershipId: string;
  memberName: string;
  amount: number;
};

export type Member = {
  id?: string;
  branchId: string;
  branchName?: string;
  membershipNumber: string;
  fullName: string;
  address: string;
  dateOfBirth: any;
  contact: {
    phone: string;
    email?: string;
  };
  nextOfKin: {
    name: string;
    phone: string;
  };
  department?: string;
  passportPhotoUrl?: string;
};

export type IncomeRecord = {
  id?: string;
  branchId: string;
  serviceDate: any;
  serviceType: 'sunday_service' | 'teaching_service' | 'prayer_service' | 'all_night_miracle_service' | 'convention';
  firstOffering: number;
  secondOffering: number;
  childrenOffering: number;
  tithes: number;
  covenantOffering: number;
  thanksgivingOffering: number;
  specialDonations: number;
  depositDate: any;
  paymentMethod: 'cash' | 'bank_transfer' | 'cheque' | 'momo_transfer';
  paymentReference?: string;
};

export type ReportData = {
    reportType: string;
    period: string;
    data: any[];
    summary?: any;
}

    
