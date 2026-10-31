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
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 14,
        marginBottom: 10,
        borderRadius: 16,
        borderWidth: 1,
        backgroundColor: item.isChecked ? '#F8FAFC' : '#FFFFFF',
        borderColor: '#E2E8F0',
        opacity: item.isChecked ? 0.65 : 1,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          flex: 1,
          marginRight: 12,
        }}
      >
        {/* Checkbox Ergonômico */}
        <TouchableOpacity
          activeOpacity={0.6}
          onPress={handleToggle}
          style={{
            width: 28,
            height: 28,
            borderRadius: 10,
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 12,
            borderWidth: 1,
            backgroundColor: item.isChecked ? '#059669' : '#F1F5F9',
            borderColor: item.isChecked ? '#059669' : '#CBD5E1',
          }}
        >
          {item.isChecked && <Check size={16} color="#FFFFFF" strokeWidth={3} />}
        </TouchableOpacity>

        {/* Detalhes do Produto */}
        <View style={{ flex: 1 }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              flexWrap: 'wrap',
              marginBottom: 4,
              gap: 6,
            }}
          >
            <Text
              numberOfLines={1}
              style={{
                fontSize: 15,
                fontFamily: 'SpaceGrotesk_700Bold',
                color: item.isChecked ? '#94A3B8' : '#0F172A',
                textDecorationLine: item.isChecked ? 'line-through' : 'none',
              }}
            >
              {item.name}
            </Text>
            <PriceBadge currentPrice={item.price} previousPrice={item.previousPrice} />
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text
              style={{
                color: '#64748B',
                fontSize: 12,
                fontFamily: 'SpaceGrotesk_500Medium',
              }}
            >
              {item.quantity} {item.unit} × {formatCurrencyBRL(item.price)}
            </Text>
            {item.previousPrice && (
              <Text
                style={{
                  color: '#94A3B8',
                  fontSize: 12,
                  fontFamily: 'SpaceGrotesk_400Regular',
                  marginLeft: 6,
                }}
              >
                (mês ant: {formatCurrencyBRL(item.previousPrice)})
              </Text>
            )}
          </View>
        </View>
      </View>

      {/* Preço e Exclusão */}
      <View style={{ alignItems: 'flex-end' }}>
        <Text
          style={{
            fontSize: 17,
            fontFamily: 'SpaceGrotesk_700Bold',
            color: item.isChecked ? '#94A3B8' : '#0F172A',
          }}
        >
          {formatCurrencyBRL(itemTotal)}
        </Text>

        {onDelete && (
          <TouchableOpacity
            onPress={() => onDelete(item.id)}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            style={{ marginTop: 4 }}
          >
            <Trash2 size={15} color="#94A3B8" />
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );
}
