import type { UserCredentials, ShortenResult, TinyccApiResponse } from './types';

const API_BASE_URL = 'https://tiny.cc';

function generateRandomAlias(length: number = 8): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function buildAuthHeader(credentials: UserCredentials): string {
  return `Basic ${btoa(`${credentials.username}:${credentials.apiKey}`)}`;
}

export async function shortenUrl(
  longUrl: string,
  credentials: UserCredentials,
  customAlias?: string
): Promise<ShortenResult> {
  try {
    // Valider l'URL
    try {
      new URL(longUrl);
    } catch {
      return {
        success: false,
        error: 'URL invalide',
        errorCode: 'INVALID_URL',
      };
    }

    const alias = customAlias || generateRandomAlias();
    
    // Construction de l'URL de l'API TinyCC
    // Format: https://tiny.cc/api-create.php?login=USER&apiKey=KEY&format=json&longUrl=URL&shortUrl=ALIAS
    const apiUrl = new URL(`${API_BASE_URL}/api-create.php`);
    apiUrl.searchParams.set('login', credentials.username);
    apiUrl.searchParams.set('apiKey', credentials.apiKey);
    apiUrl.searchParams.set('format', 'json');
    apiUrl.searchParams.set('longUrl', longUrl);
    apiUrl.searchParams.set('shortUrl', alias);

    const response = await fetch(apiUrl.toString(), {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      // Essayer avec l'API v3 alternative
      return await shortenUrlV3(longUrl, credentials, alias);
    }

    const data = await response.json();

    // Gérer les différents formats de réponse TinyCC
    if (data.error) {
      return {
        success: false,
        error: getErrorMessage(data.error.code || data.error),
        errorCode: data.error.code || data.error,
      };
    }

    if (data.shorturl || data.shortUrl) {
      return {
        success: true,
        shortUrl: data.shorturl || data.shortUrl,
      };
    }

    // Format alternatif de réponse
    if (data.results) {
      const result = Object.values(data.results)[0] as { shortUrl?: string; error?: string };
      if (result?.shortUrl) {
        return {
          success: true,
          shortUrl: result.shortUrl,
        };
      }
      if (result?.error) {
        return {
          success: false,
          error: getErrorMessage(result.error),
          errorCode: result.error,
        };
      }
    }

    return {
      success: false,
      error: 'Réponse inattendue du serveur',
      errorCode: 'UNEXPECTED_RESPONSE',
    };
  } catch (error) {
    console.error('Erreur lors du raccourcissement:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erreur de connexion',
      errorCode: 'NETWORK_ERROR',
    };
  }
}

async function shortenUrlV3(
  longUrl: string,
  credentials: UserCredentials,
  alias: string
): Promise<ShortenResult> {
  try {
    // API v3 format
    const apiUrl = `${API_BASE_URL}/tiny/api/3/urls/`;
    
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': buildAuthHeader(credentials),
      },
      body: JSON.stringify({
        urls: [{
          longUrl: longUrl,
          customHash: alias,
        }],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('API Error:', response.status, errorText);
      
      if (response.status === 401) {
        return {
          success: false,
          error: 'Identifiants invalides',
          errorCode: 'AUTH_ERROR',
        };
      }
      
      return {
        success: false,
        error: `Erreur serveur (${response.status})`,
        errorCode: 'SERVER_ERROR',
      };
    }

    const data: TinyccApiResponse = await response.json();

    if (data.error) {
      return {
        success: false,
        error: getErrorMessage(data.error.code),
        errorCode: data.error.code,
      };
    }

    if (data.urls && data.urls.length > 0) {
      const urlResult = data.urls[0];
      if (urlResult.error) {
        return {
          success: false,
          error: getErrorMessage(urlResult.error.code),
          errorCode: urlResult.error.code,
        };
      }
      return {
        success: true,
        shortUrl: urlResult.shortUrl,
      };
    }

    return {
      success: false,
      error: 'Réponse inattendue du serveur',
      errorCode: 'UNEXPECTED_RESPONSE',
    };
  } catch (error) {
    console.error('Erreur API v3:', error);
    throw error;
  }
}

export async function verifyCredentials(credentials: UserCredentials): Promise<boolean> {
  try {
    // Test avec une URL simple
    const testUrl = 'https://www.google.com';
    const testAlias = `test${Date.now()}`;
    
    const result = await shortenUrl(testUrl, credentials, testAlias);
    
    // Si on obtient une erreur d'authentification, les credentials sont invalides
    if (result.errorCode === 'AUTH_ERROR') {
      return false;
    }
    
    // Si succès ou autre erreur (comme alias déjà pris), les credentials sont valides
    return result.success || !['AUTH_ERROR', 'INVALID_API_KEY', 'INVALID_LOGIN'].includes(result.errorCode || '');
  } catch {
    return false;
  }
}

function getErrorMessage(code: string): string {
  const errorMessages: Record<string, string> = {
    '1': 'Échec de la requête',
    '2': 'Format de requête invalide',
    '3': 'URL longue manquante ou invalide',
    '4': 'URL personnalisée déjà prise',
    '5': 'Identifiants invalides',
    '6': 'Limite de requêtes atteinte',
    '7': 'Erreur serveur TinyCC',
    '8': 'URL bloquée',
    'AUTH_ERROR': 'Identifiants invalides',
    'INVALID_API_KEY': 'Clé API invalide',
    'INVALID_LOGIN': 'Nom d\'utilisateur invalide',
    'ALIAS_TAKEN': 'Cet alias est déjà utilisé',
    'INVALID_URL': 'URL invalide',
    'RATE_LIMIT': 'Trop de requêtes, réessayez plus tard',
    'NETWORK_ERROR': 'Erreur de connexion réseau',
    'SERVER_ERROR': 'Erreur serveur',
    'UNEXPECTED_RESPONSE': 'Réponse inattendue du serveur',
  };

  return errorMessages[code] || `Erreur inconnue (${code})`;
}

export { generateRandomAlias };