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
  Linking,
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
  ExternalLink,
  ClipboardPaste,
  ShieldCheck,
  Calendar,
} from 'lucide-react-native';
import { useRouter } from 'expo-router';
import {
  useShoppingStore,
  AVAILABLE_TARGET_MONTHS,
} from '../../src/store/shoppingStore';
import {
  parseNfceQrCode,
  validateReceiptQrCode,
  parseSefazHtml,
  parseSefazPlainText,
  DEMO_SAMPLE_KEY,
  ScannedInvoiceResult,
} from '../../src/services/nfceParser';
import {
  parseInvoicePhotoWithGemini,
  parseSefazContentWithGemini,
  takeCupomPhoto,
  pickCupomFromGallery,
  getEffectiveGeminiApiKey,
  saveCustomGeminiApiKey,
  testGeminiApiKeyConnection,
} from '../../src/services/geminiOcrService';
import {
  triggerSuccessHaptic,
  triggerSelectionHaptic,
} from '../../src/utils/haptics';
import {
  PUBLIC_NFC_TEST_QR_URL,
  PUBLIC_NFC_TEST_ACCESS_KEY,
  PUBLIC_NFC_TEST_SEFAZ_TEXT,
  PUBLIC_NFC_JPEG_BASE64,
} from '../../src/services/publicNfcTestAsset';

type ScanMode = 'qr' | 'photo';

export default function ScannerScreen() {
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const { targetScanMonthId, setTargetScanMonthId } = useShoppingStore();

  const [activeMode, setActiveMode] = useState<ScanMode>('qr');
  const [isCameraActive, setIsCameraActive] = useState<boolean>(true);
  const [isCameraReady, setIsCameraReady] = useState<boolean>(false);
  const [torchOn, setTorchOn] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [lastScannedData, setLastScannedData] = useState<string | null>(null);
  const [qrWarningMessage, setQrWarningMessage] = useState<string | null>(null);
  const [cameraMountError, setCameraMountError] = useState<string | null>(null);

  // Modal de Configuração e Teste da Chave Gemini IA
  const [apiKeyModalOpen, setApiKeyModalOpen] = useState<boolean>(false);
  const [apiKeyInput, setApiKeyInput] = useState<string>('');
  const [hasValidGeminiKey, setHasValidGeminiKey] = useState<boolean>(false);
  const [isTestingKey, setIsTestingKey] = useState<boolean>(false);
  const [keyTestFeedback, setKeyTestFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  // Modal para Resolver CAPTCHA da SEFAZ (Abre SEFAZ + Extrai Texto Colado)
  const [captchaModalOpen, setCaptchaModalOpen] = useState<boolean>(false);
  const [pendingCaptchaScan, setPendingCaptchaScan] =
    useState<ScannedInvoiceResult | null>(null);
  const [pastedSefazText, setPastedSefazText] = useState<string>('');
  const [isExtractingPasted, setIsExtractingPasted] = useState<boolean>(false);

  const cameraRef = useRef<CameraView | null>(null);
  const scanLockRef = useRef<boolean>(false);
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

  const handleSaveAndTestApiKey = async () => {
    const trimmed = apiKeyInput.trim();
    await saveCustomGeminiApiKey(trimmed);
    setHasValidGeminiKey(
      trimmed.startsWith('AIza') || trimmed.startsWith('AQ.')
    );

    if (!trimmed) {
      setKeyTestFeedback({
        ok: false,
        message: 'Chave removida.',
      });
      return;
    }

    setIsTestingKey(true);
    setKeyTestFeedback(null);
    const testRes = await testGeminiApiKeyConnection(trimmed);
    setIsTestingKey(false);
    setKeyTestFeedback(testRes);

    if (testRes.ok) {
      triggerSuccessHaptic();
    }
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

  const handleOpenSefazInBrowser = async (url?: string) => {
    const targetUrl =
      url ||
      pendingCaptchaScan?.sefazUrl ||
      (lastScannedData && /^https?:\/\//i.test(lastScannedData)
        ? lastScannedData
        : 'https://www.nfe.fazenda.gov.br');
    try {
      await Linking.openURL(targetUrl);
    } catch {
      Alert.alert(
        'Erro ao Abrir Link',
        `Não foi possível abrir o navegador automaticamente. Acesse: ${targetUrl}`
      );
    }
  };

  const handleExtractFromPastedSefaz = async () => {
    const raw = pastedSefazText.trim();
    if (raw.length < 15) {
      Alert.alert(
        'Texto Vazio',
        'Abra a nota na SEFAZ, resolva o CAPTCHA, copie todo o texto da nota exibida e cole no campo acima.'
      );
      return;
    }

    setIsExtractingPasted(true);
    try {
      // 1. Tenta extração local determinística (instantânea, 100% offline, funciona com texto copiado da SEFAZ)
      const localHtmlParsed = parseSefazHtml(raw);
      const localPlainParsed =
        localHtmlParsed.items.length > 0
          ? localHtmlParsed
          : parseSefazPlainText(raw);

      if (localPlainParsed.items.length > 0) {
        const sumItems = localPlainParsed.items.reduce(
          (acc, i) => acc + i.totalPrice,
          0
        );
        const finalResult: ScannedInvoiceResult = {
          storeName:
            localPlainParsed.storeName ||
            pendingCaptchaScan?.storeName ||
            'Supermercado NFC-e SEFAZ',
          date:
            (localPlainParsed as any).date ||
            pendingCaptchaScan?.date ||
            new Date().toISOString().split('T')[0],
          totalAmount:
            localPlainParsed.totalAmount || Math.round(sumItems * 100) / 100,
          accessKey:
            pendingCaptchaScan?.accessKey ||
            (localPlainParsed as any).accessKey,
          ufSigla: pendingCaptchaScan?.ufSigla,
          cnpjFormatted: pendingCaptchaScan?.cnpjFormatted,
          origin: 'qr_nfce',
          items: localPlainParsed.items,
        };

        setIsExtractingPasted(false);
        setCaptchaModalOpen(false);
        setPastedSefazText('');
        triggerSuccessHaptic();
        router.push({
          pathname: '/scan-review',
          params: {
            data: JSON.stringify({
              ...finalResult,
              targetMonthId: targetScanMonthId,
            }),
          },
        });
        return;
      }

      // 2. Fallback com IA caso o texto copiado esteja em um formato livre/diferente
      const aiResult = await parseSefazContentWithGemini(
        raw,
        pendingCaptchaScan?.accessKey
      );
      setIsExtractingPasted(false);
      setCaptchaModalOpen(false);
      setPastedSefazText('');
      triggerSuccessHaptic();
      router.push({
        pathname: '/scan-review',
        params: {
          data: JSON.stringify({
            ...aiResult,
            targetMonthId: targetScanMonthId,
          }),
        },
      });
    } catch (err: any) {
      setIsExtractingPasted(false);
      Alert.alert(
        'Não Foi Possível Extrair',
        err?.message ||
          'Certifique-se de copiar a parte da página da SEFAZ onde aparecem os nomes dos produtos, quantidades e valores.'
      );
    }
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

        // Se a SEFAZ pediu CAPTCHA ou se for nota SAT sem URL pública, abre o Modal de Resolução de CAPTCHA / Alternativa
        if (result.requiresPhotoFallback && !isSimulation) {
          triggerSelectionHaptic();
          setPendingCaptchaScan(result);
          setCaptchaModalOpen(true);
          return;
        }

        triggerSuccessHaptic();
        router.push({
          pathname: '/scan-review',
          params: {
            data: JSON.stringify({
              ...result,
              targetMonthId: targetScanMonthId,
            }),
          },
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
    [router, targetScanMonthId]
  );

  const handleBarcodeScanned = useCallback(
    (scanningResult: BarcodeScanningResult) => {
      if (scanLockRef.current || isProcessing || activeMode !== 'qr') {
        return;
      }

      if (
        scanningResult.type &&
        !String(scanningResult.type).toLowerCase().includes('qr') &&
        scanningResult.type !== '256'
      ) {
        return;
      }

      const scannedText = scanningResult?.data?.trim();
      if (!scannedText) return;

      const validation = validateReceiptQrCode(scannedText);
      if (!validation.valid) {
        setQrWarningMessage(
          validation.reason ||
            'QR Code ignorado: aponte para o QR Code da Nota Fiscal (NFC-e/SAT).'
        );
        return;
      }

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
        params: {
          data: JSON.stringify({
            ...result,
            targetMonthId: targetScanMonthId,
          }),
        },
      });
    } catch (err: any) {
      setIsProcessing(false);
      if (
        err?.code === 'MISSING_API_KEY' ||
        err?.code === 'INVALID_API_KEY'
      ) {
        Alert.alert('Configurar Chave Gemini IA', err.message, [
          {
            text: 'Configurar Chave Agora',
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
        params: {
          data: JSON.stringify({
            ...result,
            targetMonthId: targetScanMonthId,
          }),
        },
      });
    } catch (err: any) {
      setIsProcessing(false);
      if (
        err?.code === 'MISSING_API_KEY' ||
        err?.code === 'INVALID_API_KEY'
      ) {
        Alert.alert('Configurar Chave Gemini IA', err.message, [
          {
            text: 'Configurar Chave Agora',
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

  /**
   * Valida a imagem real public/nfc.jpeg (Supermercados BH - ES) via Gemini Vision no Simulador
   * sem precisar gerar APK ou apontar câmera física.
   */
  const handleTestPublicNfcAi = async (mergeWithSefazQr = false) => {
    try {
      if (captchaModalOpen) {
        setCaptchaModalOpen(false);
      }
      setIsProcessing(true);
      setStatusMessage(
        'Enviando public/nfc.jpeg (Supermercados BH - ES) ao Gemini 3.5 Flash...'
      );

      const result = await parseInvoicePhotoWithGemini(PUBLIC_NFC_JPEG_BASE64, {
        allowDemoFallback: false,
      });

      const finalResult: ScannedInvoiceResult = mergeWithSefazQr
        ? {
            ...result,
            accessKey: result.accessKey || PUBLIC_NFC_TEST_ACCESS_KEY,
            ufSigla: pendingCaptchaScan?.ufSigla || 'ES',
            cnpjFormatted:
              pendingCaptchaScan?.cnpjFormatted || '04.641.376/0307-10',
            origin: 'qr_nfce',
            targetMonthId: targetScanMonthId,
          }
        : {
            ...result,
            targetMonthId: targetScanMonthId,
          };

      triggerSuccessHaptic();
      setIsProcessing(false);

      router.push({
        pathname: '/scan-review',
        params: { data: JSON.stringify(finalResult) },
      });
    } catch (err: any) {
      setIsProcessing(false);
      if (
        err?.code === 'MISSING_API_KEY' ||
        err?.code === 'INVALID_API_KEY'
      ) {
        Alert.alert('Configurar Chave Gemini IA', err.message, [
          {
            text: 'Configurar Chave Agora',
            onPress: () => setApiKeyModalOpen(true),
          },
          { text: 'Depois', style: 'cancel' },
        ]);
        return;
      }

      Alert.alert(
        'Falha ao Ler public/nfc.jpeg com IA',
        err?.message || 'Erro ao comunicar com o Gemini Vision.'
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
          <TouchableOpacity
            testID="btn-open-api-key-modal"
            activeOpacity={0.7}
            onPress={() => {
              setKeyTestFeedback(null);
              setApiKeyModalOpen(true);
            }}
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

        {/* Seletor do Mês de Destino da Nota Fiscal */}
        <View
          testID="scanner-month-selector"
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 16,
            paddingVertical: 10,
            paddingHorizontal: 12,
            borderWidth: 1,
            borderColor: '#E2E8F0',
            marginBottom: 10,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 7,
              gap: 6,
            }}
          >
            <View
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
            >
              <Calendar size={14} color="#059669" />
              <Text
                style={{
                  color: '#0F172A',
                  fontSize: 12,
                  fontFamily: 'SpaceGrotesk_700Bold',
                }}
              >
                Mês para subir a nota:
              </Text>
            </View>
            <Text
              style={{
                color: '#059669',
                fontSize: 11,
                fontFamily: 'SpaceGrotesk_700Bold',
              }}
            >
              {AVAILABLE_TARGET_MONTHS.find((m) => m.id === targetScanMonthId)
                ?.label || 'Novembro / 2026'}
            </Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 6 }}
          >
            {AVAILABLE_TARGET_MONTHS.map((m) => {
              const isSelected = m.id === targetScanMonthId;
              return (
                <TouchableOpacity
                  key={m.id}
                  testID={`scanner-month-${m.id}`}
                  activeOpacity={0.75}
                  onPress={() => {
                    triggerSelectionHaptic();
                    setTargetScanMonthId(m.id);
                  }}
                  style={{
                    paddingHorizontal: 11,
                    paddingVertical: 6,
                    borderRadius: 10,
                    backgroundColor: isSelected ? '#059669' : '#F1F5F9',
                    borderWidth: 1,
                    borderColor: isSelected ? '#047857' : '#E2E8F0',
                  }}
                >
                  <Text
                    style={{
                      color: isSelected ? '#FFFFFF' : '#334155',
                      fontSize: 11,
                      fontFamily: 'SpaceGrotesk_700Bold',
                    }}
                  >
                    {m.shortLabel}/{String(m.year).slice(-2)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Visor da Câmera Real */}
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
              height: 240,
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
                      width: activeMode === 'qr' ? 155 : 220,
                      height: activeMode === 'qr' ? 155 : 165,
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
              <View style={{ alignItems: 'center', paddingHorizontal: 20 }}>
                {activeMode === 'qr' ? (
                  <QrCode size={48} color="#059669" />
                ) : (
                  <CameraIcon size={46} color="#7C3AED" />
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
                    ? 'Lê o QR Code fiscal da SEFAZ (com suporte a resolução de CAPTCHA)'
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
                    Suporte a CAPTCHA SEFAZ:
                  </Text>{' '}
                  Se a SEFAZ pedir CAPTCHA, você pode abrir a nota no navegador e colar os itens aqui em 1 toque!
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
        <View style={{ gap: 8, marginTop: 12 }}>
          {activeMode === 'qr' ? (
            <View style={{ gap: 8 }}>
              {/* Botão Principal de Validação no Simulador com a Nota Real public/nfc.jpeg */}
              <TouchableOpacity
                testID="btn-test-public-nfc-sefaz"
                activeOpacity={0.8}
                disabled={isProcessing}
                onPress={() => handleScanNfceQr(PUBLIC_NFC_TEST_QR_URL, false)}
                style={{
                  backgroundColor: '#059669',
                  paddingVertical: 13,
                  paddingHorizontal: 14,
                  borderRadius: 14,
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                }}
              >
                <QrCode size={17} color="#FFFFFF" />
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={{
                    color: '#FFFFFF',
                    fontSize: 13,
                    fontFamily: 'SpaceGrotesk_700Bold',
                    marginLeft: 8,
                  }}
                >
                  Testar QR SEFAZ de public/nfc.jpeg (BH - ES)
                </Text>
              </TouchableOpacity>

              {/* Botão para abrir o Resolvedor de CAPTCHA / Colar Nota SEFAZ */}
              <TouchableOpacity
                testID="btn-open-captcha-modal"
                activeOpacity={0.8}
                disabled={isProcessing}
                onPress={() => setCaptchaModalOpen(true)}
                style={{
                  backgroundColor: '#ECFDF5',
                  borderWidth: 1,
                  borderColor: '#059669',
                  paddingVertical: 12,
                  paddingHorizontal: 14,
                  borderRadius: 14,
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                }}
              >
                <ShieldCheck size={17} color="#059669" />
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={{
                    color: '#047857',
                    fontSize: 13,
                    fontFamily: 'SpaceGrotesk_700Bold',
                    marginLeft: 8,
                  }}
                >
                  SEFAZ pediu CAPTCHA? Abrir & Colar Nota
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                testID="btn-simulate-nfce"
                activeOpacity={0.8}
                disabled={isProcessing}
                onPress={() => handleScanNfceQr(undefined, true)}
                style={{
                  backgroundColor: '#F8FAFC',
                  borderWidth: 1,
                  borderColor: '#CBD5E1',
                  paddingVertical: 10,
                  paddingHorizontal: 14,
                  borderRadius: 14,
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                }}
              >
                <QrCode size={15} color="#475569" />
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={{
                    color: '#475569',
                    fontSize: 12,
                    fontFamily: 'SpaceGrotesk_700Bold',
                    marginLeft: 6,
                  }}
                >
                  Carregar Nota de Demonstração (Teste)
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={{ gap: 8 }}>
              <TouchableOpacity
                testID="btn-test-public-nfc-ai"
                activeOpacity={0.8}
                disabled={isProcessing}
                onPress={() => handleTestPublicNfcAi(false)}
                style={{
                  backgroundColor: '#7C3AED',
                  paddingVertical: 14,
                  paddingHorizontal: 16,
                  borderRadius: 16,
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                }}
              >
                <Sparkles size={18} color="#FFFFFF" />
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={{
                    color: '#FFFFFF',
                    fontSize: 14,
                    fontFamily: 'SpaceGrotesk_700Bold',
                    marginLeft: 8,
                  }}
                >
                  Testar Foto IA com public/nfc.jpeg (Gemini Real)
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                testID="btn-capture-photo"
                activeOpacity={0.8}
                disabled={isProcessing}
                onPress={handleCapturePhotoWithCamera}
                style={{
                  backgroundColor: '#059669',
                  paddingVertical: 13,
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
                    fontSize: 14,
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
                  paddingVertical: 11,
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
                    fontSize: 13,
                    fontFamily: 'SpaceGrotesk_700Bold',
                    marginLeft: 8,
                  }}
                >
                  Escolher Foto da Galeria
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>

      {/* ================= MODAL 1: RESOLVER CAPTCHA DA SEFAZ E EXTRAIR ITENS ================= */}
      <Modal
        visible={captchaModalOpen}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setCaptchaModalOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{
            flex: 1,
            backgroundColor: 'rgba(15, 23, 42, 0.6)',
            justifyContent: 'flex-end',
          }}
        >
          <View
            style={{
              backgroundColor: '#FFFFFF',
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              padding: 20,
              maxHeight: '90%',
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
              <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                <ShieldCheck size={20} color="#059669" />
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={{
                    color: '#0F172A',
                    fontSize: 17,
                    fontFamily: 'SpaceGrotesk_700Bold',
                    marginLeft: 8,
                    flex: 1,
                  }}
                >
                  Resolver CAPTCHA da SEFAZ
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setCaptchaModalOpen(false)}
                style={{ padding: 4 }}
              >
                <X size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {pendingCaptchaScan?.accessKey && (
                <View
                  style={{
                    backgroundColor: '#ECFDF5',
                    borderWidth: 1,
                    borderColor: '#A7F3D0',
                    borderRadius: 12,
                    padding: 10,
                    marginBottom: 12,
                  }}
                >
                  <Text
                    style={{
                      color: '#065F46',
                      fontSize: 12,
                      fontFamily: 'SpaceGrotesk_700Bold',
                    }}
                  >
                    Nota Identificada: {pendingCaptchaScan.ufSigla || 'BR'} • CNPJ{' '}
                    {pendingCaptchaScan.cnpjFormatted || 'Validado'}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={{
                      color: '#047857',
                      fontSize: 11,
                      fontFamily: 'SpaceGrotesk_500Medium',
                      marginTop: 2,
                    }}
                  >
                    Chave: {pendingCaptchaScan.accessKey}
                  </Text>
                </View>
              )}

              <Text
                style={{
                  color: '#475569',
                  fontSize: 12,
                  fontFamily: 'SpaceGrotesk_400Regular',
                  lineHeight: 18,
                  marginBottom: 12,
                }}
              >
                Quando o site da SEFAZ exige confirmação de CAPTCHA anti-robô (Cloudflare Turnstile / reCAPTCHA), siga estes passos:
              </Text>

              {/* Passo 1: Abrir página oficial da SEFAZ no navegador */}
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => handleOpenSefazInBrowser()}
                style={{
                  backgroundColor: '#0F172A',
                  paddingVertical: 13,
                  paddingHorizontal: 14,
                  borderRadius: 14,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 12,
                }}
              >
                <ExternalLink size={17} color="#FFFFFF" />
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={{
                    color: '#FFFFFF',
                    fontSize: 13,
                    fontFamily: 'SpaceGrotesk_700Bold',
                    marginLeft: 8,
                  }}
                >
                  1. Abrir Nota na SEFAZ (Marcar CAPTCHA e Copiar)
                </Text>
              </TouchableOpacity>

              {/* Passo 2: Colar texto copiado da nota */}
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 6,
                }}
              >
                <Text
                  style={{
                    color: '#0F172A',
                    fontSize: 12,
                    fontFamily: 'SpaceGrotesk_700Bold',
                    flex: 1,
                  }}
                >
                  2. Cole o texto copiado da nota SEFAZ:
                </Text>

                <TouchableOpacity
                  testID="btn-fill-sefaz-captcha-text"
                  activeOpacity={0.8}
                  onPress={() => {
                    triggerSelectionHaptic();
                    setPastedSefazText(PUBLIC_NFC_TEST_SEFAZ_TEXT);
                  }}
                  style={{
                    backgroundColor: '#ECFDF5',
                    borderWidth: 1,
                    borderColor: '#A7F3D0',
                    paddingHorizontal: 8,
                    paddingVertical: 4,
                    borderRadius: 8,
                  }}
                >
                  <Text
                    style={{
                      color: '#047857',
                      fontSize: 11,
                      fontFamily: 'SpaceGrotesk_700Bold',
                    }}
                  >
                    Preencher c/ public/nfc.jpeg
                  </Text>
                </TouchableOpacity>
              </View>

              <TextInput
                value={pastedSefazText}
                onChangeText={setPastedSefazText}
                placeholder="Ex: CHANT M AMEL 1L (Código: 7896096007688) Qtde.: 1 UN: TP Vl. Unit.: 25,98 Vl. Total 25,98..."
                placeholderTextColor="#94A3B8"
                multiline
                numberOfLines={5}
                style={{
                  backgroundColor: '#F8FAFC',
                  borderWidth: 1,
                  borderColor: '#CBD5E1',
                  borderRadius: 14,
                  padding: 12,
                  minHeight: 100,
                  textAlignVertical: 'top',
                  fontSize: 12,
                  fontFamily: 'SpaceGrotesk_400Regular',
                  color: '#0F172A',
                  marginBottom: 10,
                }}
              />

              <TouchableOpacity
                activeOpacity={0.8}
                disabled={isExtractingPasted}
                onPress={handleExtractFromPastedSefaz}
                style={{
                  backgroundColor: '#059669',
                  paddingVertical: 14,
                  borderRadius: 14,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 10,
                }}
              >
                {isExtractingPasted ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <ClipboardPaste size={17} color="#FFFFFF" />
                    <Text
                      style={{
                        color: '#FFFFFF',
                        fontSize: 14,
                        fontFamily: 'SpaceGrotesk_700Bold',
                        marginLeft: 8,
                      }}
                    >
                      Extrair Produtos do Texto da SEFAZ
                    </Text>
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                testID="btn-solve-captcha-with-ai"
                activeOpacity={0.8}
                onPress={() => handleTestPublicNfcAi(true)}
                style={{
                  backgroundColor: '#F3E8FF',
                  borderWidth: 1,
                  borderColor: '#DDD6FE',
                  paddingVertical: 12,
                  borderRadius: 14,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Sparkles size={16} color="#7C3AED" />
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={{
                    color: '#6D28D9',
                    fontSize: 13,
                    fontFamily: 'SpaceGrotesk_700Bold',
                    marginLeft: 8,
                  }}
                >
                  Ou Resolver Lendo public/nfc.jpeg com Gemini IA
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ================= MODAL 2: CONFIGURAR E TESTAR CHAVE DA API GEMINI ================= */}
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
              Cole abaixo sua chave gratuita do{' '}
              <Text style={{ fontFamily: 'SpaceGrotesk_700Bold', color: '#0F172A' }}>
                Google AI Studio (aistudio.google.com — começa com AIza...)
              </Text>{' '}
              ou Vertex AI (`AQ...`). O app descobre automaticamente o modelo disponível na sua conta para evitar erro 404.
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
                fontSize: 13,
                fontFamily: 'SpaceGrotesk_500Medium',
                color: '#0F172A',
                marginBottom: 12,
              }}
            />

            {keyTestFeedback && (
              <View
                style={{
                  backgroundColor: keyTestFeedback.ok ? '#ECFDF5' : '#FEF2F2',
                  borderWidth: 1,
                  borderColor: keyTestFeedback.ok ? '#A7F3D0' : '#FECACA',
                  borderRadius: 12,
                  padding: 10,
                  marginBottom: 12,
                }}
              >
                <Text
                  style={{
                    color: keyTestFeedback.ok ? '#065F46' : '#991B1B',
                    fontSize: 12,
                    fontFamily: 'SpaceGrotesk_600SemiBold',
                  }}
                >
                  {keyTestFeedback.message}
                </Text>
              </View>
            )}

            <TouchableOpacity
              activeOpacity={0.8}
              disabled={isTestingKey}
              onPress={handleSaveAndTestApiKey}
              style={{
                backgroundColor: '#7C3AED',
                paddingVertical: 14,
                borderRadius: 14,
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row',
              }}
            >
              {isTestingKey ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text
                  style={{
                    color: '#FFFFFF',
                    fontSize: 14,
                    fontFamily: 'SpaceGrotesk_700Bold',
                  }}
                >
                  Salvar e Testar Conexão da Chave
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}
