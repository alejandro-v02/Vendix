import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, Length } from 'class-validator';
import { normalizeEmail } from './register.dto';

export class ForgotPasswordDto {
  @ApiProperty({ example: 'ana@ejemplo.com' })
  @Transform(normalizeEmail)
  @IsEmail({}, { message: 'El correo no es válido' })
  email!: string;
}

export class ResetPasswordDto {
  @ApiProperty({ description: 'El token que viene en el enlace del correo' })
  @IsString({ message: 'El enlace no es válido' })
  @Length(20, 200, { message: 'El enlace no es válido' })
  token!: string;

  @ApiProperty({ minLength: 8, maxLength: 128 })
  @IsString({ message: 'La contraseña es obligatoria' })
  @Length(8, 128, {
    message: 'La contraseña debe tener entre 8 y 128 caracteres',
  })
  password!: string;
}

export class VerifyEmailDto {
  @ApiProperty({ description: 'El token que viene en el enlace del correo' })
  @IsString({ message: 'El enlace no es válido' })
  @Length(20, 200, { message: 'El enlace no es válido' })
  token!: string;
}
