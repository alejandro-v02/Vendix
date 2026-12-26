import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { BusinessMembership } from './business-membership.entity';
import { Business } from './business.entity';
import { BusinessContextGuard } from './business-context.guard';
import { BusinessesController } from './businesses.controller';
import { BusinessesService } from './businesses.service';
import { TeamController } from './team.controller';
import { TeamService } from './team.service';
import { User } from '../users/user.entity';

@Module({
  imports: [
    AuthModule,
    TypeOrmModule.forFeature([Business, BusinessMembership, User]),
  ],
  controllers: [BusinessesController, TeamController],
  providers: [BusinessesService, TeamService, BusinessContextGuard],
  // Los módulos con datos del negocio importan este módulo para usar el guard.
  exports: [BusinessContextGuard, TypeOrmModule],
})
export class BusinessesModule {}
