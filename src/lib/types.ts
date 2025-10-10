
export interface ServiceRecord {
    id: string;
    date: string;
    type: 'Sunday Service' | 'Midweek Service' | 'Special Event';
    income: {
      offerings: number;
      tithes: number;
    };
    attendance: {
      male: number;
      female: number;
      children: number;
      firstTimers: number;
      salvationDecisions: number;
    };
  }
  
  export interface Sermon {
    id: string;
    preacher: string;
    branch: string;
    title: string;
    anchorScripture: string;
    summary: string;
    aiSummary?: string;
    aiActionItems?: string[];
  }
  
  export interface Expenditure {
    id: string;
    type: string;
    approvalDate: string;
    amount: number;
    description: string;
    receiptNumber: string;
    paymentDate: string;
    approver: string;
    remarks?: string;
  }
  
  export interface MonthlyContribution {
    id: string;
    month: string;
    year: number;
    totalIncome: number;
    percentage: number;
    amountDeposited: number;
    depositDate: string;
    receiptNumber: string;
    depositedBy: string;
  }
  
  export interface Tither {
    id: string;
    date: string;
    name: string;
    amount: number;
  }
  
  export interface Member {
    id: string;
    membershipNumber: string;
    fullName: string;
    address: string;
    dateOfBirth: string;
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
  }
  
