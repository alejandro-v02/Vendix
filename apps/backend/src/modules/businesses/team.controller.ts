import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard, CurrentUserId } from '../auth/auth.guard';
import { type BusinessContext, CurrentBusiness } from './business-context';
import { AddMemberDto, ChangeRoleDto } from './dto/member.dto';
import { Permission } from './permissions';
import { RequirePermission } from './require-permission';
import { TeamService } from './team.service';
import { InvitationsService } from './invitations.service';
import type { Response } from 'express';

/** Equipo del negocio activo: ver, agregar, cambiar de rol y quitar personas. */
@ApiTags('team')
@ApiBearerAuth()
// Los decoradores se aplican de abajo hacia arriba: AuthGuard debe ir primero en la cadena de guards.
@RequirePermission(Permission.TeamManage)
@UseGuards(AuthGuard)
@Controller('businesses/current/members')
export class TeamController {
  constructor(
    private readonly team: TeamService,
    private readonly invitations: InvitationsService,
  ) {}

  @Get()
  list(
    @CurrentBusiness() business: BusinessContext,
    @CurrentUserId() userId: string,
  ) {
    return this.team.list(business, userId);
  }

  /** 201 con el miembro si ya tenía cuenta; 202 con la invitación si hubo que invitarla por correo. */
  @Post()
  async add(
    @CurrentBusiness() business: BusinessContext,
    @CurrentUserId() userId: string,
    @Body() dto: AddMemberDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.team.add(business, userId, dto.email, dto.role);
    if ('invitation' in result) res.status(202);
    return result;
  }

  /** Invitaciones enviadas que aún nadie aceptó ni vencieron. */
  @Get('invitations')
  pendingInvitations(@CurrentBusiness() business: BusinessContext) {
    return this.invitations.list(business);
  }

  @Delete('invitations/:id')
  @HttpCode(204)
  cancelInvitation(
    @CurrentBusiness() business: BusinessContext,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.invitations.cancel(business, id);
  }

  @Patch(':id')
  changeRole(
    @CurrentBusiness() business: BusinessContext,
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ChangeRoleDto,
  ) {
    return this.team.changeRole(business, userId, id, dto.role);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(
    @CurrentBusiness() business: BusinessContext,
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.team.remove(business, userId, id);
  }
}
