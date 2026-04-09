import { createFileRoute } from '@tanstack/react-router'
import { getStore } from '@netlify/blobs'
import type { InventoryItem } from '../../lib/types'

export const Route = createFileRoute('/api/items')({
  server: {
    handlers: {
      GET: async () => {
        try {
          const store = getStore({ name: 'inventory', consistency: 'strong' })
          const { blobs } = await store.list({ prefix: 'item:' })
          const items: InventoryItem[] = []
          for (const blob of blobs) {
            const item = await store.get(blob.key, { type: 'json' }) as InventoryItem | null
            if (item) items.push(item)
          }
          items.sort((a, b) => a.name.localeCompare(b.name))
          return Response.json(items)
        } catch (err) {
          console.error('GET /api/items error:', err)
          return Response.json({ error: 'Failed to fetch items' }, { status: 500 })
        }
      },

      POST: async ({ request }) => {
        try {
          const body = await request.json() as Partial<InventoryItem>
          const store = getStore({ name: 'inventory', consistency: 'strong' })
          const id = crypto.randomUUID()
          const now = new Date().toISOString()
          const item: InventoryItem = {
            id,
            name: String(body.name ?? '').trim(),
            sku: String(body.sku ?? '').trim(),
            category: String(body.category ?? '').trim(),
            quantity: Number(body.quantity ?? 0),
            minStock: Number(body.minStock ?? 0),
            price: Number(body.price ?? 0),
            location: String(body.location ?? '').trim(),
            createdAt: now,
            updatedAt: now,
          }
          if (!item.name || !item.sku) {
            return Response.json({ error: 'Name and SKU are required' }, { status: 400 })
          }
          await store.setJSON(`item:${id}`, item)
          return Response.json(item, { status: 201 })
        } catch (err) {
          console.error('POST /api/items error:', err)
          return Response.json({ error: 'Failed to create item' }, { status: 500 })
        }
      },
    },
  },
})
