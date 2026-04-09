import { createFileRoute } from '@tanstack/react-router'
import { getStore } from '@netlify/blobs'
import type { StockHistoryEntry } from '../../lib/types'

export const Route = createFileRoute('/api/history')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const store = getStore({ name: 'inventory', consistency: 'strong' })
          const url = new URL(request.url)
          const limitParam = url.searchParams.get('limit')
          const limit = limitParam ? parseInt(limitParam) : 100
          const { blobs } = await store.list({ prefix: 'history:' })
          const entries: StockHistoryEntry[] = []
          for (const blob of blobs) {
            const entry = await store.get(blob.key, { type: 'json' }) as StockHistoryEntry | null
            if (entry) entries.push(entry)
          }
          entries.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
          return Response.json(entries.slice(0, limit))
        } catch (err) {
          console.error('GET /api/history error:', err)
          return Response.json({ error: 'Failed to fetch history' }, { status: 500 })
        }
      },

      POST: async ({ request }) => {
        try {
          const body = await request.json() as Partial<StockHistoryEntry>
          const store = getStore({ name: 'inventory', consistency: 'strong' })
          const id = crypto.randomUUID()
          const entry: StockHistoryEntry = {
            id,
            itemId: String(body.itemId ?? ''),
            itemName: String(body.itemName ?? ''),
            type: (body.type as StockHistoryEntry['type']) ?? 'adjust',
            quantityChange: Number(body.quantityChange ?? 0),
            previousQuantity: Number(body.previousQuantity ?? 0),
            newQuantity: Number(body.newQuantity ?? 0),
            note: String(body.note ?? '').trim(),
            createdAt: new Date().toISOString(),
          }
          await store.setJSON(`history:${id}`, entry)
          return Response.json(entry, { status: 201 })
        } catch (err) {
          console.error('POST /api/history error:', err)
          return Response.json({ error: 'Failed to create history entry' }, { status: 500 })
        }
      },
    },
  },
})
