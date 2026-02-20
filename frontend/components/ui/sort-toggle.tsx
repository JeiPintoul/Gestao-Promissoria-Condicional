"use client"

import { Button } from "@/components/ui/button"
import { ArrowUpDown } from "lucide-react"

interface SortToggleProps {
  readonly currentSort: string
  readonly onToggle: () => void
  readonly label: string
}

export function SortToggle({ currentSort, onToggle, label }: SortToggleProps) {
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={onToggle}
      className="gap-2"
    >
      <ArrowUpDown className="h-4 w-4" />
      {label}: {currentSort === "asc" ? "Mais Antigos" : "Mais Recentes"}
    </Button>
  )
}
