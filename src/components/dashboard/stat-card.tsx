
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
  } from "@/components/ui/card"
  import { cn } from "@/lib/utils";
  import type { ReactNode } from "react"
  
  interface StatCardProps {
    title: string;
    value: string;
    icon: ReactNode;
    description?: string;
    valueClassName?: string;
  }
  
  export default function StatCard({ title, value, icon, description, valueClassName }: StatCardProps) {
    return (
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium font-body">{title}</CardTitle>
          {icon}
        </CardHeader>
        <CardContent className="break-words">
          <div className={cn("text-2xl font-bold text-center", valueClassName)}>{value}</div>
          <p className="text-xs text-muted-foreground text-center">{description}</p>
        </CardContent>
      </Card>
    )
  }
  
