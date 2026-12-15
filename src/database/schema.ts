import { appSchema, tableSchema } from '@nozbe/watermelondb';

export const schema = appSchema({
  version: 2,
  tables: [
    tableSchema({
      name: 'products',
      columns: [
        { name: 'name', type: 'string' },
        { name: 'barcode', type: 'string', isOptional: true },
        { name: 'category', type: 'string' },
        { name: 'unit', type: 'string' },
        { name: 'last_price', type: 'number' },
        { name: 'previous_price', type: 'number', isOptional: true },
        { name: 'last_purchased_at', type: 'string', isOptional: true },
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ],
    }),
    tableSchema({
      name: 'shopping_lists',
      columns: [
        { name: 'title', type: 'string' },
        { name: 'month_reference', type: 'string' }, // Ex: '2026-10'
        { name: 'status', type: 'string' }, // 'draft' | 'shopping' | 'completed'
        { name: 'estimated_total', type: 'number' },
        { name: 'actual_total', type: 'number' },
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ],
    }),
    tableSchema({
      name: 'shopping_items',
      columns: [
        { name: 'list_id', type: 'string', isIndexed: true },
        { name: 'product_id', type: 'string', isOptional: true, isIndexed: true },
        { name: 'name', type: 'string' },
        { name: 'target_quantity', type: 'number' },
        { name: 'actual_quantity', type: 'number' },
        { name: 'unit', type: 'string' },
        { name: 'estimated_price', type: 'number' },
        { name: 'actual_price', type: 'number' },
        { name: 'is_checked', type: 'boolean' },
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ],
    }),
    tableSchema({
      name: 'purchases',
      columns: [
        { name: 'store_name', type: 'string' },
        { name: 'purchase_date', type: 'string' }, // 'YYYY-MM-DD'
        { name: 'total_amount', type: 'number' },
        { name: 'origin', type: 'string' }, // 'manual' | 'qr_nfce' | 'ocr_photo'
        { name: 'nfe_access_key', type: 'string', isOptional: true },
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ],
    }),
    tableSchema({
      name: 'purchase_items',
      columns: [
        { name: 'purchase_id', type: 'string', isIndexed: true },
        { name: 'product_id', type: 'string', isOptional: true, isIndexed: true },
        { name: 'product_name', type: 'string' },
        { name: 'quantity', type: 'number' },
        { name: 'unit', type: 'string' },
        { name: 'unit_price', type: 'number' },
        { name: 'total_price', type: 'number' },
        { name: 'price_change_percent', type: 'number', isOptional: true },
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ],
    }),
    tableSchema({
      name: 'product_aliases',
      columns: [
        { name: 'canonical_product_id', type: 'string', isIndexed: true },
        { name: 'raw_name', type: 'string' },
        { name: 'normalized_name', type: 'string', isIndexed: true },
        { name: 'store_cnpj', type: 'string', isOptional: true, isIndexed: true },
        { name: 'store_name', type: 'string', isOptional: true },
        { name: 'unit', type: 'string' },
        { name: 'confidence', type: 'number' },
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ],
    }),
  ],
});

