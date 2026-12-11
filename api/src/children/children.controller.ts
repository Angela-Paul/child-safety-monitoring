import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ChildrenService } from './children.service';
import { CreateChildDto } from './dto/create-child.dto';
import { CreateGuardianDto } from './dto/create-guardian.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class ChildrenController {
  constructor(private service: ChildrenService) {}

  @Post('children')
  @Roles('PARENT')
  create(@Req() req: any, @Body() dto: CreateChildDto) {
    return this.service.create(req.user.id, dto);
  }

  @Get('children/mine')
  @Roles('PARENT')
  findMine(@Req() req: any) {
    return this.service.findMine(req.user.id);
  }

  @Get('children')
  @Roles('STAFF', 'ADMIN')
  findAll() {
    return this.service.findAll();
  }

  @Post('children/:id/guardians')
  @Roles('PARENT')
  addGuardian(
    @Req() req: any,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateGuardianDto,
  ) {
    return this.service.addGuardian(req.user.id, id, dto);
  }
}