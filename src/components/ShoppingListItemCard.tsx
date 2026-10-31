import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Check, Trash2 } from 'lucide-react-native';
import { PriceBadge } from './PriceBadge';
import { formatCurrencyBRL } from '../services/pricingService';

export interface ShoppingItemUI {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  price: number;
  previousPrice?: number;
  isChecked: boolean;
  category?: string;
}

interface ShoppingListItemCardProps {
  item: ShoppingItemUI;
  onToggleCheck: (id: string) => void;
  onDelete?: (id: string) => void;
  onPress?: (id: string) => void;
}

export function ShoppingListItemCard({
  item,
  onToggleCheck,
  onDelete,
  onPress,
}: ShoppingListItemCardProps) {
  const itemTotal = item.quantity * item.price;

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={() => onPress?.(item.id)}
      className={`flex-row items-center justify-between p-3.5 mb-2.5 rounded-xl border transition-all ${
        item.isChecked
          ? 'bg-grayscale-800/80 border-grayscale-700 opacity-60'
          : 'bg-grayscale-700 border-grayscale-600'
      }`}
    >
      <View className="flex-row items-center flex-1 mr-3">
        {/* Checkbox com alvo de toque grande (44px) */}
        <TouchableOpacity
          activeOpacity={0.6}
          onPress={() => onToggleCheck(item.id)}
          className={`w-7 h-7 rounded-lg items-center justify-center mr-3 border ${
            item.isChecked
              ? 'bg-primary border-primary'
              : 'bg-grayscale-800 border-grayscale-500'
          }`}
        >
          {item.isChecked && <Check size={16} color="#080A0F" strokeWidth={3} />}
        </TouchableOpacity>

        {/* Detalhes do Produto */}
        <View className="flex-1">
          <View className="flex-row items-center flex-wrap mb-1">
            <Text
              numberOfLines={1}
              className={`text-body font-semibold mr-2 ${
                item.isChecked
                  ? 'text-grayscale-400 line-through'
                  : 'text-grayscale-100'
              }`}
            >
              {item.name}
            </Text>
            <PriceBadge currentPrice={item.price} previousPrice={item.previousPrice} />
          </View>

          <View className="flex-row items-center">
            <Text className="text-grayscale-400 text-caption font-medium">
              {item.quantity} {item.unit} × {formatCurrencyBRL(item.price)}
            </Text>
            {item.previousPrice && (
              <Text className="text-grayscale-500 text-caption ml-2">
                (Antigo: {formatCurrencyBRL(item.previousPrice)})
              </Text>
            )}
          </View>
        </View>
      </View>

      {/* Preço Total do Item e Ação */}
      <View className="items-end">
        <Text
          className={`text-headline font-bold ${
            item.isChecked ? 'text-grayscale-400' : 'text-grayscale-100'
          }`}
        >
          {formatCurrencyBRL(itemTotal)}
        </Text>

        {onDelete && (
          <TouchableOpacity
            onPress={() => onDelete(item.id)}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            className="mt-1"
          >
            <Trash2 size={15} color="#64748B" />
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );
}

