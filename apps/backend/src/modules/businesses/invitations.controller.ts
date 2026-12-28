import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthGuard, CurrentUserId } from '../auth/auth.guard';
import { TokenDto } from './dto/invitation.dto';
import { InvitationsService } from './invitations.service';

/** Lo que hace quien recibe una invitación: ver de qué se trata y aceptarla. */
@ApiTags('invitations')
@Controller('invitations')
export class InvitationsController {
  constructor(private readonly invitations: InvitationsService) {}

  /** Público: se abre desde el correo, antes de tener sesión. */
  @Get('preview')
  @ApiOperation({ summary: 'Ver a qué negocio y con qué rol te invitaron' })
  preview(@Query() query: TokenDto) {
    return this.invitations.preview(query.token);
  }

  @Post('accept')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Aceptar la invitación (con la cuenta del correo invitado)',
  })
  accept(@CurrentUserId() userId: string, @Body() dto: TokenDto) {
    return this.invitations.accept(userId, dto.token);
  }
}
