
export interface RawRequest {
  body?: Record<string, unknown> | string;
  protocol: string;
  _body?: boolean;
}

export interface RequestType {
  id: number | string;
  method: string;
  url: string;
  query?: Record<string, unknown>;
  params?: Record<string, string | number>;
  raw: RawRequest;
  headers: Record<string, string>;
  remoteAddress: string;
  remotePort: number;
}

export interface CurlOptions {
  /**
   * Fields to anonymize in the request body (will be replaced with "******")
   * @default []
   */
  anonymizedFields?: readonly string[];
  
  /**
   * Headers to exclude from the curl command
   * @default ['content-length']
   */
  excludeHeaders?: readonly string[];
  
  /**
   * Include verbose output in curl command (-v flag)
   * @default false
   */
  verbose?: boolean;
  
  /**
   * Include compressed output in curl command (--compressed flag)
   * @default false
   */
  compressed?: boolean;
  
  /**
   * Maximum time in seconds for the request (--max-time flag)
   */
  maxTime?: number;
}

// Backwards compatibility
export namespace Types {
  export type RequestType = import('./entity').RequestType;
}
