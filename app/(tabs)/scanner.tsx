import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
  Platform,
  Modal,
  TextInput,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  CameraView,
  useCameraPermissions,
  BarcodeScanningResult,
} from 'expo-camera';
import {
  QrCode,
  Camera as CameraIcon,
  Sparkles,
  Zap,
  Image as ImageIcon,
  Flashlight,
  VideoOff,
  CheckCircle2,
  KeyRound,
  AlertTriangle,
  X,
} from 'lucide-react-native';
import { useRouter } from 'expo-router';
import {
  parseNfceQrCode,
  validateReceiptQrCode,
  DEMO_SAMPLE_KEY,
} from '../../src/services/nfceParser';
import {
  parseInvoicePhotoWithGemini,
  takeCupomPhoto,
  pickCupomFromGallery,
  getEffectiveGeminiApiKey,
  saveCustomGeminiApiKey,
} from '../../src/services/geminiOcrService';
import {
  triggerSuccessHaptic,
  triggerSelectionHaptic,
} from '../../src/utils/haptics';

type ScanMode = 'qr' | 'photo';

export default function ScannerScreen() {
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();

  const [activeMode, setActiveMode] = useState<ScanMode>('qr');
  const [isCameraActive, setIsCameraActive] = useState<boolean>(true);
  const [isCameraReady, setIsCameraReady] = useState<boolean>(false);
  const [torchOn, setTorchOn] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [lastScannedData, setLastScannedData] = useState<string | null>(null);
  const [qrWarningMessage, setQrWarningMessage] = useState<string | null>(null);
  const [cameraMountError, setCameraMountError] = useState<string | null>(null);

  // Estado de Configuração da Chave Gemini IA no próprio App
  const [apiKeyModalOpen, setApiKeyModalOpen] = useState<boolean>(false);
  const [apiKeyInput, setApiKeyInput] = useState<string>('');
  const [hasValidGeminiKey, setHasValidGeminiKey] = useState<boolean>(false);

  const cameraRef = useRef<CameraView | null>(null);
  const scanLockRef = useRef<boolean>(false);
  // Estabilizador de leitura: exige 2 leituras idênticas seguidas para evitar leitura truncada/instável
  const candidateQrRef = useRef<{ data: string; count: number; ts: number }>({
    data: '',
    count: 0,
    ts: 0,
  });

  useEffect(() => {
    getEffectiveGeminiApiKey().then((k) => {
      if (k) {
        setApiKeyInput(k);
        setHasValidGeminiKey(k.startsWith('AIza') || k.startsWith('AQ.'));
      }
    });
  }, []);

  const handleSaveApiKey = async () => {
    const trimmed = apiKeyInput.trim();
    await saveCustomGeminiApiKey(trimmed);
    setHasValidGeminiKey(
      trimmed.startsWith('AIza') || trimmed.startsWith('AQ.')
    );
    setApiKeyModalOpen(false);
    triggerSuccessHaptic();
    Alert.alert(
      'Chave Salva!',
      trimmed
        ? 'Sua chave da API Gemini foi salva no aparelho. Agora você já pode fotografar cupons reais!'
        : 'A chave personalizada foi removida.'
    );
  };

  const handleEnableCamera = async () => {
    triggerSelectionHaptic();
    setCameraMountError(null);
    setQrWarningMessage(null);
    if (!permission?.granted) {
      const res = await requestPermission();
      if (!res.granted) {
        Alert.alert(
          'Permissão Necessária',
          'Ative a permissão de câmera nas configurações do aparelho para ler o QR Code ou fotografar a nota fiscal.'
        );
        return;
      }
    }
    scanLockRef.current = false;
    candidateQrRef.current = { data: '', count: 0, ts: 0 };
    setIsCameraActive(true);
  };

  const handleScanNfceQr = useCallback(
    async (qrDataInput?: string, isSimulation = false) => {
      setIsProcessing(true);
      setQrWarningMessage(null);
      setStatusMessage(
        isSimulation
          ? 'Carregando nota fiscal de demonstração...'
          : 'QR Code fiscal validado! Consultando SEFAZ e extraindo itens reais...'
      );
      try {
        const qrData =
          qrDataInput ||
          `https://www.fazenda.sp.gov.br/nfce/qrcode?p=${DEMO_SAMPLE_KEY}|2|1|1|...`;

        const result = await parseNfceQrCode(qrData, {
          allowDemoFallback: isSimulation,
        });

        setIsProcessing(false);
        scanLockRef.current = false;

        // Se a nota for SAT (que não tem lista de itens no QR Code) ou se a SEFAZ exigir CAPTCHA,
        // NUNCA inventa produtos falsos: explica os dados reais lidos da chave e oferece fotografar os itens!
        if (result.requiresPhotoFallback && !isSimulation) {
          triggerSelectionHaptic();
          const metaDetails = [
            result.ufSigla ? `Estado: ${result.ufSigla}` : null,
            result.cnpjFormatted ? `CNPJ: ${result.cnpjFormatted}` : null,
            result.totalAmount > 0
              ? `Valor Total no QR: R$ ${result.totalAmount.toFixed(2)}`
              : null,
          ]
            .filter(Boolean)
            .join('\n');

          Alert.alert(
            'Nota Identificada! Fotografe os Itens 📸',
            `${metaDetails ? metaDetails + '\n\n' : ''}${
              result.fallbackReason ||
              'Para extrair os produtos exatos desta nota, fotografe a lista de itens impressa no papel.'
            }`,
            [
              {
                text: 'Fotografar Itens com IA',
                onPress: () => {
                  setActiveMode('photo');
                },
              },
              {
                text: 'Cancelar',
                style: 'cancel',
              },
            ]
          );
          return;
        }

        triggerSuccessHaptic();
        router.push({
          pathname: '/scan-review',
          params: { data: JSON.stringify(result) },
        });
      } catch (err: any) {
        setIsProcessing(false);
        scanLockRef.current = false;
        Alert.alert(
          'QR Code Inválido',
          err?.message || 'Não foi possível ler os dados da NFC-e.'
        );
      }
    },
    [router]
  );

  const handleBarcodeScanned = useCallback(
    (scanningResult: BarcodeScanningResult) => {
      if (scanLockRef.current || isProcessing || activeMode !== 'qr') {
        return;
      }

      // Garante que apenas códigos 2D QR sejam processados (ignora códigos de barras 1D de produtos)
      if (
        scanningResult.type &&
        !String(scanningResult.type).toLowerCase().includes('qr') &&
        scanningResult.type !== '256'
      ) {
        return;
      }

      const scannedText = scanningResult?.data?.trim();
      if (!scannedText) return;

      // Valida se o conteúdo do QR Code pertence a uma Nota Fiscal (NFC-e ou SAT)
      const validation = validateReceiptQrCode(scannedText);
      if (!validation.valid) {
        setQrWarningMessage(
          validation.reason ||
            'QR Code ignorado: aponte para o QR Code da Nota Fiscal (NFC-e/SAT).'
        );
        return;
      }

      // Exige 2 leituras consistentes do mesmo QR Code em até 1.5s para eliminar leituras tremidas
      const now = Date.now();
      if (
        candidateQrRef.current.data === scannedText &&
        now - candidateQrRef.current.ts < 1500
      ) {
        candidateQrRef.current.count += 1;
      } else {
        candidateQrRef.current = { data: scannedText, count: 1, ts: now };
        return;
      }

      if (candidateQrRef.current.count < 2) {
        return;
      }

      scanLockRef.current = true;
      setQrWarningMessage(null);
      setLastScannedData(scannedText);
      triggerSuccessHaptic();
      handleScanNfceQr(scannedText, false);
    },
    [activeMode, handleScanNfceQr, isProcessing]
  );

  const handleCapturePhotoWithCamera = async () => {
    try {
      let photoBase64: string | null = null;

      // 1. Se o CameraView ao vivo estiver ativo e pronto, captura direto do visor
      if (
        permission?.granted &&
        isCameraActive &&
        isCameraReady &&
        cameraRef.current &&
        Platform.OS !== 'web'
      ) {
        setIsProcessing(true);
        setStatusMessage('Capturando imagem nítida do cupom...');
        const captured = await cameraRef.current.takePictureAsync({
          quality: 0.45,
          base64: true,
        });
        photoBase64 = captured?.base64 || null;
      }

      // 2. Fallback para câmera nativa do sistema via expo-image-picker caso base64 não venha do visor
      if (!photoBase64) {
        setIsProcessing(false);
        photoBase64 = await takeCupomPhoto();
      }

      if (!photoBase64) {
        setIsProcessing(false);
        return;
      }

      setIsProcessing(true);
      setStatusMessage(
        'Lendo produtos e preços reais do cupom com Gemini Vision...'
      );

      const result = await parseInvoicePhotoWithGemini(photoBase64, {
        allowDemoFallback: false,
      });
      triggerSuccessHaptic();
      setIsProcessing(false);

      router.push({
        pathname: '/scan-review',
        params: { data: JSON.stringify(result) },
      });
    } catch (err: any) {
      setIsProcessing(false);
      if (
        err?.code === 'MISSING_API_KEY' ||
        err?.code === 'INVALID_API_KEY'
      ) {
        Alert.alert('Configurar Chave Gemini IA', err.message, [
          {
            text: 'Configurar Agora',
            onPress: () => setApiKeyModalOpen(true),
          },
          { text: 'Depois', style: 'cancel' },
        ]);
        return;
      }

      Alert.alert(
        'Não Foi Possível Ler a Nota',
        err?.message || 'Falha ao analisar a foto do cupom com o Gemini.'
      );
    }
  };

  const handlePickFromGallery = async () => {
    try {
      const photoBase64 = await pickCupomFromGallery();
      if (!photoBase64) return;

      setIsProcessing(true);
      setStatusMessage(
        'O Gemini está extraindo os itens e valores reais da imagem...'
      );

      const result = await parseInvoicePhotoWithGemini(photoBase64, {
        allowDemoFallback: false,
      });
      triggerSuccessHaptic();
      setIsProcessing(false);

      router.push({
        pathname: '/scan-review',
        params: { data: JSON.stringify(result) },
      });
    } catch (err: any) {
      setIsProcessing(false);
      if (
        err?.code === 'MISSING_API_KEY' ||
        err?.code === 'INVALID_API_KEY'
      ) {
        Alert.alert('Configurar Chave Gemini IA', err.message, [
          {
            text: 'Configurar Agora',
            onPress: () => setApiKeyModalOpen(true),
          },
          { text: 'Depois', style: 'cancel' },
        ]);
        return;
      }

      Alert.alert(
        'Não Foi Possível Ler a Imagem',
        err?.message || 'Falha ao analisar a imagem do cupom.'
      );
    }
  };

  const showLiveCamera =
    Boolean(permission?.granted) &&
    isCameraActive &&
    !cameraMountError &&
    !isProcessing;

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: '#F8FAFC' }}
      edges={['top', 'left', 'right']}
    >
      {/* Cabeçalho */}
      <View
        style={{
          paddingHorizontal: 16,
          paddingTop: 10,
          paddingBottom: 12,
          borderBottomWidth: 1,
          borderBottomColor: '#E2E8F0',
          backgroundColor: '#FFFFFF',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
        }}
      >
        <View style={{ flex: 1 }}>
          <Text
            numberOfLines={1}
            style={{
              color: '#047857',
              fontSize: 10,
              fontFamily: 'SpaceGrotesk_700Bold',
              textTransform: 'uppercase',
              letterSpacing: 0.8,
            }}
          >
            Leitura Fiel • SEFAZ & Gemini Vision
          </Text>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={{
              color: '#0F172A',
              fontSize: 20,
              fontFamily: 'SpaceGrotesk_700Bold',
            }}
          >
            Escanear Nota Fiscal
          </Text>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {/* Botão Chave IA */}
          <TouchableOpacity
            testID="btn-open-api-key-modal"
            activeOpacity={0.7}
            onPress={() => setApiKeyModalOpen(true)}
            style={{
              backgroundColor: hasValidGeminiKey ? '#F3E8FF' : '#FEF3C7',
              borderColor: hasValidGeminiKey ? '#DDD6FE' : '#FDE68A',
              borderWidth: 1,
              paddingHorizontal: 9,
              paddingVertical: 6,
              borderRadius: 999,
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <KeyRound
              size={13}
              color={hasValidGeminiKey ? '#7C3AED' : '#D97706'}
            />
            <Text
              style={{
                color: hasValidGeminiKey ? '#6D28D9' : '#B45309',
                fontSize: 11,
                fontFamily: 'SpaceGrotesk_700Bold',
                marginLeft: 4,
              }}
            >
              Chave IA
            </Text>
          </TouchableOpacity>

          {/* Status da Câmera */}
          <TouchableOpacity
            testID="btn-enable-camera"
            activeOpacity={0.7}
            onPress={
              showLiveCamera
                ? () => {
                    setTorchOn(false);
                    setIsCameraActive(false);
                  }
                : handleEnableCamera
            }
            style={{
              backgroundColor: showLiveCamera ? '#ECFDF5' : '#F1F5F9',
              borderColor: showLiveCamera ? '#A7F3D0' : '#E2E8F0',
              borderWidth: 1,
              paddingHorizontal: 9,
              paddingVertical: 6,
              borderRadius: 999,
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <View
              style={{
                width: 7,
                height: 7,
                borderRadius: 999,
                backgroundColor: showLiveCamera ? '#059669' : '#94A3B8',
                marginRight: 5,
              }}
            />
            <Text
              style={{
                color: showLiveCamera ? '#047857' : '#475569',
                fontSize: 11,
                fontFamily: 'SpaceGrotesk_700Bold',
              }}
            >
              {showLiveCamera ? 'Câmera ON' : 'Ligar'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 16,
          paddingTop: 14,
          paddingBottom: 24,
          justifyContent: 'space-between',
        }}
      >
        {/* Seletor de Modo: Opção A vs Opção B */}
        <View
          style={{
            flexDirection: 'row',
            backgroundColor: '#E2E8F0',
            padding: 5,
            borderRadius: 16,
            marginBottom: 12,
          }}
        >
          <TouchableOpacity
            testID="mode-qr"
            onPress={() => {
              scanLockRef.current = false;
              setQrWarningMessage(null);
              setActiveMode('qr');
            }}
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              paddingVertical: 10,
              paddingHorizontal: 8,
              borderRadius: 12,
              backgroundColor: activeMode === 'qr' ? '#FFFFFF' : 'transparent',
            }}
          >
            <QrCode
              size={16}
              color={activeMode === 'qr' ? '#059669' : '#64748B'}
            />
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={{
                fontSize: 13,
                fontFamily: 'SpaceGrotesk_700Bold',
                marginLeft: 6,
                color: activeMode === 'qr' ? '#0F172A' : '#64748B',
              }}
            >
              QR Code NFC-e
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            testID="mode-photo"
            onPress={() => {
              setQrWarningMessage(null);
              setActiveMode('photo');
            }}
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              paddingVertical: 10,
              paddingHorizontal: 8,
              borderRadius: 12,
              backgroundColor:
                activeMode === 'photo' ? '#FFFFFF' : 'transparent',
            }}
          >
            <Sparkles
              size={16}
              color={activeMode === 'photo' ? '#7C3AED' : '#64748B'}
            />
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={{
                fontSize: 13,
                fontFamily: 'SpaceGrotesk_700Bold',
                marginLeft: 6,
                color: activeMode === 'photo' ? '#0F172A' : '#64748B',
              }}
            >
              Foto com IA
            </Text>
          </TouchableOpacity>
        </View>

        {/* Visor da Câmera Real (expo-camera CameraView) */}
        <View
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            marginVertical: 4,
          }}
        >
          <View
            style={{
              width: '100%',
              maxWidth: 340,
              height: 245,
              borderWidth: 2,
              borderColor: activeMode === 'qr' ? '#059669' : '#7C3AED',
              borderRadius: 24,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: showLiveCamera ? '#0F172A' : '#FFFFFF',
              overflow: 'hidden',
              position: 'relative',
            }}
          >
            {isProcessing ? (
              <View style={{ alignItems: 'center', paddingHorizontal: 20 }}>
                <ActivityIndicator size="large" color="#059669" />
                <Text
                  style={{
                    color: '#1E293B',
                    fontSize: 13,
                    fontFamily: 'SpaceGrotesk_700Bold',
                    marginTop: 14,
                    textAlign: 'center',
                  }}
                >
                  {statusMessage || 'Processando dados da compra...'}
                </Text>
              </View>
            ) : showLiveCamera ? (
              <View style={{ width: '100%', height: '100%' }}>
                <CameraView
                  ref={cameraRef}
                  style={{ flex: 1, width: '100%', height: '100%' }}
                  facing="back"
                  enableTorch={torchOn}
                  autofocus="on"
                  barcodeScannerSettings={{
                    // Lê EXCLUSIVAMENTE QR Code 2D (evita disparo falso em código de barras EAN de produtos)
                    barcodeTypes: ['qr'],
                  }}
                  onCameraReady={() => setIsCameraReady(true)}
                  onMountError={(e) =>
                    setCameraMountError(e.message || 'Câmera indisponível')
                  }
                  onBarcodeScanned={
                    activeMode === 'qr' ? handleBarcodeScanned : undefined
                  }
                />

                {/* Controles Flutuantes do Visor (Lanterna & Desligar Visor) */}
                <View
                  style={{
                    position: 'absolute',
                    top: 10,
                    right: 10,
                    flexDirection: 'row',
                    gap: 8,
                  }}
                >
                  <TouchableOpacity
                    testID="btn-toggle-torch"
                    activeOpacity={0.8}
                    onPress={() => {
                      triggerSelectionHaptic();
                      setTorchOn((prev) => !prev);
                    }}
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 12,
                      backgroundColor: torchOn
                        ? '#F59E0B'
                        : 'rgba(15, 23, 42, 0.72)',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Flashlight size={17} color="#FFFFFF" />
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => {
                      setTorchOn(false);
                      setIsCameraActive(false);
                    }}
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 12,
                      backgroundColor: 'rgba(15, 23, 42, 0.72)',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <VideoOff size={17} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>

                {/* Moldura de Mira sobre o Vídeo ao Vivo */}
                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <View
                    style={{
                      width: activeMode === 'qr' ? 160 : 220,
                      height: activeMode === 'qr' ? 160 : 170,
                      borderWidth: 2,
                      borderColor:
                        activeMode === 'qr'
                          ? 'rgba(16, 185, 129, 0.9)'
                          : 'rgba(167, 139, 250, 0.9)',
                      borderRadius: 18,
                      backgroundColor: 'rgba(255, 255, 255, 0.04)',
                    }}
                  />
                  <View
                    style={{
                      backgroundColor: 'rgba(15, 23, 42, 0.78)',
                      paddingHorizontal: 12,
                      paddingVertical: 4,
                      borderRadius: 999,
                      marginTop: 10,
                    }}
                  >
                    <Text
                      style={{
                        color: '#FFFFFF',
                        fontSize: 11,
                        fontFamily: 'SpaceGrotesk_700Bold',
                      }}
                    >
                      {activeMode === 'qr'
                        ? 'Enquadre apenas o QR Code da NFC-e'
                        : 'Enquadre a lista de produtos da nota'}
                    </Text>
                  </View>
                </View>
              </View>
            ) : (
              /* Fallback / Solicitação de Permissão da Câmera */
              <View style={{ alignItems: 'center', paddingHorizontal: 20 }}>
                {activeMode === 'qr' ? (
                  <QrCode size={50} color="#059669" />
                ) : (
                  <CameraIcon size={48} color="#7C3AED" />
                )}
                <Text
                  style={{
                    color: '#0F172A',
                    fontSize: 14,
                    fontFamily: 'SpaceGrotesk_700Bold',
                    marginTop: 10,
                    textAlign: 'center',
                  }}
                >
                  {!permission?.granted
                    ? 'Permita o acesso à câmera para escanear'
                    : 'Visor da câmera pausado'}
                </Text>
                <Text
                  style={{
                    color: '#64748B',
                    fontSize: 11,
                    fontFamily: 'SpaceGrotesk_400Regular',
                    marginTop: 4,
                    textAlign: 'center',
                    lineHeight: 16,
                  }}
                >
                  {activeMode === 'qr'
                    ? 'Lê o QR Code fiscal da SEFAZ (ignora códigos de barras comuns)'
                    : 'Fotografe os itens impressos no cupom para leitura via Gemini IA'}
                </Text>

                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={handleEnableCamera}
                  style={{
                    marginTop: 12,
                    backgroundColor:
                      activeMode === 'qr' ? '#059669' : '#7C3AED',
                    paddingHorizontal: 16,
                    paddingVertical: 9,
                    borderRadius: 12,
                    flexDirection: 'row',
                    alignItems: 'center',
                  }}
                >
                  <CameraIcon size={15} color="#FFFFFF" />
                  <Text
                    style={{
                      color: '#FFFFFF',
                      fontSize: 12,
                      fontFamily: 'SpaceGrotesk_700Bold',
                      marginLeft: 6,
                    }}
                  >
                    {!permission?.granted
                      ? 'Liberar Permissão da Câmera'
                      : 'Ligar Câmera ao Vivo'}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Aviso caso o usuário aponte para um QR Code que não é de Nota Fiscal (ex: Pix) */}
          {qrWarningMessage && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: '#FEF3C7',
                borderWidth: 1,
                borderColor: '#FDE68A',
                paddingHorizontal: 12,
                paddingVertical: 8,
                borderRadius: 12,
                marginTop: 10,
                width: '100%',
              }}
            >
              <AlertTriangle size={15} color="#D97706" />
              <Text
                style={{
                  color: '#92400E',
                  fontSize: 11,
                  fontFamily: 'SpaceGrotesk_600SemiBold',
                  marginLeft: 8,
                  flex: 1,
                }}
              >
                {qrWarningMessage}
              </Text>
            </View>
          )}

          {/* Último código fiscal lido pela câmera real */}
          {lastScannedData && !qrWarningMessage && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: '#ECFDF5',
                borderWidth: 1,
                borderColor: '#A7F3D0',
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 10,
                marginTop: 10,
                width: '100%',
              }}
            >
              <CheckCircle2 size={14} color="#059669" />
              <Text
                numberOfLines={1}
                style={{
                  color: '#065F46',
                  fontSize: 11,
                  fontFamily: 'SpaceGrotesk_600SemiBold',
                  marginLeft: 6,
                  flex: 1,
                }}
              >
                QR Fiscal validado: {lastScannedData}
              </Text>
            </View>
          )}

          {/* Dica do Método */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: '#FFFFFF',
              borderWidth: 1,
              borderColor: '#E2E8F0',
              paddingHorizontal: 14,
              paddingVertical: 10,
              borderRadius: 14,
              marginTop: 10,
              width: '100%',
            }}
          >
            {activeMode === 'qr' ? (
              <>
                <Zap size={16} color="#059669" />
                <Text
                  style={{
                    color: '#475569',
                    fontSize: 11,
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
                    Leitura Estrita NFC-e:
                  </Text>{' '}
                  Se a SEFAZ pedir CAPTCHA ou for nota SAT, o app avisa para você fotografar os itens.
                </Text>
              </>
            ) : (
              <>
                <Sparkles size={16} color="#7C3AED" />
                <Text
                  style={{
                    color: '#475569',
                    fontSize: 11,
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
                    Extração Real Gemini:
                  </Text>{' '}
                  Lê exclusivamente os produtos e preços impressos na foto do seu cupom.
                </Text>
              </>
            )}
          </View>
        </View>

        {/* Botões de Ação para cada Modo */}
        <View style={{ gap: 10, marginTop: 12 }}>
          {activeMode === 'qr' ? (
            <View style={{ gap: 8 }}>
              {!showLiveCamera && (
                <TouchableOpacity
                  activeOpacity={0.8}
                  disabled={isProcessing}
                  onPress={handleEnableCamera}
                  style={{
                    backgroundColor: '#059669',
                    paddingVertical: 14,
                    paddingHorizontal: 16,
                    borderRadius: 16,
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexDirection: 'row',
                  }}
                >
                  <CameraIcon size={18} color="#FFFFFF" />
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    style={{
                      color: '#FFFFFF',
                      fontSize: 15,
                      fontFamily: 'SpaceGrotesk_700Bold',
                      marginLeft: 8,
                    }}
                  >
                    Abrir Leitor de QR Code na Câmera
                  </Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                testID="btn-simulate-nfce"
                activeOpacity={0.8}
                disabled={isProcessing}
                onPress={() => handleScanNfceQr(undefined, true)}
                style={{
                  backgroundColor: '#F8FAFC',
                  borderWidth: 1,
                  borderColor: '#CBD5E1',
                  paddingVertical: 12,
                  paddingHorizontal: 16,
                  borderRadius: 16,
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                }}
              >
                <QrCode size={16} color="#475569" />
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={{
                    color: '#475569',
                    fontSize: 13,
                    fontFamily: 'SpaceGrotesk_700Bold',
                    marginLeft: 8,
                  }}
                >
                  Carregar Nota de Demonstração (Teste)
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={{ gap: 10 }}>
              <TouchableOpacity
                testID="btn-capture-photo"
                activeOpacity={0.8}
                disabled={isProcessing}
                onPress={handleCapturePhotoWithCamera}
                style={{
                  backgroundColor: '#059669',
                  paddingVertical: 14,
                  paddingHorizontal: 16,
                  borderRadius: 16,
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                }}
              >
                <CameraIcon size={18} color="#FFFFFF" />
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={{
                    color: '#FFFFFF',
                    fontSize: 15,
                    fontFamily: 'SpaceGrotesk_700Bold',
                    marginLeft: 8,
                  }}
                >
                  Tirar Foto do Cupom
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                testID="btn-pick-gallery"
                activeOpacity={0.8}
                disabled={isProcessing}
                onPress={handlePickFromGallery}
                style={{
                  backgroundColor: '#FFFFFF',
                  borderWidth: 1,
                  borderColor: '#E2E8F0',
                  paddingVertical: 12,
                  paddingHorizontal: 16,
                  borderRadius: 16,
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                }}
              >
                <ImageIcon size={17} color="#475569" />
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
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
              fontSize: 11,
              fontFamily: 'SpaceGrotesk_400Regular',
              textAlign: 'center',
            }}
          >
            Nenhum dado fictício é misturado às suas leituras reais de câmera.
          </Text>
        </View>
      </ScrollView>

      {/* Modal para Configurar a Chave da API Gemini Direto no Aparelho */}
      <Modal
        visible={apiKeyModalOpen}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setApiKeyModalOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{
            flex: 1,
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
            justifyContent: 'center',
            paddingHorizontal: 20,
          }}
        >
          <View
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 24,
              padding: 20,
              borderWidth: 1,
              borderColor: '#E2E8F0',
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 12,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <KeyRound size={20} color="#7C3AED" />
                <Text
                  style={{
                    color: '#0F172A',
                    fontSize: 17,
                    fontFamily: 'SpaceGrotesk_700Bold',
                    marginLeft: 8,
                  }}
                >
                  Chave da API Gemini
                </Text>
              </View>
              <TouchableOpacity onPress={() => setApiKeyModalOpen(false)}>
                <X size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <Text
              style={{
                color: '#475569',
                fontSize: 12,
                fontFamily: 'SpaceGrotesk_400Regular',
                lineHeight: 18,
                marginBottom: 12,
              }}
            >
              Para ler fotos reais de cupons fiscais com o Gemini 2.5 Flash Vision, cole abaixo sua chave gratuita do{' '}
              <Text style={{ fontFamily: 'SpaceGrotesk_700Bold', color: '#0F172A' }}>
                Google AI Studio (começa com AIza...)
              </Text>
              . Ela ficará salva com segurança apenas no seu aparelho.
            </Text>

            <TextInput
              value={apiKeyInput}
              onChangeText={setApiKeyInput}
              placeholder="Ex: AIzaSyB..."
              placeholderTextColor="#94A3B8"
              autoCapitalize="none"
              autoCorrect={false}
              style={{
                backgroundColor: '#F8FAFC',
                borderWidth: 1,
                borderColor: '#CBD5E1',
                borderRadius: 12,
                paddingHorizontal: 14,
                paddingVertical: 12,
                fontSize: 14,
                fontFamily: 'SpaceGrotesk_500Medium',
                color: '#0F172A',
                marginBottom: 16,
              }}
            />

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleSaveApiKey}
              style={{
                backgroundColor: '#7C3AED',
                paddingVertical: 14,
                borderRadius: 14,
                alignItems: 'center',
              }}
            >
              <Text
                style={{
                  color: '#FFFFFF',
                  fontSize: 15,
                  fontFamily: 'SpaceGrotesk_700Bold',
                }}
              >
                Salvar Chave no Aparelho
              </Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}
