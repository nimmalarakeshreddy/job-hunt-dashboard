import { useState } from 'react'
import type { Application } from '../types'

interface AddApplicationFormProps {
  onAdd: (app: Application) => void
}

const inputClass =
  'w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none'

export function AddApplicationForm({ onAdd }: AddApplicationFormProps) {
  const [company, setCompany] = useState('')
  const [role, setRole] = useState('')
  const [location, setLocation] = useState('')
  const [pay, setPay] = useState('')
  const [dateApplied, setDateApplied] = useState(
    () => new Date().toISOString().slice(0, 10),
  )
  const [jobId, setJobId] = useState('')
  const [link, setLink] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!company.trim() || !role.trim()) {
      setError('Company and role are required.')
      return
    }
    const id = `${jobId.trim() || 'manual'}-${Date.now()}`
    onAdd({
      id,
      company: company.trim(),
      role: role.trim(),
      location: location.trim() || '—',
      pay: pay.trim() || '—',
      dateApplied,
      status: 'Applied',
      jobId: jobId.trim() || '—',
      link: link.trim() || '#',
    })
    setCompany('')
    setRole('')
    setLocation('')
    setPay('')
    setJobId('')
    setLink('')
    setError('')
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm"
    >
      <h2 className="text-base font-semibold text-zinc-900">Add an application</h2>
      <p className="mt-0.5 text-sm text-zinc-500">
        New entries are saved in your browser (localStorage) alongside the
        seeded applications.
      </p>
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
        <label className="block text-sm font-medium text-zinc-700">
          Date applied
          <input
            type="date"
            className={`${inputClass} mt-1`}
            value={dateApplied}
            onChange={(e) => setDateApplied(e.target.value)}
          />
        </label>
        <label className="block text-sm font-medium text-zinc-700">
          Job ID
          <input
            className={`${inputClass} mt-1`}
            value={jobId}
            onChange={(e) => setJobId(e.target.value)}
            placeholder="J57209"
          />
        </label>
        <label className="block text-sm font-medium text-zinc-700 sm:col-span-2 lg:col-span-3">
          Job link
          <input
            type="url"
            className={`${inputClass} mt-1`}
            value={link}
            onChange={(e) => setLink(e.target.value)}
            placeholder="https://example.com/jobs/123"
          />
        </label>
      </div>
      {error ? <p className="mt-3 text-sm text-rose-600">{error}</p> : null}
      <button
        type="submit"
        className="mt-4 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700"
      >
        Add application
      </button>
    </form>
  )
}
