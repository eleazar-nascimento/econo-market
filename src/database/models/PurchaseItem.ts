import { Model } from '@nozbe/watermelondb';
import { field, relation, date, readonly } from '@nozbe/watermelondb/decorators';
import Purchase from './Purchase';
import Product from './Product';

export default class PurchaseItem extends Model {
  static table = 'purchase_items';

  static associations = {
    purchases: { type: 'belongs_to' as const, key: 'purchase_id' },
    products: { type: 'belongs_to' as const, key: 'product_id' },
  };

  @field('purchase_id') purchaseId!: string;
  @field('product_id') productId?: string;
  @field('product_name') productName!: string;
  @field('quantity') quantity!: number;
  @field('unit') unit!: string;
  @field('unit_price') unitPrice!: number;
  @field('total_price') totalPrice!: number;
  @field('price_change_percent') priceChangePercent?: number;

  @relation('purchases', 'purchase_id') purchase!: any;
  @relation('products', 'product_id') product!: any;

  @readonly @date('created_at') createdAt!: Date;
  @readonly @date('updated_at') updatedAt!: Date;
}

