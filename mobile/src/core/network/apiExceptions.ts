export class ApiException extends Error {
  readonly statusCode?: number;
  readonly errorCode?: string;

  constructor(message: string, statusCode?: number, errorCode?: string) {
    super(message);
    this.name = 'ApiException';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
  }
}

export class NetworkException extends ApiException {
  constructor(message: string) {
    super(message, 0, 'NETWORK_ERROR');
    this.name = 'NetworkException';
  }
}

export class ApiTimeoutException extends ApiException {
  constructor(message: string) {
    super(message, 408, 'TIMEOUT');
    this.name = 'ApiTimeoutException';
  }
}

export class RateLimitException extends ApiException {
  constructor(message: string, errorCode = 'RATE_LIMIT') {
    super(message, 429, errorCode);
    this.name = 'RateLimitException';
  }
}

export class DataParsingException extends ApiException {
  constructor(message: string, statusCode?: number) {
    super(message, statusCode, 'PARSE_ERROR');
    this.name = 'DataParsingException';
  }
}
