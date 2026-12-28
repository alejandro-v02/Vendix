import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { BusinessMembership } from './business-membership.entity';
import { Business } from './business.entity';
import { BusinessContextGuard } from './business-context.guard';
import { BusinessesController } from './businesses.controller';
import { BusinessesService } from './businesses.service';
import { InvitationsController } from './invitations.controller';
import { InvitationsService } from './invitations.service';
import { TeamController } from './team.controller';
import { TeamService } from './team.service';
import { User } from '../users/user.entity';
import { MailModule } from '../mail/mail.module';
import { BusinessInvitation } from './business-invitation.entity';

@Module({
  imports: [
    AuthModule,
    MailModule,
    TypeOrmModule.forFeature([
      Business,
      BusinessMembership,
      BusinessInvitation,
      User,
    ]),
  ],
  controllers: [BusinessesController, TeamController, InvitationsController],
  providers: [
    BusinessesService,
    TeamService,
    InvitationsService,
    BusinessContextGuard,
  ],
  // Los módulos con datos del negocio importan este módulo para usar el guard.
  exports: [BusinessContextGuard, TypeOrmModule],
})
export class BusinessesModule {}
