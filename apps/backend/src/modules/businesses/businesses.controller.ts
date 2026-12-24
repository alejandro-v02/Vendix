import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiTags } from '@nestjs/swagger';
import { AuthGuard, CurrentUserId } from '../auth/auth.guard';
import { type BusinessContext, CurrentBusiness } from './business-context';
import { BusinessContextGuard } from './business-context.guard';
import { BusinessesService } from './businesses.service';
import { CreateBusinessDto } from './dto/create-business.dto';
import { DeleteBusinessDto } from './dto/delete-business.dto';
import { UpdateBusinessDto } from './dto/update-business.dto';
import { Permission } from './permissions';
import { RequirePermission } from './require-permission';

@ApiTags('businesses')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('businesses')
export class BusinessesController {
  constructor(private readonly businesses: BusinessesService) {}

  @Post()
  create(@CurrentUserId() userId: string, @Body() dto: CreateBusinessDto) {
    return this.businesses.create(userId, dto);
  }

  /** El negocio activo (el del encabezado X-Business-Id) con el rol de quien pregunta. */
  @Get('current')
  @UseGuards(BusinessContextGuard)
  @ApiHeader({
    name: 'X-Business-Id',
    description: 'Id del negocio activo',
    required: true,
  })
  current(@CurrentBusiness() business: BusinessContext) {
    return this.businesses.current(business);
  }

  /** Cambia el nombre, la moneda o la zona horaria del negocio activo. */
  @Patch('current')
  @RequirePermission(Permission.BusinessSettings)
  update(
    @CurrentBusiness() business: BusinessContext,
    @Body() dto: UpdateBusinessDto,
  ) {
    return this.businesses.update(business, dto);
  }

  /** Elimina el negocio activo; hay que enviar su nombre exacto como confirmación. */
  @Delete('current')
  @HttpCode(204)
  @RequirePermission(Permission.BusinessDelete)
  remove(
    @CurrentBusiness() business: BusinessContext,
    @Body() dto: DeleteBusinessDto,
  ) {
    return this.businesses.remove(business, dto);
  }

  @Get()
  mine(@CurrentUserId() userId: string) {
    return this.businesses.listForUser(userId);
  }
}
