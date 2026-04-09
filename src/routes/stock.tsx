import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { Search, ArrowUp, ArrowDown, SlidersHorizontal } from 'lucide-react'
import type { InventoryItem } from '../lib/types'

export const Route = createFileRoute('/stock')({
  component: StockPage,
})

type AdjustType = 'add' | 'remove' | 'adjust'

function StockPage() {
  const [items, setItems] = useState<InventoryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null)
  const [adjustType, setAdjustType] = useState<AdjustType>('add')
  const [adjustQty, setAdjustQty] = useState(1)
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [successId, setSuccessId] = useState<string | null>(null)

  async function loadItems() {
    const res = await fetch('/api/items')
    if (res.ok) setItems(await res.json())
    setLoading(false)
  }

  useEffect(() => {
    loadItems()
  }, [])

  const filtered = items.filter(
    (item) =>
      !search ||
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.sku.toLowerCase().includes(search.toLowerCase()),
  )

  async function handleAdjust() {
    if (!selectedItem) return
    setSaving(true)

    const previous = selectedItem.quantity
    let newQty: number
    if (adjustType === 'add') newQty = previous + adjustQty
    else if (adjustType === 'remove') newQty = Math.max(0, previous - adjustQty)
    else newQty = adjustQty

    const change = newQty - previous

    // Update item quantity
    const itemRes = await fetch(`/api/items/${selectedItem.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quantity: newQty }),
    })

    if (itemRes.ok) {
      const updated: InventoryItem = await itemRes.json()

      // Record history
      await fetch('/api/history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemId: selectedItem.id,
          itemName: selectedItem.name,
          type: adjustType,
          quantityChange: change,
          previousQuantity: previous,
          newQuantity: newQty,
          note,
        }),
      })

      setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)))
      setSuccessId(selectedItem.id)
      setSelectedItem(updated)
      setAdjustQty(1)
      setNote('')
      setTimeout(() => setSuccessId(null), 2000)
    }
    setSaving(false)
  }

  const newPreviewQty = selectedItem
    ? adjustType === 'add'
      ? selectedItem.quantity + adjustQty
      : adjustType === 'remove'
        ? Math.max(0, selectedItem.quantity - adjustQty)
        : adjustQty
    : 0

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Stock Management</h1>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Item list */}
        <div className="lg:col-span-3">
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="p-4 border-b border-gray-100">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search items..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {loading ? (
              <div className="text-center py-16 text-gray-400 text-sm">Loading...</div>
            ) : (
              <div className="divide-y divide-gray-100 max-h-[60vh] overflow-y-auto">
                {filtered.map((item) => {
                  const isLow = item.quantity <= item.minStock
                  const isSelected = selectedItem?.id === item.id
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setSelectedItem(item)
                        setAdjustQty(1)
                        setNote('')
                        setAdjustType('add')
                      }}
                      className={`w-full flex items-center justify-between px-4 py-3 text-left hover:bg-gray-50 transition-colors ${isSelected ? 'bg-blue-50 border-l-2 border-blue-600' : ''}`}
                    >
                      <div>
                        <p className="text-sm font-medium text-gray-900">{item.name}</p>
                        <p className="text-xs text-gray-500">{item.sku} · {item.category}</p>
                      </div>
                      <div className="text-right">
                        <p className={`text-sm font-bold ${isLow ? 'text-red-600' : 'text-gray-900'}`}>
                          {item.quantity} units
                          {successId === item.id && <span className="ml-1 text-green-600">✓</span>}
                        </p>
                        <p className="text-xs text-gray-400">{item.location || '—'}</p>
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* Adjustment panel */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl shadow-sm p-5 sticky top-6">
            {!selectedItem ? (
              <div className="text-center py-12 text-gray-400">
                <SlidersHorizontal className="w-10 h-10 mx-auto mb-3 opacity-40" />
                <p className="text-sm">Select an item to adjust its stock level</p>
              </div>
            ) : (
              <>
                <div className="mb-5">
                  <h2 className="text-base font-semibold text-gray-900">{selectedItem.name}</h2>
                  <p className="text-xs text-gray-500 mt-0.5">{selectedItem.sku} · {selectedItem.category}</p>
                  <div className="mt-3 flex items-center gap-3">
                    <div className="flex-1 bg-gray-50 rounded-lg p-3 text-center">
                      <p className="text-xs text-gray-500">Current</p>
                      <p className="text-2xl font-bold text-gray-900">{selectedItem.quantity}</p>
                    </div>
                    <div className="text-gray-300 text-xl">→</div>
                    <div className="flex-1 bg-blue-50 rounded-lg p-3 text-center">
                      <p className="text-xs text-blue-500">New</p>
                      <p className="text-2xl font-bold text-blue-700">{newPreviewQty}</p>
                    </div>
                  </div>
                </div>

                {/* Type selector */}
                <div className="grid grid-cols-3 gap-1 mb-4 bg-gray-100 p-1 rounded-lg">
                  {([['add', 'Add', ArrowUp], ['remove', 'Remove', ArrowDown], ['adjust', 'Set', SlidersHorizontal]] as const).map(([type, label, Icon]) => (
                    <button
                      key={type}
                      onClick={() => setAdjustType(type)}
                      className={`flex items-center justify-center gap-1 py-1.5 text-xs font-medium rounded-md transition-colors ${adjustType === type ? 'bg-white text-blue-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {label}
                    </button>
                  ))}
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      {adjustType === 'adjust' ? 'New Quantity' : 'Quantity'}
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={adjustQty}
                      onChange={(e) => setAdjustQty(Math.max(0, Number(e.target.value)))}
                      className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Note (optional)</label>
                    <textarea
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      rows={2}
                      placeholder="Reason for stock change..."
                      className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                    />
                  </div>
                  <button
                    onClick={handleAdjust}
                    disabled={saving || adjustQty === 0}
                    className="w-full py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
                  >
                    {saving ? 'Updating...' : 'Apply Adjustment'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
