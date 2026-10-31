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
        paddingVertical: 12,
        paddingHorizontal: 12,
        marginBottom: 10,
        borderRadius: 16,
        borderWidth: 1,
        backgroundColor: item.isChecked ? '#F8FAFC' : '#FFFFFF',
        borderColor: '#E2E8F0',
        opacity: item.isChecked ? 0.68 : 1,
      }}
    >
      {/* Bloco Esquerdo: Checkbox + Nome e Metadados */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'flex-start',
          flex: 1,
          marginRight: 10,
        }}
      >
        {/* Checkbox Ergonômico */}
        <TouchableOpacity
          activeOpacity={0.6}
          onPress={handleToggle}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          style={{
            width: 26,
            height: 26,
            borderRadius: 8,
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 10,
            marginTop: 2,
            borderWidth: 1.5,
            backgroundColor: item.isChecked ? '#059669' : '#F1F5F9',
            borderColor: item.isChecked ? '#059669' : '#CBD5E1',
          }}
        >
          {item.isChecked && <Check size={15} color="#FFFFFF" strokeWidth={3} />}
        </TouchableOpacity>

        {/* Detalhes do Produto: Linha 1 = Nome | Linha 2 = Qtd x Preço + Badge */}
        <View style={{ flex: 1 }}>
          <Text
            numberOfLines={2}
            style={{
              fontSize: 15,
              lineHeight: 20,
              fontFamily: 'SpaceGrotesk_700Bold',
              color: item.isChecked ? '#94A3B8' : '#0F172A',
              textDecorationLine: item.isChecked ? 'line-through' : 'none',
              marginBottom: 4,
            }}
          >
            {item.name}
          </Text>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 6,
            }}
          >
            <Text
              style={{
                color: '#64748B',
                fontSize: 12,
                fontFamily: 'SpaceGrotesk_500Medium',
              }}
            >
              {item.quantity} {item.unit} × {formatCurrencyBRL(item.price)}
            </Text>

            <PriceBadge
              currentPrice={item.price}
              previousPrice={item.previousPrice}
            />
          </View>

          {item.previousPrice !== undefined && item.previousPrice > 0 && (
            <Text
              numberOfLines={1}
              style={{
                color: '#94A3B8',
                fontSize: 11,
                fontFamily: 'SpaceGrotesk_400Regular',
                marginTop: 3,
              }}
            >
              Mês ant: {formatCurrencyBRL(item.previousPrice)}
            </Text>
          )}
        </View>
      </View>

      {/* Bloco Direito Fixo: Preço Total + Botão Excluir */}
      <View
        style={{
          alignItems: 'flex-end',
          justifyContent: 'center',
          minWidth: 74,
          flexShrink: 0,
        }}
      >
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
          style={{
            fontSize: 16,
            fontFamily: 'SpaceGrotesk_700Bold',
            color: item.isChecked ? '#94A3B8' : '#0F172A',
          }}
        >
          {formatCurrencyBRL(itemTotal)}
        </Text>

        {onDelete && (
          <TouchableOpacity
            onPress={() => onDelete(item.id)}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            style={{
              marginTop: 6,
              padding: 2,
            }}
          >
            <Trash2 size={15} color="#94A3B8" />
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );
}
