
import { type ChartConfig } from "@/components/ui/chart"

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
} satisfies ChartConfig;
