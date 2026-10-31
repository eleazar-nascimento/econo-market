import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  QrCode,
  Camera as CameraIcon,
  Sparkles,
  Zap,
  HelpCircle,
  FileText,
} from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { parseNfceQrCode } from '../../src/services/nfceParser';
import { parseInvoicePhotoWithAI } from '../../src/services/geminiOcrService';

type ScanMode = 'qr' | 'photo';

export default function ScannerScreen() {
  const router = useRouter();
  const [activeMode, setActiveMode] = useState<ScanMode>('qr');
  const [isProcessing, setIsProcessing] = useState(false);

  // Executa o escaneamento do QR Code da NFC-e (Opção A)
  const handleScanNfceQr = async (sampleQr?: string) => {
    setIsProcessing(true);
    try {
      const qrData =
        sampleQr ||
        'https://www.fazenda.sp.gov.br/nfce/qrcode?p=35261012345678000190650010000001231000001234|2|1|1|...';
      const result = await parseNfceQrCode(qrData);

      setIsProcessing(false);
      // Navega para a tela modal de conferência com os dados
      router.push({
        pathname: '/scan-review',
        params: { data: JSON.stringify(result) },
      });
    } catch (err) {
      setIsProcessing(false);
      Alert.alert('Erro', 'Não foi possível ler os dados da NFC-e');
    }
  };

  // Executa o processamento por foto com IA Multimodal (Opção B)
  const handlePhotoOcrWithAI = async () => {
    setIsProcessing(true);
    try {
      // Simula a captura de foto do cupom e envio para a IA
      const result = await parseInvoicePhotoWithAI('file://sample-cupom.jpg');

      setIsProcessing(false);
      router.push({
        pathname: '/scan-review',
        params: { data: JSON.stringify(result) },
      });
    } catch (err) {
      setIsProcessing(false);
      Alert.alert('Erro', 'Não foi possível interpretar o cupom com IA');
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-grayscale-800" edges={['top', 'left', 'right']}>
      {/* Cabeçalho */}
      <View className="px-5 pt-3 pb-3 border-b border-grayscale-700">
        <Text className="text-grayscale-400 text-caption font-medium uppercase tracking-wider">
          Digitalização Inteligente
        </Text>
        <Text className="text-grayscale-100 text-title-2 font-bold">
          Escanear Nota Fiscal
        </Text>
      </View>

      <View className="flex-1 px-5 pt-4 justify-between pb-8">
        {/* Seletor de Modo: Opção A vs Opção B */}
        <View className="flex-row bg-grayscale-700 p-1 rounded-2xl border border-grayscale-600 mb-5">
          <TouchableOpacity
            onPress={() => setActiveMode('qr')}
            className={`flex-1 flex-row items-center justify-center py-2.5 rounded-xl ${
              activeMode === 'qr' ? 'bg-primary' : 'bg-transparent'
            }`}
          >
            <QrCode
              size={18}
              color={activeMode === 'qr' ? '#080A0F' : '#94A3B8'}
            />
            <Text
              className={`text-callout font-bold ml-2 ${
                activeMode === 'qr' ? 'text-grayscale-900' : 'text-grayscale-400'
              }`}
            >
              QR Code NFC-e
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveMode('photo')}
            className={`flex-1 flex-row items-center justify-center py-2.5 rounded-xl ${
              activeMode === 'photo' ? 'bg-primary' : 'bg-transparent'
            }`}
          >
            <Sparkles
              size={18}
              color={activeMode === 'photo' ? '#080A0F' : '#94A3B8'}
            />
            <Text
              className={`text-callout font-bold ml-2 ${
                activeMode === 'photo' ? 'text-grayscale-900' : 'text-grayscale-400'
              }`}
            >
              Foto com IA (OCR)
            </Text>
          </TouchableOpacity>
        </View>

        {/* Visor da Câmera / Área de Mira */}
        <View className="flex-1 items-center justify-center">
          <View className="w-72 h-72 border-2 border-primary rounded-3xl items-center justify-center bg-grayscale-700/40 relative overflow-hidden">
            {/* Linha de Scanner Animada */}
            <View className="absolute top-0 left-0 right-0 h-1 bg-primary/70 shadow-lg" />

            {isProcessing ? (
              <View className="items-center">
                <ActivityIndicator size="large" color="#10B981" />
                <Text className="text-grayscale-200 text-callout font-semibold mt-3">
                  {activeMode === 'qr'
                    ? 'Consultando SEFAZ e extraindo itens...'
                    : 'A IA está lendo os produtos e preços...'}
                </Text>
              </View>
            ) : activeMode === 'qr' ? (
              <View className="items-center px-4">
                <QrCode size={72} color="#10B981" />
                <Text className="text-grayscale-200 text-callout font-semibold mt-3 text-center">
                  Aponte para o QR Code do cupom fiscal
                </Text>
                <Text className="text-grayscale-400 text-caption mt-1 text-center">
                  Geralmente impresso na parte inferior da nota
                </Text>
              </View>
            ) : (
              <View className="items-center px-4">
                <CameraIcon size={64} color="#A78BFA" />
                <Text className="text-grayscale-200 text-callout font-semibold mt-3 text-center">
                  Enquadre o cupom por inteiro
                </Text>
                <Text className="text-grayscale-400 text-caption mt-1 text-center">
                  A IA multimodal identifica produtos, marcas e centavos
                </Text>
              </View>
            )}
          </View>

          {/* Dica do Método Ativo */}
          <View className="flex-row items-center bg-grayscale-700/80 border border-grayscale-600 px-4 py-2.5 rounded-xl mt-6">
            {activeMode === 'qr' ? (
              <>
                <Zap size={16} color="#10B981" />
                <Text className="text-grayscale-300 text-caption ml-2">
                  <Text className="text-primary font-bold">Opção A (Recomendada):</Text> 100% exata, direto da SEFAZ estadual.
                </Text>
              </>
            ) : (
              <>
                <Sparkles size={16} color="#A78BFA" />
                <Text className="text-grayscale-300 text-caption ml-2">
                  <Text className="text-purple-300 font-bold">Opção B (Fallback):</Text> Para notas rasuradas ou sem QR Code.
                </Text>
              </>
            )}
          </View>
        </View>

        {/* Botões de Ação */}
        <View className="gap-3">
          {activeMode === 'qr' ? (
            <TouchableOpacity
              activeOpacity={0.8}
              disabled={isProcessing}
              onPress={() => handleScanNfceQr()}
              className="bg-primary py-4 rounded-xl items-center justify-center flex-row shadow-lg"
            >
              <QrCode size={20} color="#080A0F" />
              <Text className="text-grayscale-900 text-headline font-bold ml-2">
                Simular Leitura de NFC-e Real
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              activeOpacity={0.8}
              disabled={isProcessing}
              onPress={() => handlePhotoOcrWithAI()}
              className="bg-primary py-4 rounded-xl items-center justify-center flex-row shadow-lg"
            >
              <CameraIcon size={20} color="#080A0F" />
              <Text className="text-grayscale-900 text-headline font-bold ml-2">
                Fotografar Cupom com IA
              </Text>
            </TouchableOpacity>
          )}

          <Text className="text-grayscale-500 text-caption text-center">
            Ambos os métodos abrem a tela de conferência para sua aprovação antes de salvar.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

