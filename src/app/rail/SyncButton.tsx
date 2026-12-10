import { Check, CloudOff, RefreshCw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { forceSync, useSyncState, type ForceSyncResult } from '@/core/syncStatus'

const DONE_FLASH_MS = 2000

const LABEL = {
  synced: 'Synced. Click to sync now',
  syncing: 'Syncing…',
  offline: 'Offline. Changes sync when you reconnect',
} as const

const RESULT_TEXT = {
  synced: 'Sync complete',
  offline: 'Offline. Changes sync when you reconnect',
  timeout: 'Still syncing in the background',
} as const satisfies Record<ForceSyncResult, string>

/** Rail sync indicator; clicking reconnects and waits for queued writes. */
export const SyncButton = ({ className }: { readonly className: string }) => {
  const state = useSyncState()
  const [result, setResult] = useState<ForceSyncResult | null>(null)

  // The result (check mark / message) shows briefly, then the live state takes over again.
  useEffect(() => {
    if (!result) return
    const id = setTimeout(() => setResult(null), DONE_FLASH_MS)
    return () => clearTimeout(id)
  }, [result])

  const sync = async () => {
    setResult(null)
    setResult(await forceSync())
  }

  const icon = (() => {
    if (state === 'offline') return <CloudOff className="size-5" aria-hidden />
    if (result === 'synced' && state === 'synced') return <Check className="size-5 text-accent" aria-hidden />
    return <RefreshCw className={`size-5 ${state === 'syncing' ? 'animate-spin motion-reduce:animate-none' : ''}`} aria-hidden />
  })()

  return (
    <>
      <button
        type="button"
        onClick={sync}
        disabled={state === 'syncing'}
        aria-label={LABEL[state]}
        title={LABEL[state]}
        className={`${className} disabled:cursor-default`}
      >
        {icon}
      </button>
      <span role="status" className="sr-only">
        {result ? RESULT_TEXT[result] : ''}
      </span>
    </>
  )
}
