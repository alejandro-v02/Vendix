import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiTags } from '@nestjs/swagger';
import { AuthGuard, CurrentUserId } from '../auth/auth.guard';
import { type BusinessContext, CurrentBusiness } from './business-context';
import { BusinessContextGuard } from './business-context.guard';
import { BusinessesService } from './businesses.service';
import { CreateBusinessDto } from './dto/create-business.dto';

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

  @Get()
  mine(@CurrentUserId() userId: string) {
    return this.businesses.listForUser(userId);
  }
}
