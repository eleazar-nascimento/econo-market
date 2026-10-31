import { Model } from '@nozbe/watermelondb';
import { field, children, date, readonly } from '@nozbe/watermelondb/decorators';
import ShoppingItem from './ShoppingItem';

export default class ShoppingList extends Model {
  static table = 'shopping_lists';

  static associations = {
    shopping_items: { type: 'has_many' as const, foreignKey: 'list_id' },
  };

  @field('title') title!: string;
  @field('month_reference') monthReference!: string; // '2026-10'
  @field('status') status!: 'draft' | 'shopping' | 'completed';
  @field('estimated_total') estimatedTotal!: number;
  @field('actual_total') actualTotal!: number;

  @children('shopping_items') items!: any;

  @readonly @date('created_at') createdAt!: Date;
  @readonly @date('updated_at') updatedAt!: Date;
}

