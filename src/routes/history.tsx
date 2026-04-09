import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { ArrowUp, ArrowDown, SlidersHorizontal, Search } from 'lucide-react'
import type { StockHistoryEntry } from '../lib/types'

export const Route = createFileRoute('/history')({
  component: HistoryPage,
})

const typeConfig = {
  add: { label: 'Added', icon: ArrowUp, color: 'text-green-600 bg-green-50' },
  remove: { label: 'Removed', icon: ArrowDown, color: 'text-red-600 bg-red-50' },
  adjust: { label: 'Adjusted', icon: SlidersHorizontal, color: 'text-blue-600 bg-blue-50' },
}

function HistoryPage() {
  const [entries, setEntries] = useState<StockHistoryEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<'all' | 'add' | 'remove' | 'adjust'>('all')

  useEffect(() => {
    async function load() {
      const res = await fetch('/api/history?limit=200')
      if (res.ok) setEntries(await res.json())
      setLoading(false)
    }
    load()
  }, [])

  const filtered = entries.filter((e) => {
    const matchSearch =
      !search || e.itemName.toLowerCase().includes(search.toLowerCase())
    const matchType = typeFilter === 'all' || e.type === typeFilter
    return matchSearch && matchType
  })

  function formatDate(iso: string) {
    return new Date(iso).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Stock History</h1>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by item name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex gap-1 bg-gray-100 p-1 rounded-lg">
          {(['all', 'add', 'remove', 'adjust'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors ${typeFilter === t ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
            >
              {t === 'all' ? 'All' : typeConfig[t].label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="text-center py-16 text-gray-400 text-sm">Loading history...</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-gray-400 text-sm">No history entries found</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {['Date', 'Item', 'Type', 'Change', 'Previous', 'New', 'Note'].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((entry) => {
                  const cfg = typeConfig[entry.type]
                  const Icon = cfg.icon
                  return (
                    <tr key={entry.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 text-gray-500 whitespace-nowrap text-xs">{formatDate(entry.createdAt)}</td>
                      <td className="px-4 py-3 font-medium text-gray-900">{entry.itemName}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${cfg.color}`}>
                          <Icon className="w-3 h-3" />
                          {cfg.label}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`font-semibold ${entry.quantityChange >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {entry.quantityChange >= 0 ? '+' : ''}{entry.quantityChange}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-500">{entry.previousQuantity}</td>
                      <td className="px-4 py-3 font-medium text-gray-900">{entry.newQuantity}</td>
                      <td className="px-4 py-3 text-gray-500 max-w-xs truncate">{entry.note || '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <p className="mt-2 text-xs text-gray-400">{filtered.length} entries</p>
    </div>
  )
}
