export interface UserCredentials {
  username: string;
  apiKey: string;
}

export interface ShortenResult {
  success: boolean;
  shortUrl?: string;
  error?: string;
  errorCode?: string;
}

export interface TinyccApiResponse {
  urls?: TinyccUrlResult[];
  error?: {
    code: string;
    message: string;
  };
}

export interface TinyccUrlResult {
  longUrl: string;
  shortUrl: string;
  hash: string;
  error?: {
    code: string;
    message: string;
  };
}

export type MessageType = 
  | 'SHORTEN_URL'
  | 'SHORTEN_URL_CUSTOM'
  | 'GET_CURRENT_TAB_URL'
  | 'CHECK_CREDENTIALS'
  | 'SAVE_CREDENTIALS'
  | 'GET_CREDENTIALS'
  | 'CLEAR_CREDENTIALS';

export interface Message<T = unknown> {
  type: MessageType;
  payload?: T;
}

export interface ShortenPayload {
  url: string;
  customAlias?: string;
}

export interface MessageResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface StorageData {
  credentials?: UserCredentials;
  history?: ShortenHistoryItem[];
}

export interface ShortenHistoryItem {
  longUrl: string;
  shortUrl: string;
  createdAt: number;
  customAlias?: string;
}

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastMessage {
  id: string;
  type: ToastType;
  message: string;
  duration?: number;
}