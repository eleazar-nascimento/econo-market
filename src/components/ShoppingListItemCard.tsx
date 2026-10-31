import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Check, Trash2 } from 'lucide-react-native';
import { PriceBadge } from './PriceBadge';
import { formatCurrencyBRL } from '../services/pricingService';
import { triggerSelectionHaptic } from '../utils/haptics';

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

  const handleToggle = () => {
    triggerSelectionHaptic();
    onToggleCheck(item.id);
  };

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={() => onPress?.(item.id)}
      className={`flex-row items-center justify-between p-3.5 mb-2.5 rounded-2xl border transition-all ${
        item.isChecked
          ? 'bg-slate-50 border-slate-200 opacity-60'
          : 'bg-white border-slate-200 shadow-sm'
      }`}
    >
      <View className="flex-row items-center flex-1 mr-3">
        {/* Checkbox Ergonômico de 44px para o polegar */}
        <TouchableOpacity
          activeOpacity={0.6}
          onPress={handleToggle}
          className={`w-7 h-7 rounded-xl items-center justify-center mr-3 border ${
            item.isChecked
              ? 'bg-brand-600 border-brand-600'
              : 'bg-slate-100 border-slate-300'
          }`}
        >
          {item.isChecked && <Check size={16} color="#FFFFFF" strokeWidth={3} />}
        </TouchableOpacity>

        {/* Detalhes do Produto */}
        <View className="flex-1">
          <View className="flex-row items-center flex-wrap mb-1">
            <Text
              numberOfLines={1}
              className={`text-body font-bold mr-2 ${
                item.isChecked
                  ? 'text-slate-400 line-through'
                  : 'text-slate-900'
              }`}
            >
              {item.name}
            </Text>
            <PriceBadge currentPrice={item.price} previousPrice={item.previousPrice} />
          </View>

          <View className="flex-row items-center">
            <Text className="text-slate-500 text-caption font-medium">
              {item.quantity} {item.unit} × {formatCurrencyBRL(item.price)}
            </Text>
            {item.previousPrice && (
              <Text className="text-slate-400 text-caption ml-2">
                (mês ant: {formatCurrencyBRL(item.previousPrice)})
              </Text>
            )}
          </View>
        </View>
      </View>

      {/* Preço e Exclusão */}
      <View className="items-end">
        <Text
          className={`text-headline font-bold ${
            item.isChecked ? 'text-slate-400' : 'text-slate-900'
          }`}
        >
          {formatCurrencyBRL(itemTotal)}
        </Text>

        {onDelete && (
          <TouchableOpacity
            onPress={() => onDelete(item.id)}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            className="mt-1"
          >
            <Trash2 size={15} color="#94A3B8" />
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );
}
