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
  @RequirePermission(Permission.InventoryView)
  list(@CurrentBusiness() business: BusinessContext) {
    return this.categories.list(business);
  }

  @Post()
  @RequirePermission(Permission.InventoryManage)
  create(
    @CurrentBusiness() business: BusinessContext,
    @Body() dto: CategoryDto,
  ) {
    return this.categories.create(business, dto.name);
  }

  @Patch(':id')
  @RequirePermission(Permission.InventoryManage)
  rename(
    @CurrentBusiness() business: BusinessContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CategoryDto,
  ) {
    return this.categories.rename(business, id, dto.name);
  }

  @Delete(':id')
  @HttpCode(204)
  @RequirePermission(Permission.InventoryManage)
  remove(
    @CurrentBusiness() business: BusinessContext,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.categories.remove(business, id);
  }
}
