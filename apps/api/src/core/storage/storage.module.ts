import { Global, Module } from '@nestjs/common';
import { S3Client } from '@aws-sdk/client-s3';
import { EnvService } from '@core/config/env.service';
import { StorageService } from '@core/storage/storage.service';
import { S3_CLIENT } from '@core/storage/storage.tokens';

@Global()
@Module({
  providers: [
    {
      provide: S3_CLIENT,
      inject: [EnvService],
      useFactory: (envService: EnvService): S3Client =>
        new S3Client({
          endpoint: envService.get('S3_ENDPOINT'),
          region: envService.get('S3_REGION'),
          credentials: {
            accessKeyId: envService.get('S3_ACCESS_KEY'),
            secretAccessKey: envService.get('S3_SECRET_KEY'),
          },
          forcePathStyle: envService.get('S3_FORCE_PATH_STYLE'),
        }),
    },
    StorageService,
  ],
  exports: [StorageService, S3_CLIENT],
})
export class StorageModule {}
