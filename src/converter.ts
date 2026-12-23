import { RequestType, CurlOptions } from "./entity";

// Headers that curl sets itself, break a replay or are browser/proxy noise
const NOISE_HEADERS =
  /^(host|content-length|connection|keep-alive|transfer-encoding|te|trailer|upgrade|expect|accept-encoding|if-none-match|if-modified-since|priority|dnt|upgrade-insecure-requests|sec-ch-.*|sec-fetch-.*|x-forwarded-.*|x-real-ip|forwarded|via)$/i;

export class PinoRequestConverter {
  /**
   * Converts a Pino HTTP request object to a curl command
   * @param request - The Pino request object
   * @param optionsOrAnonymizedFields - Configuration options or array of field names to anonymize (deprecated)
   * @returns A curl command string
   * @example
   * ```ts
   * const curl = PinoRequestConverter.getCurl(request, { 
   *   anonymizedFields: ['password', 'token'],
   *   compressed: true 
   * });
   * ```
   */
  static getCurl(
    request: RequestType, 
    optionsOrAnonymizedFields?: CurlOptions | string[]
  ): string {
    // Validate request
    if (!request?.method || !request?.url || !request?.headers) {
      throw new Error('Invalid request object: missing required fields (method, url, headers)');
    }

    // Backwards compatibility: support array of strings as second parameter
    const options: CurlOptions = Array.isArray(optionsOrAnonymizedFields)
      ? { anonymizedFields: optionsOrAnonymizedFields }
      : optionsOrAnonymizedFields || {};

    const {
      anonymizedFields = [],
      excludeHeaders = [],
      verbose = false,
      compressed = false,
      maxTime,
      baseUrl: publicUrl
    } = options;

    // Filter and format headers
    const excluded = excludeHeaders.map((header) => header.toLowerCase());
    const headers = Object.fromEntries(
      Object.entries(request.headers).filter(
        ([key]) => !NOISE_HEADERS.test(key) && !excluded.includes(key.toLowerCase())
      )
    );

    const headerString = Object.keys(headers)
      .map((key) => `--header '${key}: ${headers[key]}'`)
      .join(' ');

    // Build URL with params
    const paramsString = request?.params 
      ? Object.keys(request.params)
          .map((param) => `/${param}/${request.params![param]}`)
          .join('')
      : '';

    const urlParts = request.url.split('?');
    const baseUrl = urlParts[0];
    const queryString = urlParts[1] ? `?${urlParts[1]}` : '';

    const protocol = request.raw?.protocol || 'http';
    const port = request.raw?.socket?.localPort;
    const origin = publicUrl ?? `${protocol}://localhost${port ? `:${port}` : ''}`;
    const fullUrl = `${origin.replace(/\/+$/, '')}${baseUrl}${paramsString}${queryString}`;

    // Handle request body
    const rawBody = request?.raw?.body;
    let bodyString = '';
    
    if (rawBody && Object.keys(rawBody).length > 0) {
      const bodyContent = typeof rawBody === 'string' 
        ? rawBody 
        : JSON.stringify(rawBody);
      
      const processedBody = this.anonymizeBody(anonymizedFields, bodyContent);
      bodyString = `--data-raw '${processedBody}'`;
    }

    // Build curl command parts
    const curlParts = [
      'curl --location -g',
      verbose ? '-v' : '',
      compressed ? '--compressed' : '',
      maxTime ? `--max-time ${maxTime}` : '',
      `--request ${request.method.toUpperCase()}`,
      `'${fullUrl}'`,
      headerString,
      bodyString
    ];

    return curlParts
      .filter(Boolean)
      .join(' ')
      .trim()
      .replace(/\s+/g, ' '); // Normalize whitespace
  }

  /**
   * Anonymizes sensitive fields in the request body
   * @param anonymizedFields - Array of field names to anonymize
   * @param body - The request body as a string
   * @returns The body with anonymized fields
   */
  private static anonymizeBody(
    anonymizedFields: readonly string[], 
    body: string
  ): string {
    if (!anonymizedFields.length || !body) {
      return body || '';
    }

    let processedBody = body;

    for (const field of anonymizedFields) {
      // Handle both JSON string values and nested objects
      const patterns = [
        new RegExp(`("${field}":\\s*)"([^"]*)"`, 'g'), // String values
        new RegExp(`("${field}":\\s*)([0-9]+)`, 'g'),  // Number values
        new RegExp(`("${field}":\\s*)(true|false)`, 'g'), // Boolean values
      ];

      for (const pattern of patterns) {
        processedBody = processedBody.replace(pattern, '$1"******"');
      }
    }

    return processedBody;
  }

  /**
   * Legacy method name for backwards compatibility
   * @deprecated Use getCurl instead
   */
  static getBody = this.anonymizeBody;
}
