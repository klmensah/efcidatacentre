'use client';
import { create } from 'zustand';
import { tithersData, membersData } from '@/lib/mock-data';
import { Tither, Member } from '@/lib/types';
import { devtools, persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';

type IncomeRecord = {
    serviceDate: Date;
    serviceType: 'sunday_service' | 'teaching_service' | 'prayer_service' | 'all_night_miracle_service' | 'convention';
    firstOffering: number;
    secondOffering: number;
    childrenOffering: number;
    tithes: number;
    covenantOffering: number;
    thanksgivingOffering: number;
    specialDonations: number;
    depositDate: Date;
    paymentMethod: 'cash' | 'bank_transfer' | 'cheque' | 'momo_transfer';
    paymentReference?: string;
};

type ContributionRecord = {
    monthYear: Date;
    totalIncome: number;
    contributionAmount: number;
    depositDate: Date;
    receiptNumber: string;
    depositedBy: string;
};

type ExpenditureRecord = {
    expenditureType: 'equipment' | 'light_bill' | 'water_bill' | 'decor' | 'salaries' | 'maintenance' | 'miscellaneous' | 'other';
    approvalDate: Date;
    amount: number;
    description: string;
    receiptNumber?: string;
    paymentDate: Date;
    approvedBy: string;
    remarks?: string;
};

type ServiceRecord = {
    serviceDate: Date;
    serviceType: 'sunday_service' | 'teaching_service' | 'prayer_service' | 'all_night_miracle_service' | 'convention';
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
    sermon: {
        title: string;
        anchorScripture: string;
        summary: string;
    };
    remarks?: string;
};

type UserRole = 'admin' | 'branch';

type AppState = {
  // App state
  userRole: UserRole;
  branchName: string;
  
  // Data
  tithers: Tither[];
  members: Member[];
  incomeRecords: IncomeRecord[];
  contributionRecords: ContributionRecord[];
  expenditureRecords: ExpenditureRecord[];
  serviceRecords: ServiceRecord[];

  // Actions
  setUserRole: (role: UserRole) => void;
  setBranchName: (name: string) => void;
  addTither: (tither: Tither) => void;
  updateTither: (index: number, tither: Tither) => void;
  addMember: (member: Member) => void;
  updateMember: (index: number, member: Member) => void;
  addIncomeRecord: (record: IncomeRecord) => void;
  updateIncomeRecord: (index: number, record: IncomeRecord) => void;
  addContributionRecord: (record: ContributionRecord) => void;
  updateContributionRecord: (index: number, record: ContributionRecord) => void;
  addExpenditureRecord: (record: ExpenditureRecord) => void;
  updateExpenditureRecord: (index: number, record: ExpenditureRecord) => void;
  addServiceRecord: (record: ServiceRecord) => void;
  updateServiceRecord: (index: number, record: ServiceRecord) => void;
};

export const useAppStore = create<AppState>()(
  devtools(
    persist(
      immer((set) => ({
        // Initial state
        userRole: 'branch',
        branchName: 'Headquarters',
        tithers: tithersData,
        members: membersData,
        incomeRecords: [],
        contributionRecords: [],
        expenditureRecords: [],
        serviceRecords: [],
        
        // Actions
        setUserRole: (role) => set({ userRole: role }),
        setBranchName: (name) => set({ branchName: name }),

        addTither: (tither) => set(state => { state.tithers.push(tither) }),
        updateTither: (index, tither) => set(state => { state.tithers[index] = tither }),

        addMember: (member) => set(state => { state.members.push(member) }),
        updateMember: (index, member) => set(state => { state.members[index] = member }),

        addIncomeRecord: (record) => set(state => { state.incomeRecords.push(record) }),
        updateIncomeRecord: (index, record) => set(state => { state.incomeRecords[index] = record }),
        
        addContributionRecord: (record) => set(state => { state.contributionRecords.push(record) }),
        updateContributionRecord: (index, record) => set(state => { state.contributionRecords[index] = record }),
        
        addExpenditureRecord: (record) => set(state => { state.expenditureRecords.push(record) }),
        updateExpenditureRecord: (index, record) => set(state => { state.expenditureRecords[index] = record }),
        
        addServiceRecord: (record) => set(state => { state.serviceRecords.push(record) }),
        updateServiceRecord: (index, record) => set(state => { state.serviceRecords[index] = record }),

      })),
      {
        name: 'efci-data-storage',
      }
    )
  )
);
