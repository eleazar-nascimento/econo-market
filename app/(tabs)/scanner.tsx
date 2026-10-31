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
  Image as ImageIcon,
} from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { parseNfceQrCode } from '../../src/services/nfceParser';
import {
  parseInvoicePhotoWithGemini,
  takeCupomPhoto,
  pickCupomFromGallery,
} from '../../src/services/geminiOcrService';
import { triggerSuccessHaptic } from '../../src/utils/haptics';

type ScanMode = 'qr' | 'photo';

export default function ScannerScreen() {
  const router = useRouter();
  const [activeMode, setActiveMode] = useState<ScanMode>('qr');
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  // Opção A: Escanear QR Code da NFC-e
  const handleScanNfceQr = async (sampleQr?: string) => {
    setIsProcessing(true);
    setStatusMessage('Consultando SEFAZ estadual e extraindo produtos...');
    try {
      const qrData =
        sampleQr ||
        'https://www.fazenda.sp.gov.br/nfce/qrcode?p=35261012345678000190650010000001231000001234|2|1|1|...';
      const result = await parseNfceQrCode(qrData);

      triggerSuccessHaptic();
      setIsProcessing(false);
      router.push({
        pathname: '/scan-review',
        params: { data: JSON.stringify(result) },
      });
    } catch (err) {
      setIsProcessing(false);
      Alert.alert('Erro', 'Não foi possível ler os dados da NFC-e.');
    }
  };

  // Opção B: Fotografar cupom com a câmera e enviar ao Gemini Flash Vision
  const handleCapturePhotoWithCamera = async () => {
    try {
      const photoBase64 = await takeCupomPhoto();
      if (!photoBase64) return;

      setIsProcessing(true);
      setStatusMessage('Enviando para o Gemini Flash Vision extrair os itens...');

      const result = await parseInvoicePhotoWithGemini(photoBase64);
      triggerSuccessHaptic();
      setIsProcessing(false);

      router.push({
        pathname: '/scan-review',
        params: { data: JSON.stringify(result) },
      });
    } catch (err: any) {
      setIsProcessing(false);
      Alert.alert(
        'Erro no Processamento',
        err.message || 'Falha ao analisar a foto do cupom com o Gemini.'
      );
    }
  };

  // Opção B2: Escolher da galeria
  const handlePickFromGallery = async () => {
    try {
      const photoBase64 = await pickCupomFromGallery();
      if (!photoBase64) return;

      setIsProcessing(true);
      setStatusMessage('O Gemini está identificando itens, marcas e valores...');

      const result = await parseInvoicePhotoWithGemini(photoBase64);
      triggerSuccessHaptic();
      setIsProcessing(false);

      router.push({
        pathname: '/scan-review',
        params: { data: JSON.stringify(result) },
      });
    } catch (err: any) {
      setIsProcessing(false);
      Alert.alert(
        'Erro no Processamento',
        err.message || 'Falha ao analisar a imagem do cupom.'
      );
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-50" edges={['top', 'left', 'right']}>
      {/* Cabeçalho */}
      <View className="px-5 pt-3 pb-3.5 border-b border-slate-200 bg-white">
        <Text className="text-emerald-700 text-caption font-bold uppercase tracking-wider">
          Digitalização Inteligente
        </Text>
        <Text className="text-slate-900 text-title-2 font-bold">
          Escanear Nota Fiscal
        </Text>
      </View>

      <View className="flex-1 px-5 pt-4 justify-between pb-8">
        {/* Seletor de Modo: Opção A vs Opção B */}
        <View className="flex-row bg-slate-200/80 p-1.5 rounded-2xl border border-slate-300/60 mb-4">
          <TouchableOpacity
            onPress={() => setActiveMode('qr')}
            className={`flex-1 flex-row items-center justify-center py-2.5 rounded-xl ${
              activeMode === 'qr' ? 'bg-white shadow-xs' : 'bg-transparent'
            }`}
          >
            <QrCode
              size={18}
              color={activeMode === 'qr' ? '#059669' : '#64748B'}
            />
            <Text
              className={`text-callout font-bold ml-2 ${
                activeMode === 'qr' ? 'text-slate-900' : 'text-slate-500'
              }`}
            >
              QR Code NFC-e
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveMode('photo')}
            className={`flex-1 flex-row items-center justify-center py-2.5 rounded-xl ${
              activeMode === 'photo' ? 'bg-white shadow-xs' : 'bg-transparent'
            }`}
          >
            <Sparkles
              size={18}
              color={activeMode === 'photo' ? '#7C3AED' : '#64748B'}
            />
            <Text
              className={`text-callout font-bold ml-2 ${
                activeMode === 'photo' ? 'text-slate-900' : 'text-slate-500'
              }`}
            >
              Foto com IA
            </Text>
          </TouchableOpacity>
        </View>

        {/* Visor da Câmera / Área de Mira */}
        <View className="flex-1 items-center justify-center">
          <View className="w-72 h-72 border-2 border-brand-600 rounded-3xl items-center justify-center bg-white shadow-sm relative overflow-hidden">
            {isProcessing ? (
              <View className="items-center px-6">
                <ActivityIndicator size="large" color="#059669" />
                <Text className="text-slate-800 text-callout font-bold mt-4 text-center">
                  {statusMessage || 'Processando dados da compra...'}
                </Text>
              </View>
            ) : activeMode === 'qr' ? (
              <View className="items-center px-6">
                <QrCode size={76} color="#059669" />
                <Text className="text-slate-900 text-callout font-bold mt-4 text-center">
                  Aponte para o QR Code da nota fiscal
                </Text>
                <Text className="text-slate-500 text-caption mt-1.5 text-center">
                  Geralmente impresso na parte inferior do cupom do supermercado
                </Text>
              </View>
            ) : (
              <View className="items-center px-6">
                <CameraIcon size={68} color="#7C3AED" />
                <Text className="text-slate-900 text-callout font-bold mt-4 text-center">
                  Fotografe o cupom por inteiro
                </Text>
                <Text className="text-slate-500 text-caption mt-1.5 text-center">
                  A IA multimodal do Gemini identifica itens, quantidades e preços
                </Text>
              </View>
            )}
          </View>

          {/* Dica do Método */}
          <View className="flex-row items-center bg-white border border-slate-200 px-4 py-2.5 rounded-2xl mt-5 shadow-2xs max-w-sm">
            {activeMode === 'qr' ? (
              <>
                <Zap size={16} color="#059669" />
                <Text className="text-slate-600 text-caption ml-2 flex-1">
                  <Text className="text-emerald-700 font-bold">Opção A (Principal):</Text> Leitura 100% exata direto da SEFAZ estadual.
                </Text>
              </>
            ) : (
              <>
                <Sparkles size={16} color="#7C3AED" />
                <Text className="text-slate-600 text-caption ml-2 flex-1">
                  <Text className="text-purple-700 font-bold">Opção B (Gemini):</Text> Para notas rasuradas, recibos de feira ou sem QR Code.
                </Text>
              </>
            )}
          </View>
        </View>

        {/* Botões de Ação para cada Modo */}
        <View className="gap-3">
          {activeMode === 'qr' ? (
            <TouchableOpacity
              activeOpacity={0.8}
              disabled={isProcessing}
              onPress={() => handleScanNfceQr()}
              className="bg-brand-600 py-4 rounded-2xl items-center justify-center flex-row shadow-sm"
            >
              <QrCode size={20} color="#FFFFFF" />
              <Text className="text-white text-headline font-bold ml-2">
                Simular Leitura de NFC-e
              </Text>
            </TouchableOpacity>
          ) : (
            <View className="gap-2.5">
              <TouchableOpacity
                activeOpacity={0.8}
                disabled={isProcessing}
                onPress={handleCapturePhotoWithCamera}
                className="bg-brand-600 py-3.5 rounded-2xl items-center justify-center flex-row shadow-sm"
              >
                <CameraIcon size={20} color="#FFFFFF" />
                <Text className="text-white text-headline font-bold ml-2">
                  Tirar Foto do Cupom
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                disabled={isProcessing}
                onPress={handlePickFromGallery}
                className="bg-white border border-slate-200 py-3 rounded-2xl items-center justify-center flex-row shadow-2xs"
              >
                <ImageIcon size={18} color="#475569" />
                <Text className="text-slate-700 text-callout font-bold ml-2">
                  Escolher Foto da Galeria
                </Text>
              </TouchableOpacity>
            </View>
          )}

          <Text className="text-slate-400 text-caption text-center">
            Você poderá conferir e ajustar todos os itens antes de salvar.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}
