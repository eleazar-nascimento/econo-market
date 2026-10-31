import { Platform } from 'react-native';
import { Database } from '@nozbe/watermelondb';
import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite';
import LokiJSAdapter from '@nozbe/watermelondb/adapters/lokijs';

import { schema } from './schema';
import Product from './models/Product';
import ShoppingList from './models/ShoppingList';
import ShoppingItem from './models/ShoppingItem';
import Purchase from './models/Purchase';
import PurchaseItem from './models/PurchaseItem';

const adapter = Platform.select<any>({
  web: new LokiJSAdapter({
    schema,
    useWebWorker: false,
    useIncrementalIndexedDB: true,
  }),
  default: new SQLiteAdapter({
    schema,
    jsi: Platform.OS === 'ios',
    onSetUpError: (error) => {
      console.error('Erro ao inicializar WatermelonDB SQLite:', error);
    },
  }),
});

export const database = new Database({
  adapter: adapter as any,
  modelClasses: [
    Product,
    ShoppingList,
    ShoppingItem,
    Purchase,
    PurchaseItem,
  ],
});

export const productsCollection = database.get<Product>('products');
export const shoppingListsCollection = database.get<ShoppingList>('shopping_lists');
export const shoppingItemsCollection = database.get<ShoppingItem>('shopping_items');
export const purchasesCollection = database.get<Purchase>('purchases');
export const purchaseItemsCollection = database.get<PurchaseItem>('purchase_items');

