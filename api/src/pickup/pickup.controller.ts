import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { PickupService } from './pickup.service';
import { CreatePickupCodeDto } from './dto/create-pickup-code.dto';
import { VerifyHandoverDto } from './dto/verify-handover.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class PickupController {
  constructor(private service: PickupService) {}

  @Post('pickup-codes')
  @Roles('PARENT')
  createCode(@Req() req: any, @Body() dto: CreatePickupCodeDto) {
    return this.service.createCode(req.user.id, dto);
  }

  @Post('handover/verify')
  @Roles('STAFF', 'ADMIN')
  verify(@Req() req: any, @Body() dto: VerifyHandoverDto) {
    return this.service.verify(req.user.id, dto);
  }

  @Get('handover/mine')
  @Roles('PARENT')
  findMine(@Req() req: any) {
    return this.service.findMyChildLogs(req.user.id);
  }

  @Get('admin/handovers')
  @Roles('STAFF', 'ADMIN')
  findLogs() {
    return this.service.findLogs();
  }
}