import { PinoRequestConverter } from '../converter';
import { RequestType } from '../entity';
import { getDefaultRequest, postDefaultRequest } from './__mocks__/converter';

describe('PinoRequestConverter', () => {
  describe('getCurl', () => {
    describe('GET', () => {
      test('should convert GET request successfully', () => {
        const curl = `curl --location -g --request GET 'http://[::1]:3000/health' --header 'host: [::1]:3000' --header 'connection: keep-alive' --header 'sec-ch-ua: " Not A;Brand";v="99", "Chromium";v="100", "Google Chrome";v="100"' --header 'accept: text/plain' --header 'sec-ch-ua-mobile: ?0' --header 'user-agent: Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/100.0.4896.75 Safari/537.36' --header 'sec-ch-ua-platform: "Linux"' --header 'sec-fetch-site: same-origin' --header 'sec-fetch-mode: cors' --header 'sec-fetch-dest: empty' --header 'referer: http://[::1]:3000/docs/' --header 'accept-encoding: gzip, deflate, br' --header 'accept-language: en-US,en;q=0.9' --header 'traceId: 96832c78-bfcb-46ec-8fe7-858c1d23182b'`;
        const libCurl = PinoRequestConverter.getCurl(getDefaultRequest);
        expect(curl).toEqual(libCurl);
      });

      test('should handle query parameters', () => {
        const request: RequestType = {
          ...getDefaultRequest,
          url: '/search?q=test&limit=10'
        };
        const curl = PinoRequestConverter.getCurl(request);
        expect(curl).toContain('?q=test&limit=10');
      });

      test('should handle route params', () => {
        const request: RequestType = {
          ...getDefaultRequest,
          url: '/users/:id',
          params: { id: '123' }
        };
        const curl = PinoRequestConverter.getCurl(request);
        expect(curl).toContain('/id/123');
      });
    });

    describe('POST', () => {
      test('should convert POST request successfully with anonymized fields', () => {
        const curl = `curl --location -g --request POST 'http://[::1]:4000/api/login' --header 'accept: application/json, text/plain, */*' --header 'content-type: application/json' --header 'user-agent: axios/0.26.1' --header 'host: [::1]:4000' --header 'connection: close' --data-raw '{"login":"admin","password":"******"}'`;
        const libCurl = PinoRequestConverter.getCurl(postDefaultRequest, ['password']);
        expect(curl).toEqual(libCurl);
      });

      test('should anonymize multiple fields', () => {
        const request: RequestType = {
          ...postDefaultRequest,
          raw: {
            ...postDefaultRequest.raw,
            body: {
              login: 'admin',
              password: 'secret123',
              token: 'abc123',
              apiKey: 'key456'
            }
          }
        };
        const curl = PinoRequestConverter.getCurl(request, {
          anonymizedFields: ['password', 'token', 'apiKey']
        });
        expect(curl).toContain('"password":"******"');
        expect(curl).toContain('"token":"******"');
        expect(curl).toContain('"apiKey":"******"');
        expect(curl).toContain('"login":"admin"');
      });

      test('should handle numeric field values', () => {
        const request: RequestType = {
          ...postDefaultRequest,
          raw: {
            ...postDefaultRequest.raw,
            body: {
              userId: 12345,
              amount: 100.50
            }
          }
        };
        const curl = PinoRequestConverter.getCurl(request, {
          anonymizedFields: ['userId']
        });
        expect(curl).toContain('"userId":"******"');
      });
    });

    describe('Options', () => {
      test('should add verbose flag when enabled', () => {
        const curl = PinoRequestConverter.getCurl(getDefaultRequest, { verbose: true });
        expect(curl).toContain('-v');
      });

      test('should add compressed flag when enabled', () => {
        const curl = PinoRequestConverter.getCurl(getDefaultRequest, { compressed: true });
        expect(curl).toContain('--compressed');
      });

      test('should add max-time when specified', () => {
        const curl = PinoRequestConverter.getCurl(getDefaultRequest, { maxTime: 30 });
        expect(curl).toContain('--max-time 30');
      });

      test('should exclude specified headers', () => {
        const curl = PinoRequestConverter.getCurl(getDefaultRequest, {
          excludeHeaders: ['content-length', 'user-agent']
        });
        expect(curl).not.toContain('user-agent');
      });

      test('should support backwards compatibility with array parameter', () => {
        const curl = PinoRequestConverter.getCurl(postDefaultRequest, ['password']);
        expect(curl).toContain('"password":"******"');
      });
    });

    describe('Error Handling', () => {
      test('should throw error for invalid request', () => {
        expect(() => {
          PinoRequestConverter.getCurl({} as any);
        }).toThrow('Invalid request object');
      });

      test('should throw error for missing method', () => {
        expect(() => {
          PinoRequestConverter.getCurl({ url: '/test', headers: {} } as any);
        }).toThrow('Invalid request object');
      });
    });

    describe('HTTP Methods', () => {
      test('should handle PUT request', () => {
        const request: RequestType = {
          ...postDefaultRequest,
          method: 'PUT'
        };
        const curl = PinoRequestConverter.getCurl(request);
        expect(curl).toContain('--request PUT');
      });

      test('should handle DELETE request', () => {
        const request: RequestType = {
          ...getDefaultRequest,
          method: 'DELETE'
        };
        const curl = PinoRequestConverter.getCurl(request);
        expect(curl).toContain('--request DELETE');
      });

      test('should handle PATCH request', () => {
        const request: RequestType = {
          ...postDefaultRequest,
          method: 'PATCH'
        };
        const curl = PinoRequestConverter.getCurl(request);
        expect(curl).toContain('--request PATCH');
      });
    });

    describe('Edge Cases', () => {
      test('should handle empty body', () => {
        const request: RequestType = {
          ...postDefaultRequest,
          raw: {
            ...postDefaultRequest.raw,
            body: {}
          }
        };
        const curl = PinoRequestConverter.getCurl(request);
        expect(curl).not.toContain('--data-raw');
      });

      test('should handle request without protocol', () => {
        const request: RequestType = {
          ...getDefaultRequest,
          raw: {
            body: {},
            protocol: ''
          }
        };
        const curl = PinoRequestConverter.getCurl(request);
        expect(curl).toContain('http://');
      });

      test('should normalize whitespace in output', () => {
        const curl = PinoRequestConverter.getCurl(getDefaultRequest);
        expect(curl).not.toMatch(/\s{2,}/);
      });
    });
  });
});
