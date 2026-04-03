import type { Message, MessageResponse, ShortenPayload, UserCredentials } from '../lib/types';
import { storage } from '../lib/storage';
import { shortenUrl, verifyCredentials } from '../lib/api';

// Écouter les messages
chrome.runtime.onMessage.addListener(
  (message: Message, _sender, sendResponse: (response: MessageResponse) => void) => {
    handleMessage(message)
      .then(sendResponse)
      .catch((error) => {
        console.error('Erreur dans le service worker:', error);
        sendResponse({
          success: false,
          error: error instanceof Error ? error.message : 'Erreur interne',
        });
      });
    
    // Retourner true pour indiquer une réponse asynchrone
    return true;
  }
);

async function handleMessage(message: Message): Promise<MessageResponse> {
  switch (message.type) {
    case 'GET_CURRENT_TAB_URL':
      return handleGetCurrentTabUrl();
    
    case 'SHORTEN_URL':
      return handleShortenUrl();
    
    case 'SHORTEN_URL_CUSTOM':
      return handleShortenUrlCustom(message.payload as ShortenPayload);
    
    case 'CHECK_CREDENTIALS':
      return handleCheckCredentials();
    
    case 'SAVE_CREDENTIALS':
      return handleSaveCredentials(message.payload as UserCredentials);
    
    case 'GET_CREDENTIALS':
      return handleGetCredentials();
    
    case 'CLEAR_CREDENTIALS':
      return handleClearCredentials();
    
    default:
      return {
        success: false,
        error: 'Type de message inconnu',
      };
  }
}

async function handleGetCurrentTabUrl(): Promise<MessageResponse<string>> {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    if (!tab?.url) {
      return {
        success: false,
        error: 'Impossible de récupérer l\'URL de l\'onglet',
      };
    }

    // Vérifier que c'est une URL valide (pas chrome://, etc.)
    if (!tab.url.startsWith('http://') && !tab.url.startsWith('https://')) {
      return {
        success: false,
        error: 'Cette page ne peut pas être raccourcie',
      };
    }

    return {
      success: true,
      data: tab.url,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erreur inconnue',
    };
  }
}

async function handleShortenUrl(): Promise<MessageResponse<string>> {
  try {
    // Récupérer l'URL de l'onglet actif
    const urlResponse = await handleGetCurrentTabUrl();
    if (!urlResponse.success || !urlResponse.data) {
      return urlResponse as MessageResponse<string>;
    }

    // Récupérer les credentials
    const credentials = await storage.getCredentials();
    if (!credentials) {
      return {
        success: false,
        error: 'Veuillez configurer vos identifiants TinyCC',
      };
    }

    // Raccourcir l'URL
    const result = await shortenUrl(urlResponse.data, credentials);
    
    if (!result.success) {
      return {
        success: false,
        error: result.error || 'Erreur lors du raccourcissement',
      };
    }

    // Ajouter à l'historique
    await storage.addToHistory({
      longUrl: urlResponse.data,
      shortUrl: result.shortUrl!,
    });

    return {
      success: true,
      data: result.shortUrl,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erreur inconnue',
    };
  }
}

async function handleShortenUrlCustom(payload: ShortenPayload): Promise<MessageResponse<string>> {
  try {
    // Récupérer l'URL de l'onglet actif
    const urlResponse = await handleGetCurrentTabUrl();
    if (!urlResponse.success || !urlResponse.data) {
      return urlResponse as MessageResponse<string>;
    }

    // Récupérer les credentials
    const credentials = await storage.getCredentials();
    if (!credentials) {
      return {
        success: false,
        error: 'Veuillez configurer vos identifiants TinyCC',
      };
    }

    // Valider l'alias personnalisé
    if (!payload.customAlias || payload.customAlias.trim().length === 0) {
      return {
        success: false,
        error: 'L\'alias personnalisé est requis',
      };
    }

    const cleanAlias = payload.customAlias.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '');
    
    if (cleanAlias.length < 3) {
      return {
        success: false,
        error: 'L\'alias doit contenir au moins 3 caractères',
      };
    }

    if (cleanAlias.length > 30) {
      return {
        success: false,
        error: 'L\'alias ne peut pas dépasser 30 caractères',
      };
    }

    // Raccourcir l'URL avec l'alias personnalisé
    const result = await shortenUrl(urlResponse.data, credentials, cleanAlias);
    
    if (!result.success) {
      return {
        success: false,
        error: result.error || 'Erreur lors du raccourcissement',
      };
    }

    // Ajouter à l'historique
    await storage.addToHistory({
      longUrl: urlResponse.data,
      shortUrl: result.shortUrl!,
      customAlias: cleanAlias,
    });

    return {
      success: true,
      data: result.shortUrl,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erreur inconnue',
    };
  }
}

async function handleCheckCredentials(): Promise<MessageResponse<boolean>> {
  try {
    const hasCredentials = await storage.hasCredentials();
    return {
      success: true,
      data: hasCredentials,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erreur inconnue',
    };
  }
}

async function handleSaveCredentials(credentials: UserCredentials): Promise<MessageResponse<void>> {
  try {
    // Valider les credentials
    if (!credentials.username || !credentials.apiKey) {
      return {
        success: false,
        error: 'Nom d\'utilisateur et clé API requis',
      };
    }

    // Vérifier les credentials avec l'API
    const isValid = await verifyCredentials(credentials);
    
    if (!isValid) {
      return {
        success: false,
        error: 'Identifiants invalides',
      };
    }

    // Sauvegarder
    const saved = await storage.saveCredentials(credentials);
    
    if (!saved) {
      return {
        success: false,
        error: 'Erreur lors de la sauvegarde',
      };
    }

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erreur inconnue',
    };
  }
}

async function handleGetCredentials(): Promise<MessageResponse<UserCredentials>> {
  try {
    const credentials = await storage.getCredentials();
    
    if (!credentials) {
      return {
        success: false,
        error: 'Aucun identifiant configuré',
      };
    }

    return {
      success: true,
      data: credentials,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erreur inconnue',
    };
  }
}

async function handleClearCredentials(): Promise<MessageResponse<void>> {
  try {
    await storage.clearCredentials();
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erreur inconnue',
    };
  }
}

// Installation de l'extension
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('TinyCC URL Shortener installé');
  } else if (details.reason === 'update') {
    console.log('TinyCC URL Shortener mis à jour');
  }
});

export {};