import { createContext, useContext } from 'react'
import type { UrlAnalysis } from '../lib/urlCheckerApi'

export interface ScanHistoryEntry {
  id: number
  hostname: string
  riskStatus: UrlAnalysis['riskStatus']
  riskScore: number
  checkedAt: string
}

export interface ScanHistoryValue {
  scans: ScanHistoryEntry[]
  addScan: (analysis: UrlAnalysis) => void
}

export const ScanHistoryContext = createContext<ScanHistoryValue | null>(null)

export function useScanHistory(): ScanHistoryValue {
  const context = useContext(ScanHistoryContext)

  if (!context) {
    throw new Error('useScanHistory must be used within a ScanHistoryProvider.')
  }

  return context
}
