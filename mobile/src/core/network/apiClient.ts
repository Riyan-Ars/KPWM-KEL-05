import { AppConfig } from '../config/appConfig';
import {
  ApiException,
  ApiTimeoutException,
  DataParsingException,
  NetworkException,
  RateLimitException,
} from './apiExceptions';

export interface RequestOptions {
  queryParams?: Record<string, string | number | undefined>;
  headers?: Record<string, string>;
  retries?: number;
}

export class ApiClient {
  readonly baseUrl: string;

  constructor(baseUrl?: string) {
    this.baseUrl = baseUrl ?? AppConfig.defaultBaseUrl;
  }

  async get<T = unknown>(path: string, options: RequestOptions = {}): Promise<T> {
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    const fullPath = `${this.baseUrl}${cleanPath}`;
    const origin = (globalThis as { location?: { origin?: string } }).location?.origin;
    const url = /^https?:\/\//.test(fullPath)
      ? new URL(fullPath)
      : new URL(fullPath, origin ?? 'http://localhost');

    if (options.queryParams) {
      for (const [key, val] of Object.entries(options.queryParams)) {
        if (val !== undefined) {
          url.searchParams.set(key, String(val));
        }
      }
    }

    const headers: Record<string, string> = {
      Accept: 'application/json',
      'User-Agent': 'FIREGUARD-ReactNative/1.0',
      ...options.headers,
    };

    const retries = options.retries ?? AppConfig.maxRetries;
    let attempt = 0;

    while (true) {
      attempt += 1;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), AppConfig.requestTimeoutMs);

      try {
        const response = await fetch(url.toString(), {
          method: 'GET',
          headers,
          signal: controller.signal,
        });
        clearTimeout(timeoutId);
        return (await this.processResponse(response)) as T;
      } catch (err) {
        clearTimeout(timeoutId);
        if (err instanceof ApiException) {
          throw err;
        }

        const isAbort = err instanceof Error && err.name === 'AbortError';
        if (attempt <= retries) {
          await new Promise((r) => setTimeout(r, 300 * attempt));
          continue;
        }

        if (isAbort) {
          throw new ApiTimeoutException(
            'Connection timed out. Please check your internet connection.',
          );
        }

        const message = err instanceof Error ? err.message : String(err);
        throw new NetworkException(`Cannot connect to server at ${this.baseUrl}: ${message}`);
      }
    }
  }

  private async processResponse(response: Response): Promise<unknown> {
    const text = await response.text();
    let decoded: unknown;
    try {
      decoded = JSON.parse(text);
    } catch (err) {
      throw new DataParsingException(
        `Failed to decode server response: ${err instanceof Error ? err.message : String(err)}`,
        response.status,
      );
    }

    if (response.status >= 200 && response.status < 300) {
      if (decoded && typeof decoded === 'object' && 'data' in decoded) {
        return (decoded as { data: unknown }).data;
      }
      return decoded;
    }

    let errorMessage = `Request failed with status ${response.status}`;
    let errorCode: string | undefined;

    if (decoded && typeof decoded === 'object') {
      const record = decoded as Record<string, unknown>;
      if (record.error && typeof record.error === 'object') {
        const errObj = record.error as Record<string, unknown>;
        if (typeof errObj.message === 'string') errorMessage = errObj.message;
        if (typeof errObj.code === 'string') errorCode = errObj.code;
      } else if (typeof record.message === 'string') {
        errorMessage = record.message;
      }
    }

    if (response.status === 429) {
      throw new RateLimitException(errorMessage, errorCode);
    }

    throw new ApiException(errorMessage, response.status, errorCode);
  }
}

export const apiClient = new ApiClient();
