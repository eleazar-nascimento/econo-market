import { Model } from '@nozbe/watermelondb';
import { field, children, date, readonly } from '@nozbe/watermelondb/decorators';
import PurchaseItem from './PurchaseItem';

export default class Purchase extends Model {
  static table = 'purchases';

  static associations = {
    purchase_items: { type: 'has_many' as const, foreignKey: 'purchase_id' },
  };

  @field('store_name') storeName!: string;
  @field('purchase_date') purchaseDate!: string; // 'YYYY-MM-DD'
  @field('total_amount') totalAmount!: number;
  @field('origin') origin!: 'manual' | 'qr_nfce' | 'ocr_photo';
  @field('nfe_access_key') nfeAccessKey?: string;

  @children('purchase_items') items!: any;

  @readonly @date('created_at') createdAt!: Date;
  @readonly @date('updated_at') updatedAt!: Date;
}

