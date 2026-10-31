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

  const handleCapturePhotoWithCamera = async () => {
    try {
      const photoBase64 = await takeCupomPhoto();
      if (!photoBase64) return;

      setIsProcessing(true);
      setStatusMessage(
        'Enviando para o Gemini Flash Vision extrair os itens...'
      );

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

  const handlePickFromGallery = async () => {
    try {
      const photoBase64 = await pickCupomFromGallery();
      if (!photoBase64) return;

      setIsProcessing(true);
      setStatusMessage(
        'O Gemini está identificando itens, marcas e valores...'
      );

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
    <SafeAreaView
      style={{ flex: 1, backgroundColor: '#F8FAFC' }}
      edges={['top', 'left', 'right']}
    >
      {/* Cabeçalho */}
      <View
        style={{
          paddingHorizontal: 20,
          paddingTop: 12,
          paddingBottom: 14,
          borderBottomWidth: 1,
          borderBottomColor: '#E2E8F0',
          backgroundColor: '#FFFFFF',
        }}
      >
        <Text
          style={{
            color: '#047857',
            fontSize: 12,
            fontFamily: 'SpaceGrotesk_700Bold',
            textTransform: 'uppercase',
            letterSpacing: 0.8,
          }}
        >
          Digitalização Inteligente
        </Text>
        <Text
          style={{
            color: '#0F172A',
            fontSize: 22,
            fontFamily: 'SpaceGrotesk_700Bold',
          }}
        >
          Escanear Nota Fiscal
        </Text>
      </View>

      <View
        style={{
          flex: 1,
          paddingHorizontal: 20,
          paddingTop: 16,
          justifyContent: 'space-between',
          paddingBottom: 32,
        }}
      >
        {/* Seletor de Modo: Opção A vs Opção B */}
        <View
          style={{
            flexDirection: 'row',
            backgroundColor: '#E2E8F0',
            padding: 6,
            borderRadius: 16,
            marginBottom: 16,
          }}
        >
          <TouchableOpacity
            testID="mode-qr"
            onPress={() => setActiveMode('qr')}
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              paddingVertical: 10,
              borderRadius: 12,
              backgroundColor: activeMode === 'qr' ? '#FFFFFF' : 'transparent',
            }}
          >
            <QrCode
              size={18}
              color={activeMode === 'qr' ? '#059669' : '#64748B'}
            />
            <Text
              style={{
                fontSize: 14,
                fontFamily: 'SpaceGrotesk_700Bold',
                marginLeft: 8,
                color: activeMode === 'qr' ? '#0F172A' : '#64748B',
              }}
            >
              QR Code NFC-e
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            testID="mode-photo"
            onPress={() => setActiveMode('photo')}
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              paddingVertical: 10,
              borderRadius: 12,
              backgroundColor:
                activeMode === 'photo' ? '#FFFFFF' : 'transparent',
            }}
          >
            <Sparkles
              size={18}
              color={activeMode === 'photo' ? '#7C3AED' : '#64748B'}
            />
            <Text
              style={{
                fontSize: 14,
                fontFamily: 'SpaceGrotesk_700Bold',
                marginLeft: 8,
                color: activeMode === 'photo' ? '#0F172A' : '#64748B',
              }}
            >
              Foto com IA
            </Text>
          </TouchableOpacity>
        </View>

        {/* Visor da Câmera / Área de Mira */}
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <View
            style={{
              width: 280,
              height: 280,
              borderWidth: 2,
              borderColor: activeMode === 'qr' ? '#059669' : '#7C3AED',
              borderRadius: 24,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#FFFFFF',
              overflow: 'hidden',
            }}
          >
            {isProcessing ? (
              <View style={{ alignItems: 'center', paddingHorizontal: 24 }}>
                <ActivityIndicator size="large" color="#059669" />
                <Text
                  style={{
                    color: '#1E293B',
                    fontSize: 14,
                    fontFamily: 'SpaceGrotesk_700Bold',
                    marginTop: 16,
                    textAlign: 'center',
                  }}
                >
                  {statusMessage || 'Processando dados da compra...'}
                </Text>
              </View>
            ) : activeMode === 'qr' ? (
              <View style={{ alignItems: 'center', paddingHorizontal: 24 }}>
                <QrCode size={76} color="#059669" />
                <Text
                  style={{
                    color: '#0F172A',
                    fontSize: 15,
                    fontFamily: 'SpaceGrotesk_700Bold',
                    marginTop: 16,
                    textAlign: 'center',
                  }}
                >
                  Aponte para o QR Code da nota fiscal
                </Text>
                <Text
                  style={{
                    color: '#64748B',
                    fontSize: 12,
                    fontFamily: 'SpaceGrotesk_400Regular',
                    marginTop: 6,
                    textAlign: 'center',
                  }}
                >
                  Geralmente impresso na parte inferior do cupom do supermercado
                </Text>
              </View>
            ) : (
              <View style={{ alignItems: 'center', paddingHorizontal: 24 }}>
                <CameraIcon size={68} color="#7C3AED" />
                <Text
                  style={{
                    color: '#0F172A',
                    fontSize: 15,
                    fontFamily: 'SpaceGrotesk_700Bold',
                    marginTop: 16,
                    textAlign: 'center',
                  }}
                >
                  Fotografe o cupom por inteiro
                </Text>
                <Text
                  style={{
                    color: '#64748B',
                    fontSize: 12,
                    fontFamily: 'SpaceGrotesk_400Regular',
                    marginTop: 6,
                    textAlign: 'center',
                  }}
                >
                  A IA multimodal do Gemini identifica itens, quantidades e
                  preços
                </Text>
              </View>
            )}
          </View>

          {/* Dica do Método */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: '#FFFFFF',
              borderWidth: 1,
              borderColor: '#E2E8F0',
              paddingHorizontal: 16,
              paddingVertical: 10,
              borderRadius: 16,
              marginTop: 20,
              maxWidth: 340,
            }}
          >
            {activeMode === 'qr' ? (
              <>
                <Zap size={16} color="#059669" />
                <Text
                  style={{
                    color: '#475569',
                    fontSize: 12,
                    fontFamily: 'SpaceGrotesk_400Regular',
                    marginLeft: 8,
                    flex: 1,
                  }}
                >
                  <Text
                    style={{
                      color: '#047857',
                      fontFamily: 'SpaceGrotesk_700Bold',
                    }}
                  >
                    Opção A (Principal):
                  </Text>{' '}
                  Leitura 100% exata direto da SEFAZ estadual.
                </Text>
              </>
            ) : (
              <>
                <Sparkles size={16} color="#7C3AED" />
                <Text
                  style={{
                    color: '#475569',
                    fontSize: 12,
                    fontFamily: 'SpaceGrotesk_400Regular',
                    marginLeft: 8,
                    flex: 1,
                  }}
                >
                  <Text
                    style={{
                      color: '#6D28D9',
                      fontFamily: 'SpaceGrotesk_700Bold',
                    }}
                  >
                    Opção B (Gemini):
                  </Text>{' '}
                  Para notas rasuradas, recibos de feira ou sem QR Code.
                </Text>
              </>
            )}
          </View>
        </View>

        {/* Botões de Ação para cada Modo */}
        <View style={{ gap: 12 }}>
          {activeMode === 'qr' ? (
            <TouchableOpacity
              activeOpacity={0.8}
              disabled={isProcessing}
              onPress={() => handleScanNfceQr()}
              style={{
                backgroundColor: '#059669',
                paddingVertical: 16,
                borderRadius: 16,
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row',
              }}
            >
              <QrCode size={20} color="#FFFFFF" />
              <Text
                style={{
                  color: '#FFFFFF',
                  fontSize: 16,
                  fontFamily: 'SpaceGrotesk_700Bold',
                  marginLeft: 8,
                }}
              >
                Simular Leitura de NFC-e
              </Text>
            </TouchableOpacity>
          ) : (
            <View style={{ gap: 10 }}>
              <TouchableOpacity
                activeOpacity={0.8}
                disabled={isProcessing}
                onPress={handleCapturePhotoWithCamera}
                style={{
                  backgroundColor: '#059669',
                  paddingVertical: 14,
                  borderRadius: 16,
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                }}
              >
                <CameraIcon size={20} color="#FFFFFF" />
                <Text
                  style={{
                    color: '#FFFFFF',
                    fontSize: 16,
                    fontFamily: 'SpaceGrotesk_700Bold',
                    marginLeft: 8,
                  }}
                >
                  Tirar Foto do Cupom
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                disabled={isProcessing}
                onPress={handlePickFromGallery}
                style={{
                  backgroundColor: '#FFFFFF',
                  borderWidth: 1,
                  borderColor: '#E2E8F0',
                  paddingVertical: 12,
                  borderRadius: 16,
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                }}
              >
                <ImageIcon size={18} color="#475569" />
                <Text
                  style={{
                    color: '#334155',
                    fontSize: 14,
                    fontFamily: 'SpaceGrotesk_700Bold',
                    marginLeft: 8,
                  }}
                >
                  Escolher Foto da Galeria
                </Text>
              </TouchableOpacity>
            </View>
          )}

          <Text
            style={{
              color: '#94A3B8',
              fontSize: 12,
              fontFamily: 'SpaceGrotesk_400Regular',
              textAlign: 'center',
            }}
          >
            Você poderá conferir e ajustar todos os itens antes de salvar.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}
