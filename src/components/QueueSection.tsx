import { useEffect, useRef, useState } from 'react'
import type { QueueItem, QueueStatus } from '../types'
import { AddQueueItemForm } from './AddQueueItemForm'
import { QueueList } from './QueueList'

interface QueueSectionProps {
  items: QueueItem[]
  loading: boolean
  error: string | null
  onAdd: (item: QueueItem) => void
  onStatusChange: (id: string, status: QueueStatus) => void
  onDelete: (id: string) => void
}

/** One queued job as a plain-text line for pasting into the Muse. */
function formatForClaude(item: QueueItem): string {
  const extras = [item.location, item.pay].filter(Boolean)
  const suffix = extras.length > 0 ? ` (${extras.join(' · ')})` : ''
  return `${item.company} — ${item.role} — ${item.jobUrl}${suffix}`
}

export function QueueSection({
  items,
  loading,
  error,
  onAdd,
  onStatusChange,
  onDelete,
}: QueueSectionProps) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (copyTimer.current) clearTimeout(copyTimer.current)
    }
  }, [])

  // Oldest first, so Muse works through them in the order they were added.
  const queuedItems = items
    .filter((item) => item.status === 'Queued')
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))

  const handleCopy = async () => {
    const text = queuedItems.map(formatForClaude).join('\n')
    try {
      await navigator.clipboard.writeText(text)
      setCopyState('copied')
    } catch {
      setCopyState('failed')
    }
    if (copyTimer.current) clearTimeout(copyTimer.current)
    copyTimer.current = setTimeout(() => setCopyState('idle'), 2500)
  }

  return (
    <section aria-label="To Apply Queue" className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-zinc-900">
            To Apply Queue
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-zinc-500">
            Found a job you want? Add it below, then click{' '}
            <strong className="font-medium text-zinc-700">Copy queue for Muse</strong>{' '}
            and paste the list into your Muse. Muse applies to each
            queued job in the daily run — then mark it Applied here so you can
            see at a glance what's done.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleCopy()}
          disabled={queuedItems.length === 0}
          className="shrink-0 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {copyState === 'copied'
            ? 'Copied!'
            : `Copy queue for Muse${queuedItems.length > 0 ? ` (${queuedItems.length})` : ''}`}
        </button>
      </div>

      {copyState === 'failed' ? (
        <p className="text-sm text-rose-600" role="alert">
          Copying didn't work in this browser — your queued jobs are:{' '}
          {queuedItems.map(formatForClaude).join('  ·  ')}
        </p>
      ) : null}

      {error ? (
        <p
          className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      <AddQueueItemForm onAdd={onAdd} />

      {loading ? (
        <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-10 text-center text-sm text-zinc-500">
          Loading your queue…
        </div>
      ) : (
        <QueueList items={items} onStatusChange={onStatusChange} onDelete={onDelete} />
      )}

      <p className="text-xs text-zinc-400">
        {items.length} {items.length === 1 ? 'job' : 'jobs'} in your queue.{' '}
        {queuedItems.length} still waiting to be applied to.
      </p>
    </section>
  )
}
