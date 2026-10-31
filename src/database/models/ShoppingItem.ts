import { Model } from '@nozbe/watermelondb';
import { field, relation, date, readonly } from '@nozbe/watermelondb/decorators';
import ShoppingList from './ShoppingList';
import Product from './Product';

export default class ShoppingItem extends Model {
  static table = 'shopping_items';

  static associations = {
    shopping_lists: { type: 'belongs_to' as const, key: 'list_id' },
    products: { type: 'belongs_to' as const, key: 'product_id' },
  };

  @field('list_id') listId!: string;
  @field('product_id') productId?: string;
  @field('name') name!: string;
  @field('target_quantity') targetQuantity!: number;
  @field('actual_quantity') actualQuantity!: number;
  @field('unit') unit!: string;
  @field('estimated_price') estimatedPrice!: number;
  @field('actual_price') actualPrice!: number;
  @field('is_checked') isChecked!: boolean;

  @relation('shopping_lists', 'list_id') list!: any;
  @relation('products', 'product_id') product!: any;

  @readonly @date('created_at') createdAt!: Date;
  @readonly @date('updated_at') updatedAt!: Date;
}

