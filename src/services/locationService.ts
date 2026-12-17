import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';

const USER_LOCATION_STORAGE_KEY = '@economarket:user_location_v1';

export interface UserLocationPoint {
  latitude: number;
  longitude: number;
  label: string; // Ex: "Centro • Vitória" ou "CEP 29100-000"
  source: 'gps' | 'cep';
  updatedAt: number;
}

export async function getSavedUserLocation(): Promise<UserLocationPoint | null> {
  try {
    const raw = await AsyncStorage.getItem(USER_LOCATION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UserLocationPoint;
    if (
      typeof parsed.latitude === 'number' &&
      typeof parsed.longitude === 'number'
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export async function saveUserLocation(
  location: UserLocationPoint
): Promise<void> {
  try {
    await AsyncStorage.setItem(
      USER_LOCATION_STORAGE_KEY,
      JSON.stringify(location)
    );
  } catch {
    // Ignora em ambientes sem storage persistente
  }
}

/**
 * Solicita permissão de GPS (apenas durante o uso) e retorna a coordenada real do aparelho.
 */
export async function requestDeviceLocation(): Promise<{
  location: UserLocationPoint | null;
  permissionDenied: boolean;
}> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      return { location: null, permissionDenied: true };
    }

    // Tenta última posição conhecida primeiro para resposta quase instantânea
    let pos = await Location.getLastKnownPositionAsync({
      maxAge: 1000 * 60 * 10,
      requiredAccuracy: 500,
    });

    if (!pos) {
      pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
    }

    const latitude = pos.coords.latitude;
    const longitude = pos.coords.longitude;
    let label = 'Sua localização atual (GPS)';

    try {
      const places = await Location.reverseGeocodeAsync({
        latitude,
        longitude,
      });
      if (places.length > 0) {
        const p = places[0];
        const parts = [p.district || p.subregion, p.city || p.region].filter(
          Boolean
        );
        if (parts.length > 0) {
          label = parts.join(' • ');
        }
      }
    } catch {
      // Mantém label genérico se reverse geocoding falhar offline
    }

    const result: UserLocationPoint = {
      latitude,
      longitude,
      label,
      source: 'gps',
      updatedAt: Date.now(),
    };

    await saveUserLocation(result);
    return { location: result, permissionDenied: false };
  } catch {
    return { location: null, permissionDenied: false };
  }
}

/**
 * Fallback amigável por CEP brasileiro (via BrasilAPI CEP v2 + Nominatim OSM)
 * caso o usuário prefira não liberar o GPS do celular.
 */
export async function geocodeBrazilianCep(
  rawCep: string
): Promise<UserLocationPoint | null> {
  const cleanCep = rawCep.replace(/\D/g, '');
  if (cleanCep.length !== 8) return null;

  try {
    const resp = await fetch(`https://brasilapi.com.br/api/cep/v2/${cleanCep}`);
    if (!resp.ok) return null;

    const data = (await resp.json()) as {
      cep?: string;
      city?: string;
      state?: string;
      neighborhood?: string;
      street?: string;
      location?: {
        coordinates?: {
          latitude?: string | number;
          longitude?: string | number;
        };
      };
    };

    const labelParts = [data.neighborhood, data.city].filter(Boolean);
    const formattedCep = `${cleanCep.slice(0, 5)}-${cleanCep.slice(5)}`;
    const label =
      labelParts.length > 0
        ? `${labelParts.join(' • ')} (${formattedCep})`
        : `CEP ${formattedCep}`;

    const latRaw = Number(data.location?.coordinates?.latitude);
    const lngRaw = Number(data.location?.coordinates?.longitude);

    if (Number.isFinite(latRaw) && Number.isFinite(lngRaw) && latRaw !== 0) {
      const point: UserLocationPoint = {
        latitude: latRaw,
        longitude: lngRaw,
        label,
        source: 'cep',
        updatedAt: Date.now(),
      };
      await saveUserLocation(point);
      return point;
    }

    // Fallback para OpenStreetMap Nominatim quando o CEP v2 não retornar lat/lng direto
    const query = [data.street, data.neighborhood, data.city, data.state, 'Brasil']
      .filter(Boolean)
      .join(', ');
    const nomResp = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=br&q=${encodeURIComponent(
        query || `${cleanCep}, Brasil`
      )}`,
      {
        headers: {
          'User-Agent': 'EconoMarketApp/1.0',
        },
      }
    );

    if (!nomResp.ok) return null;
    const rows = (await nomResp.json()) as Array<{ lat?: string; lon?: string }>;
    if (!Array.isArray(rows) || rows.length === 0) return null;

    const lat = Number(rows[0].lat);
    const lng = Number(rows[0].lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

    const point: UserLocationPoint = {
      latitude: lat,
      longitude: lng,
      label,
      source: 'cep',
      updatedAt: Date.now(),
    };
    await saveUserLocation(point);
    return point;
  } catch {
    return null;
  }
}
