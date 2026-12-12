import {
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { ScanHistoryContext, type ScanHistoryEntry } from './ScanHistoryContext'
import type { UrlAnalysis } from '../lib/urlCheckerApi'

export function ScanHistoryProvider({ children }: { children: ReactNode }) {
  const [scans, setScans] = useState<ScanHistoryEntry[]>([])

  const addScan = useCallback((analysis: UrlAnalysis) => {
    setScans((current) => [
      {
        id: Date.now(),
        hostname: analysis.domainInfo.hostname,
        riskStatus: analysis.riskStatus,
        riskScore: analysis.riskScore,
        checkedAt: new Date().toISOString(),
      },
      ...current,
    ].slice(0, 8))
  }, [])

  const value = useMemo(() => ({ scans, addScan }), [scans, addScan])

  return (
    <ScanHistoryContext.Provider value={value}>
      {children}
    </ScanHistoryContext.Provider>
  )
}
