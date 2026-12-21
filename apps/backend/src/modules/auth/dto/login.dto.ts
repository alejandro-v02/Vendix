import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, Length } from 'class-validator';
import { normalizeEmail } from './register.dto';

export class LoginDto {
  @ApiProperty({ example: 'ana@ejemplo.com' })
  @Transform(normalizeEmail)
  @IsEmail({}, { message: 'El correo no es válido' })
  email!: string;

  @ApiProperty()
  @IsString({ message: 'La contraseña es obligatoria' })
  @Length(1, 128, { message: 'La contraseña es obligatoria' })
  password!: string;
}
