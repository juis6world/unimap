export interface PutObjectInput {
  readonly key: string;
  readonly body: Buffer;
  readonly contentType: string;
  readonly contentLength?: number;
  readonly metadata?: Readonly<Record<string, string>>;
}

export interface PutObjectResult {
  readonly key: string;
  readonly etag?: string;
}

export interface GetObjectResult {
  readonly body: Buffer;
  readonly contentType?: string;
  readonly contentLength?: number;
}

export interface PresignGetOptions {
  readonly expiresInSec?: number;
  readonly responseContentType?: string;
  readonly responseContentDisposition?: string;
}
