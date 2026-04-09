import { createFileRoute } from '@tanstack/react-router'
import { getStore } from '@netlify/blobs'
import type { InventoryItem } from '../../../lib/types'

export const Route = createFileRoute('/api/items/$id')({
  server: {
    handlers: {
      PUT: async ({ request, params }) => {
        try {
          const { id } = params
          const store = getStore({ name: 'inventory', consistency: 'strong' })
          const existing = await store.get(`item:${id}`, { type: 'json' }) as InventoryItem | null
          if (!existing) {
            return Response.json({ error: 'Item not found' }, { status: 404 })
          }
          const body = await request.json() as Partial<InventoryItem>
          const updated: InventoryItem = {
            ...existing,
            name: String(body.name ?? existing.name).trim(),
            sku: String(body.sku ?? existing.sku).trim(),
            category: String(body.category ?? existing.category).trim(),
            quantity: body.quantity !== undefined ? Number(body.quantity) : existing.quantity,
            minStock: body.minStock !== undefined ? Number(body.minStock) : existing.minStock,
            price: body.price !== undefined ? Number(body.price) : existing.price,
            location: String(body.location ?? existing.location).trim(),
            updatedAt: new Date().toISOString(),
          }
          await store.setJSON(`item:${id}`, updated)
          return Response.json(updated)
        } catch (err) {
          console.error('PUT /api/items/:id error:', err)
          return Response.json({ error: 'Failed to update item' }, { status: 500 })
        }
      },

      DELETE: async ({ params }) => {
        try {
          const { id } = params
          const store = getStore({ name: 'inventory', consistency: 'strong' })
          await store.delete(`item:${id}`)
          return new Response(null, { status: 204 })
        } catch (err) {
          console.error('DELETE /api/items/:id error:', err)
          return Response.json({ error: 'Failed to delete item' }, { status: 500 })
        }
      },
    },
  },
})
