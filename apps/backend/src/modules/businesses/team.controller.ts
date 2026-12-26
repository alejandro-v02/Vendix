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
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard, CurrentUserId } from '../auth/auth.guard';
import { type BusinessContext, CurrentBusiness } from './business-context';
import { AddMemberDto, ChangeRoleDto } from './dto/member.dto';
import { Permission } from './permissions';
import { RequirePermission } from './require-permission';
import { TeamService } from './team.service';

/** Equipo del negocio activo: ver, agregar, cambiar de rol y quitar personas. */
@ApiTags('team')
@ApiBearerAuth()
// Los decoradores se aplican de abajo hacia arriba: AuthGuard debe ir primero en la cadena de guards.
@RequirePermission(Permission.TeamManage)
@UseGuards(AuthGuard)
@Controller('businesses/current/members')
export class TeamController {
  constructor(private readonly team: TeamService) {}

  @Get()
  list(
    @CurrentBusiness() business: BusinessContext,
    @CurrentUserId() userId: string,
  ) {
    return this.team.list(business, userId);
  }

  @Post()
  add(
    @CurrentBusiness() business: BusinessContext,
    @CurrentUserId() userId: string,
    @Body() dto: AddMemberDto,
  ) {
    return this.team.add(business, userId, dto.email, dto.role);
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
