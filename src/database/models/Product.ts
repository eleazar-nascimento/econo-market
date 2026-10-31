import { Model } from '@nozbe/watermelondb';
import { field, date, readonly } from '@nozbe/watermelondb/decorators';

export default class Product extends Model {
  static table = 'products';

  @field('name') name!: string;
  @field('barcode') barcode?: string;
  @field('category') category!: string;
  @field('unit') unit!: string;
  @field('last_price') lastPrice!: number;
  @field('previous_price') previousPrice?: number;
  @field('last_purchased_at') lastPurchasedAt?: string;

  @readonly @date('created_at') createdAt!: Date;
  @readonly @date('updated_at') updatedAt!: Date;
}

