import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { AuthGuard, CurrentUserId } from './auth.guard';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RefreshDto } from './dto/refresh.dto';
import { RegisterDto } from './dto/register.dto';
import { PublicUserResponse, SessionResponse } from './dto/session.response';

const TOO_MANY =
  'Demasiados intentos; espera lo que indica el encabezado Retry-After';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  @ApiOperation({ summary: 'Crear una cuenta' })
  @ApiCreatedResponse({ type: PublicUserResponse })
  @ApiConflictResponse({ description: 'Ya existe una cuenta con ese correo' })
  @ApiTooManyRequestsResponse({ description: TOO_MANY })
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Iniciar sesión' })
  @ApiOkResponse({ type: SessionResponse })
  @ApiUnauthorizedResponse({ description: 'Correo o contraseña incorrectos' })
  @ApiTooManyRequestsResponse({ description: TOO_MANY })
  login(@Body() dto: LoginDto, @Headers('user-agent') userAgent?: string) {
    return this.auth.login(dto, { userAgent });
  }

  /** Cambia el token de renovación por un par nuevo. El anterior deja de servir. */
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Renovar la sesión con el token de renovación' })
  @ApiOkResponse({ type: SessionResponse })
  @ApiUnauthorizedResponse({
    description:
      'El token no existe, venció, ya se usó o la cuenta no existe. Hay que iniciar sesión de nuevo.',
  })
  refresh(@Body() dto: RefreshDto, @Headers('user-agent') userAgent?: string) {
    return this.auth.refresh(dto, { userAgent });
  }

  /** Cierra la sesión de este dispositivo. Responde 204 aunque el token no exista. */
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Cerrar la sesión de este dispositivo' })
  @ApiNoContentResponse({ description: 'Siempre, exista o no el token' })
  logout(@Body() dto: RefreshDto) {
    return this.auth.logout(dto.refreshToken);
  }

  /** Cierra las sesiones de la persona en todos sus dispositivos. */
  @Post('logout-all')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Cerrar las sesiones de todos los dispositivos' })
  @ApiNoContentResponse()
  @ApiUnauthorizedResponse({ description: 'Sin sesión válida' })
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  logoutAll(@CurrentUserId() userId: string) {
    return this.auth.logoutAll(userId);
  }

  @Get('me')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  me(@CurrentUserId() userId: string) {
    return this.auth.profile(userId);
  }
}
