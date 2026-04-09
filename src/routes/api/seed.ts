import { createFileRoute } from '@tanstack/react-router'
import { getStore } from '@netlify/blobs'
import type { InventoryItem, StockHistoryEntry } from '../../lib/types'

const seedItems: Omit<InventoryItem, 'id' | 'createdAt' | 'updatedAt'>[] = [
  { name: 'Wireless Keyboard', sku: 'ELEC-001', category: 'Electronics', quantity: 45, minStock: 10, price: 79.99, location: 'Shelf A1' },
  { name: 'USB-C Hub', sku: 'ELEC-002', category: 'Electronics', quantity: 8, minStock: 15, price: 49.99, location: 'Shelf A2' },
  { name: 'Monitor Stand', sku: 'ELEC-003', category: 'Electronics', quantity: 22, minStock: 5, price: 39.99, location: 'Shelf A3' },
  { name: 'Ergonomic Mouse', sku: 'ELEC-004', category: 'Electronics', quantity: 3, minStock: 10, price: 59.99, location: 'Shelf A4' },
  { name: 'Laptop Backpack', sku: 'ACCS-001', category: 'Accessories', quantity: 60, minStock: 20, price: 89.99, location: 'Shelf B1' },
  { name: 'Cable Organizer', sku: 'ACCS-002', category: 'Accessories', quantity: 120, minStock: 30, price: 14.99, location: 'Shelf B2' },
  { name: 'Screen Cleaner Kit', sku: 'ACCS-003', category: 'Accessories', quantity: 4, minStock: 15, price: 9.99, location: 'Shelf B3' },
  { name: 'Office Chair', sku: 'FURN-001', category: 'Furniture', quantity: 12, minStock: 3, price: 349.99, location: 'Warehouse C1' },
  { name: 'Standing Desk', sku: 'FURN-002', category: 'Furniture', quantity: 6, minStock: 2, price: 499.99, location: 'Warehouse C2' },
  { name: 'Whiteboard', sku: 'FURN-003', category: 'Furniture', quantity: 9, minStock: 2, price: 129.99, location: 'Warehouse C3' },
  { name: 'Sticky Notes Pack', sku: 'SUPP-001', category: 'Office Supplies', quantity: 200, minStock: 50, price: 5.99, location: 'Shelf D1' },
  { name: 'Ballpoint Pens Box', sku: 'SUPP-002', category: 'Office Supplies', quantity: 2, minStock: 10, price: 12.99, location: 'Shelf D2' },
  { name: 'A4 Paper Ream', sku: 'SUPP-003', category: 'Office Supplies', quantity: 35, minStock: 20, price: 8.99, location: 'Shelf D3' },
  { name: 'Printer Ink Cartridge', sku: 'SUPP-004', category: 'Office Supplies', quantity: 18, minStock: 10, price: 29.99, location: 'Shelf D4' },
]

export const Route = createFileRoute('/api/seed')({
  server: {
    handlers: {
      POST: async () => {
        try {
          const store = getStore({ name: 'inventory', consistency: 'strong' })
          const { blobs: existing } = await store.list({ prefix: 'item:' })
          if (existing.length > 0) {
            return Response.json({ message: 'Already seeded', count: existing.length })
          }

          const now = new Date()
          const items: InventoryItem[] = []

          for (const seed of seedItems) {
            const id = crypto.randomUUID()
            const item: InventoryItem = {
              id,
              ...seed,
              createdAt: now.toISOString(),
              updatedAt: now.toISOString(),
            }
            await store.setJSON(`item:${id}`, item)
            items.push(item)
          }

          // Seed some history entries
          const historyEntries = [
            { itemIndex: 0, type: 'add' as const, change: 20, note: 'Initial stock received' },
            { itemIndex: 1, type: 'remove' as const, change: -5, note: 'Issued to IT department' },
            { itemIndex: 4, type: 'add' as const, change: 30, note: 'Restocked from supplier' },
            { itemIndex: 7, type: 'remove' as const, change: -2, note: 'Sold to customer' },
            { itemIndex: 11, type: 'add' as const, change: 10, note: 'Emergency restock' },
            { itemIndex: 2, type: 'adjust' as const, change: -3, note: 'Damaged units written off' },
          ]

          for (let i = 0; i < historyEntries.length; i++) {
            const h = historyEntries[i]
            const item = items[h.itemIndex]
            const entryDate = new Date(now.getTime() - (historyEntries.length - i) * 86400000 * 2)
            const entry: StockHistoryEntry = {
              id: crypto.randomUUID(),
              itemId: item.id,
              itemName: item.name,
              type: h.type,
              quantityChange: h.change,
              previousQuantity: item.quantity - h.change,
              newQuantity: item.quantity,
              note: h.note,
              createdAt: entryDate.toISOString(),
            }
            await store.setJSON(`history:${entry.id}`, entry)
          }

          return Response.json({ message: 'Seeded successfully', count: items.length })
        } catch (err) {
          console.error('POST /api/seed error:', err)
          return Response.json({ error: 'Failed to seed data' }, { status: 500 })
        }
      },
    },
  },
})
