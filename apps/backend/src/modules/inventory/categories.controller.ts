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
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { AuthGuard } from '../auth/auth.guard';
import {
  type BusinessContext,
  CurrentBusiness,
} from '../businesses/business-context';
import { Permission } from '../businesses/permissions';
import { RequirePermission } from '../businesses/require-permission';
import { CategoriesService } from './categories.service';
import { CategoryDto } from './dto/category.dto';

/** Categorías de productos del negocio activo. Ver: inventory.view; cambiar: inventory.manage. */
@ApiTags('inventory')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Get()
  @ApiOperation({
    summary: 'Categorías del negocio, con cuántos productos tiene cada una',
  })
  @RequirePermission(Permission.InventoryView)
  list(@CurrentBusiness() business: BusinessContext) {
    return this.categories.list(business);
  }

  @Post()
  @ApiOperation({ summary: 'Crea una categoría' })
  @ApiConflictResponse({ description: 'Ya existe una con ese nombre' })
  @RequirePermission(Permission.InventoryManage)
  create(
    @CurrentBusiness() business: BusinessContext,
    @Body() dto: CategoryDto,
  ) {
    return this.categories.create(business, dto.name);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Cambia el nombre de una categoría' })
  @ApiConflictResponse({ description: 'Ya existe una con ese nombre' })
  @ApiNotFoundResponse({
    description: 'La categoría no existe en este negocio',
  })
  @RequirePermission(Permission.InventoryManage)
  rename(
    @CurrentBusiness() business: BusinessContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CategoryDto,
  ) {
    return this.categories.rename(business, id, dto.name);
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Borra una categoría; sus productos quedan sin categoría',
  })
  @ApiNotFoundResponse({
    description: 'La categoría no existe en este negocio',
  })
  @HttpCode(204)
  @RequirePermission(Permission.InventoryManage)
  remove(
    @CurrentBusiness() business: BusinessContext,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.categories.remove(business, id);
  }
}
