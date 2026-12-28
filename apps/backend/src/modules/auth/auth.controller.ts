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
  ApiAcceptedResponse,
  ApiBadRequestResponse,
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
import {
  ForgotPasswordDto,
  ResetPasswordDto,
  VerifyEmailDto,
} from './dto/password-reset.dto';
import { EmailVerificationService } from './email-verification.service';
import { PasswordResetService } from './password-reset.service';
import { RefreshDto } from './dto/refresh.dto';
import { RegisterDto } from './dto/register.dto';
import { PublicUserResponse, SessionResponse } from './dto/session.response';

const TOO_MANY =
  'Demasiados intentos; espera lo que indica el encabezado Retry-After';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly passwordReset: PasswordResetService,
    private readonly verification: EmailVerificationService,
  ) {}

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

  /** Responde igual exista o no la cuenta, para no revelar qué correos están registrados. */
  @Post('forgot-password')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Pedir el enlace para restablecer la contraseña' })
  @ApiAcceptedResponse({
    description:
      'Siempre, exista o no la cuenta. Si existe, llega un correo con un enlace que vale 60 minutos.',
  })
  @ApiTooManyRequestsResponse({ description: TOO_MANY })
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    this.passwordReset.requestReset(dto.email);
    return {
      message:
        'Si hay una cuenta con ese correo, te enviamos un enlace para restablecer la contraseña.',
    };
  }

  /** Cambia la contraseña con el token del correo y cierra todas las sesiones. */
  @Post('reset-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Elegir una contraseña nueva con el enlace del correo',
  })
  @ApiNoContentResponse({
    description: 'Contraseña cambiada; hay que iniciar sesión',
  })
  @ApiBadRequestResponse({
    description: 'El enlace no es válido, venció o ya se usó',
  })
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.passwordReset.reset(dto.token, dto.password);
  }

  /** Confirma el correo con el token del enlace. No exige sesión: se abre desde el correo. */
  @Post('verify-email')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Confirmar el correo con el enlace recibido' })
  @ApiNoContentResponse({ description: 'Correo confirmado' })
  @ApiBadRequestResponse({
    description: 'El enlace no es válido, venció o ya se usó',
  })
  verifyEmail(@Body() dto: VerifyEmailDto) {
    return this.verification.verify(dto.token);
  }

  /** Vuelve a enviar el enlace de confirmación a quien aún no lo ha usado. */
  @Post('resend-verification')
  @HttpCode(HttpStatus.ACCEPTED)
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Reenviar el correo de confirmación' })
  @ApiAcceptedResponse({
    description:
      'Se envió, o no hacía falta (ya verificado o se envió hace menos de un minuto)',
  })
  @ApiUnauthorizedResponse({ description: 'Sin sesión válida' })
  async resendVerification(@CurrentUserId() userId: string) {
    const sent = await this.verification.send(userId);
    return { sent };
  }

  @Get('me')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  me(@CurrentUserId() userId: string) {
    return this.auth.profile(userId);
  }
}
