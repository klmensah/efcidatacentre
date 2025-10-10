
import { type ChartConfig } from "@/components/ui/chart"
import { Tither, Member } from "./types";
import { format, subDays } from "date-fns";

export const attendanceData = [
  { month: "January", desktop: 1860, mobile: 800 },
  { month: "February", desktop: 3050, mobile: 2000 },
  { month: "March", desktop: 2370, mobile: 1200 },
  { month: "April", desktop: 730, mobile: 1900 },
  { month: "May", desktop: 2090, mobile: 1300 },
  { month: "June", desktop: 2140, mobile: 1100 },
]

export const incomeData = [
    { month: "January", desktop: 8600, mobile: 4800 },
    { month: "February", desktop: 9050, mobile: 7000 },
    { month: "March", desktop: 12370, mobile: 9200 },
    { month: "April", desktop: 5730, mobile: 6900 },
    { month: "May", desktop: 10090, mobile: 8300 },
    { month: "June", desktop: 12140, mobile: 10100 },
  ]
  
export const chartConfig = {
  desktop: {
    label: "Offerings",
    color: "hsl(var(--chart-1))",
  },
  mobile: {
    label: "Tithes",
    color: "hsl(var(--chart-2))",
  },
} satisfies ChartConfig

export const incomeReport = {
    current: {
      "2024-06-01": { offerings: 1200, tithes: 800 },
      "2024-06-08": { offerings: 1500, tithes: 950 },
      "2024-06-15": { offerings: 1100, tithes: 750 },
      "2024-06-22": { offerings: 2500, tithes: 1200 }, // Spike
      "2024-06-29": { offerings: 1300, tithes: 850 },
    },
    previous: {
        "2024-05-01": { offerings: 1100, tithes: 700 },
        "2024-05-08": { offerings: 1300, tithes: 850 },
        "2024-05-15": { offerings: 1000, tithes: 750 },
        "2024-05-22": { offerings: 1400, tithes: 900 },
        "2024-05-29": { offerings: 1200, tithes: 800 },
    }
}

export const attendanceReport = {
    current: {
        "2024-06-01": { men: 50, women: 70, children: 30 },
        "2024-06-08": { men: 55, women: 75, children: 35 },
        "2024-06-15": { men: 25, women: 30, children: 10 }, // Drop
        "2024-06-22": { men: 60, women: 80, children: 40 },
        "2024-06-29": { men: 58, women: 78, children: 38 },
    },
    previous: {
        "2024-05-01": { men: 52, women: 72, children: 32 },
        "2024-05-08": { men: 53, women: 73, children: 33 },
        "2024-05-15": { men: 55, women: 75, children: 35 },
        "2024-05-22": { men: 54, women: 74, children: 34 },
        "2024-05-29": { men: 56, women: 76, children: 36 },
    }
}

export const expenditureReport = {
    current: {
        "technical": 500,
        "welfare": 300,
        "honorarium": 1000,
        "missions": 2500, // Spike
        "utilities": 200,
    },
    previous: {
        "technical": 450,
        "welfare": 350,
        "honorarium": 1000,
        "missions": 500,
        "utilities": 220,
    }
}

const today = new Date();
const sunday = new Date(today);
sunday.setDate(today.getDate() - today.getDay());

export const membersData: Member[] = [
    { id: '1', membershipNumber: 'EFCI-001', fullName: 'Alice Johnson', address: '123 Gospel Rd, Accra', dateOfBirth: subDays(new Date(), 30 * 365).toISOString(), contact: { phone: '024-111-2222' }, nextOfKin: { name: 'Alex Johnson', phone: '024-111-2223' }, department: 'Choir', passportPhotoUrl: 'https://picsum.photos/seed/1/200/200' },
    { id: '2', membershipNumber: 'EFCI-002', fullName: 'Bob Williams', address: '456 Faith Ave, Accra', dateOfBirth: subDays(new Date(), 45 * 365).toISOString(), contact: { phone: '024-333-4444' }, nextOfKin: { name: 'Betty Williams', phone: '024-333-4445' }, department: 'Ushers', passportPhotoUrl: 'https://picsum.photos/seed/2/200/200' },
    { id: '3', membershipNumber: 'EFCI-003', fullName: 'Charlie Brown', address: '789 Grace Ln, Accra', dateOfBirth: subDays(new Date(), 22 * 365).toISOString(), contact: { phone: '024-555-6666' }, nextOfKin: { name: 'Catherine Brown', phone: '024-555-6667' }, department: 'Sunday School', passportPhotoUrl: '' },
    { id: '4', membershipNumber: 'EFCI-004', fullName: 'Diana Miller', address: '101 Victory St, Accra', dateOfBirth: subDays(new Date(), 50 * 365).toISOString(), contact: { phone: '024-777-8888' }, nextOfKin: { name: 'David Miller', phone: '024-777-8889' }, department: 'Welfare', passportPhotoUrl: 'https://picsum.photos/seed/4/200/200' },
    { id: '5', membershipNumber: 'EFCI-005', fullName: 'Eve Davis', address: '212 Mercy Blvd, Accra', dateOfBirth: subDays(new Date(), 35 * 365).toISOString(), contact: { phone: '024-999-0000' }, nextOfKin: { name: 'Edward Davis', phone: '024-999-0001' }, department: 'Technical', passportPhotoUrl: '' },
    { id: '6', membershipNumber: 'EFCI-006', fullName: 'Frank White', address: '333 Praise Pt, Accra', dateOfBirth: subDays(new Date(), 28 * 365).toISOString(), contact: { phone: '024-222-1111' }, nextOfKin: { name: 'Fiona White', phone: '024-222-1112' }, department: 'Prayer', passportPhotoUrl: 'https://picsum.photos/seed/6/200/200' }
]

export const tithersData: Tither[] = [
    { id: '1', date: format(sunday, 'yyyy-MM-dd'), name: 'Alice Johnson', amount: 150.00 },
    { id: '2', date: format(sunday, 'yyyy-MM-dd'), name: 'Bob Williams', amount: 200.50 },
    { id: '3', date: format(sunday, 'yyyy-MM-dd'), name: 'Charlie Brown', amount: 75.00 },
    { id: '4', date: format(sunday, 'yyyy-MM-dd'), name: 'Diana Miller', amount: 320.75 },
    { id: '5', date: '2024-07-07', name: 'Eve Davis', amount: 100.00 },
    { id: '6', date: '2024-07-07', name: 'Frank White', amount: 500.00 },
];
export { Tither, Member };
