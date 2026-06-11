import {
  CreateBucketCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
  type S3ServiceException,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import {
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { EnvService } from '@core/config/env.service';
import { S3_CLIENT } from '@core/storage/storage.tokens';
import type {
  GetObjectResult,
  PresignGetOptions,
  PutObjectInput,
  PutObjectResult,
} from '@core/storage/storage.types';

@Injectable()
export class StorageService implements OnApplicationBootstrap {
  private readonly logger = new Logger(StorageService.name);

  constructor(
    @Inject(S3_CLIENT) private readonly client: S3Client,
    private readonly envService: EnvService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.ensureBucket(this.envService.get('S3_BUCKET_MAPS'));
  }

  async ensureBucket(bucket: string): Promise<void> {
    try {
      await this.client.send(new HeadBucketCommand({ Bucket: bucket }));
      return;
    } catch (error) {
      if (!isNotFoundLike(error)) {
        this.logger.warn(`HeadBucket(${bucket}) failed: ${describeError(error)}`);
      }
    }

    try {
      await this.client.send(new CreateBucketCommand({ Bucket: bucket }));
      this.logger.log(`Bucket created: ${bucket}`);
    } catch (error) {
      const code = (error as S3ServiceException | undefined)?.name;
      if (code === 'BucketAlreadyOwnedByYou' || code === 'BucketAlreadyExists') {
        return;
      }
      this.logger.error(`Failed to ensure bucket ${bucket}: ${describeError(error)}`);
      throw error;
    }
  }

  async putObject(input: PutObjectInput): Promise<PutObjectResult> {
    const bucket = this.envService.get('S3_BUCKET_MAPS');
    const result = await this.client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: input.key,
        Body: input.body,
        ContentType: input.contentType,
        ContentLength: input.contentLength ?? input.body.byteLength,
        Metadata: input.metadata,
      }),
    );
    return { key: input.key, etag: result.ETag };
  }

  async getObject(key: string): Promise<GetObjectResult> {
    const bucket = this.envService.get('S3_BUCKET_MAPS');
    try {
      const result = await this.client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
      const body = result.Body;
      if (!body) {
        throw new NotFoundException(`Object not found: ${key}`);
      }
      const buffer = Buffer.from(await body.transformToByteArray());
      return {
        body: buffer,
        contentType: result.ContentType,
        contentLength: result.ContentLength,
      };
    } catch (error) {
      if (isNotFoundLike(error)) {
        throw new NotFoundException(`Object not found: ${key}`);
      }
      throw error;
    }
  }

  async deleteObject(key: string): Promise<void> {
    const bucket = this.envService.get('S3_BUCKET_MAPS');
    await this.client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
  }

  async presignGet(key: string, options: PresignGetOptions = {}): Promise<string> {
    const bucket = this.envService.get('S3_BUCKET_MAPS');
    const expiresIn = options.expiresInSec ?? this.envService.get('S3_PRESIGN_TTL_SEC');
    const command = new GetObjectCommand({
      Bucket: bucket,
      Key: key,
      ResponseContentType: options.responseContentType,
      ResponseContentDisposition: options.responseContentDisposition,
    });
    return getSignedUrl(this.client, command, { expiresIn });
  }
}

function isNotFoundLike(error: unknown): boolean {
  const code = (error as S3ServiceException | undefined)?.name;
  if (!code) {
    return false;
  }
  return code === 'NotFound' || code === 'NoSuchKey' || code === 'NoSuchBucket';
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
