export interface InventoryItem {
  id: string
  name: string
  sku: string
  category: string
  quantity: number
  minStock: number
  price: number
  location: string
  createdAt: string
  updatedAt: string
}

export interface StockHistoryEntry {
  id: string
  itemId: string
  itemName: string
  type: 'add' | 'remove' | 'adjust'
  quantityChange: number
  previousQuantity: number
  newQuantity: number
  note: string
  createdAt: string
}
