import { useState } from 'react'
import type { QueueItem } from '../types'

interface AddQueueItemFormProps {
  onAdd: (item: QueueItem) => void
}

const inputClass =
  'w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none'

export function AddQueueItemForm({ onAdd }: AddQueueItemFormProps) {
  const [jobUrl, setJobUrl] = useState('')
  const [company, setCompany] = useState('')
  const [role, setRole] = useState('')
  const [location, setLocation] = useState('')
  const [pay, setPay] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const url = jobUrl.trim()
    if (!url.toLowerCase().startsWith('http')) {
      setError('Paste the full job link — it must start with http:// or https://.')
      return
    }
    if (!company.trim() || !role.trim()) {
      setError('Company and role are required.')
      return
    }
    onAdd({
      id: `queue-${Date.now()}`,
      company: company.trim(),
      role: role.trim(),
      jobUrl: url,
      ...(location.trim() ? { location: location.trim() } : {}),
      ...(pay.trim() ? { pay: pay.trim() } : {}),
      ...(notes.trim() ? { notes: notes.trim() } : {}),
      status: 'Queued',
      createdAt: new Date().toISOString(),
    })
    setJobUrl('')
    setCompany('')
    setRole('')
    setLocation('')
    setPay('')
    setNotes('')
    setError('')
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm"
    >
      <h3 className="text-base font-semibold text-zinc-900">Add a job to the queue</h3>
      <p className="mt-0.5 text-sm text-zinc-500">
        Paste the posting link and the basics — Muse needs the link, company
        and role to apply for you.
      </p>
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="block text-sm font-medium text-zinc-700 sm:col-span-2 lg:col-span-2">
          Job link *
          <input
            type="url"
            className={`${inputClass} mt-1`}
            value={jobUrl}
            onChange={(e) => setJobUrl(e.target.value)}
            placeholder="https://example.com/jobs/123"
          />
        </label>
        <label className="block text-sm font-medium text-zinc-700">
          Company *
          <input
            className={`${inputClass} mt-1`}
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="Acme Corp"
          />
        </label>
        <label className="block text-sm font-medium text-zinc-700">
          Role *
          <input
            className={`${inputClass} mt-1`}
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder="Frontend Engineer"
          />
        </label>
        <label className="block text-sm font-medium text-zinc-700">
          Location
          <input
            className={`${inputClass} mt-1`}
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Austin, TX (Remote)"
          />
        </label>
        <label className="block text-sm font-medium text-zinc-700">
          Pay
          <input
            className={`${inputClass} mt-1`}
            value={pay}
            onChange={(e) => setPay(e.target.value)}
            placeholder="$80/hr"
          />
        </label>
        <label className="block text-sm font-medium text-zinc-700 sm:col-span-2 lg:col-span-3">
          Notes
          <input
            className={`${inputClass} mt-1`}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Anything Muse should know about this one (optional)"
          />
        </label>
      </div>
      {error ? <p className="mt-3 text-sm text-rose-600">{error}</p> : null}
      <button
        type="submit"
        className="mt-4 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700"
      >
        Add to queue
      </button>
    </form>
  )
}
