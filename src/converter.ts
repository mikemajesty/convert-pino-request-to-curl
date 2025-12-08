import { Types } from "./entity";

export class PinoRequestConverter {
  static getCurl(request: Types.RequestType, anonymizedFields: string[] = []): string {
    const headers = { ...request.headers };
    delete headers['content-length'];

    const headerString = Object.keys(headers)
      .map((key) => `--header '${key}: ${headers[`${key}`]}'`)
      .join(' ');

    const paramsString = Object.keys(request?.params || {})
      .map((param) => `/${param}/${request.params[`${param}`]}`)
      .join('');

    const urlParts = request.url.split('?');
    const baseUrl = urlParts[0];
    const queryString = urlParts[1] ? `?${urlParts[1]}` : '';

    const rawBody = request?.raw?.body;
    const bodyString = rawBody
      ? `--data-raw '${PinoRequestConverter.getBody(anonymizedFields, JSON.stringify(rawBody))}'`
      : '';

    const paramsUrl = request?.params ? paramsString : '';
    const fullUrl = `${request.raw.protocol}://${request.headers.host}${baseUrl}${paramsUrl}${queryString}`;

    const curlCommand = [
      'curl --location -g',
      `--request ${request.method.toUpperCase()}`,
      `'${fullUrl}'`,
      headerString,
      bodyString
    ]
      .filter(Boolean)
      .join(' ')
      .trim();

    return curlCommand;
  }

  private static getBody(anonymizedFields: string[], body: string | undefined): string {
    if (!anonymizedFields.length || !body) {
      return body || '';
    }

    let processedBody = body;

    for (const field of anonymizedFields) {
      const regex = new RegExp(`("${field}":\\s*)"([^"]*)"`, 'g');
      processedBody = processedBody.replace(regex, '$1"******"');
    }

    return processedBody;
  }
}
