import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js'
import { Bar, Doughnut, Line } from 'react-chartjs-2'
import { Package, AlertTriangle, DollarSign, Tag } from 'lucide-react'
import type { InventoryItem, StockHistoryEntry } from '../lib/types'

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
)

export const Route = createFileRoute('/')({
  component: Dashboard,
})

const CATEGORY_COLORS = [
  'rgba(59, 130, 246, 0.8)',
  'rgba(16, 185, 129, 0.8)',
  'rgba(245, 158, 11, 0.8)',
  'rgba(139, 92, 246, 0.8)',
  'rgba(239, 68, 68, 0.8)',
  'rgba(236, 72, 153, 0.8)',
  'rgba(20, 184, 166, 0.8)',
]

function Dashboard() {
  const [items, setItems] = useState<InventoryItem[]>([])
  const [history, setHistory] = useState<StockHistoryEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    async function load() {
      await fetch('/api/seed', { method: 'POST' })
      const [itemsRes, historyRes] = await Promise.all([
        fetch('/api/items'),
        fetch('/api/history?limit=30'),
      ])
      if (itemsRes.ok) setItems(await itemsRes.json())
      if (historyRes.ok) setHistory(await historyRes.json())
      setLoading(false)
    }
    load()
  }, [])

  const totalItems = items.length
  const totalValue = items.reduce((sum, i) => sum + i.quantity * i.price, 0)
  const lowStockCount = items.filter((i) => i.quantity <= i.minStock).length
  const categories = [...new Set(items.map((i) => i.category))]

  const categoryTotals = categories.map((cat) =>
    items.filter((i) => i.category === cat).reduce((s, i) => s + i.quantity, 0),
  )

  const stockByCategoryData = {
    labels: categories,
    datasets: [
      {
        label: 'Units in Stock',
        data: categoryTotals,
        backgroundColor: categories.map((_, i) => CATEGORY_COLORS[i % CATEGORY_COLORS.length]),
        borderRadius: 6,
      },
    ],
  }

  const categoryValues = categories.map((cat) =>
    items.filter((i) => i.category === cat).reduce((s, i) => s + i.quantity * i.price, 0),
  )

  const valueByCategoryData = {
    labels: categories,
    datasets: [
      {
        data: categoryValues,
        backgroundColor: categories.map((_, i) => CATEGORY_COLORS[i % CATEGORY_COLORS.length]),
        borderWidth: 0,
      },
    ],
  }

  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (6 - i))
    return d
  })

  const dailyChanges = last7Days.map((day) => {
    const dayStr = day.toISOString().slice(0, 10)
    return history
      .filter((h) => h.createdAt.slice(0, 10) === dayStr)
      .reduce((sum, h) => sum + Math.abs(h.quantityChange), 0)
  })

  const stockChangesData = {
    labels: last7Days.map((d) =>
      d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
    ),
    datasets: [
      {
        label: 'Units Moved',
        data: dailyChanges,
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        fill: true,
        tension: 0.4,
        pointBackgroundColor: 'rgb(59, 130, 246)',
      },
    ],
  }

  const lowStockItems = items
    .filter((i) => i.quantity <= i.minStock)
    .sort((a, b) => a.quantity - b.quantity)
    .slice(0, 5)

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full min-h-64">
        <div className="text-gray-500 text-sm">Loading dashboard...</div>
      </div>
    )
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Dashboard</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard title="Total Items" value={totalItems.toLocaleString()} icon={Package} color="bg-blue-500" />
        <StatCard title="Low Stock Alerts" value={lowStockCount.toString()} icon={AlertTriangle} color="bg-red-500" highlight={lowStockCount > 0} />
        <StatCard
          title="Inventory Value"
          value={`$${totalValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          icon={DollarSign}
          color="bg-emerald-500"
        />
        <StatCard title="Categories" value={categories.length.toString()} icon={Tag} color="bg-violet-500" />
      </div>

      {mounted && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-base font-semibold text-gray-900 mb-4">Stock by Category</h2>
            <Bar
              data={stockByCategoryData}
              options={{ responsive: true, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }}
            />
          </div>
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-base font-semibold text-gray-900 mb-4">Inventory Value by Category</h2>
            <div className="max-w-xs mx-auto">
              <Doughnut
                data={valueByCategoryData}
                options={{ responsive: true, plugins: { legend: { position: 'bottom' } } }}
              />
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {mounted && (
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-base font-semibold text-gray-900 mb-4">Stock Activity (Last 7 Days)</h2>
            <Line
              data={stockChangesData}
              options={{ responsive: true, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }}
            />
          </div>
        )}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-base font-semibold text-gray-900 mb-4">Low Stock Alerts</h2>
          {lowStockItems.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-8">All items are well stocked</p>
          ) : (
            <div className="space-y-3">
              {lowStockItems.map((item) => (
                <div key={item.id} className="flex items-center justify-between p-3 bg-red-50 rounded-lg border border-red-100">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{item.name}</p>
                    <p className="text-xs text-gray-500">{item.sku} · {item.category}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-red-600">{item.quantity} left</p>
                    <p className="text-xs text-gray-500">min: {item.minStock}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function StatCard({
  title,
  value,
  icon: Icon,
  color,
  highlight = false,
}: {
  title: string
  value: string
  icon: React.ElementType
  color: string
  highlight?: boolean
}) {
  return (
    <div className={`bg-white rounded-xl shadow-sm p-5 flex items-center gap-4 ${highlight ? 'ring-2 ring-red-200' : ''}`}>
      <div className={`${color} p-3 rounded-lg shrink-0`}>
        <Icon className="w-5 h-5 text-white" />
      </div>
      <div>
        <p className="text-xs text-gray-500 uppercase tracking-wide">{title}</p>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
      </div>
    </div>
  )
}
