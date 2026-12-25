import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { LIMITS } from '../../common/rate-limit/app-throttler.guard';
import { DataSource } from 'typeorm';

// Los monitores de disponibilidad consultan seguido; no deben gastar el límite de nadie.
@SkipThrottle({ [LIMITS.general]: true })
@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly dataSource: DataSource) {}

  @Get()
  async check() {
    await this.dataSource.query('SELECT 1');
    return { status: 'ok', database: 'up', time: new Date().toISOString() };
  }
}
