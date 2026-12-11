import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { randomInt } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePickupCodeDto } from './dto/create-pickup-code.dto';
import { VerifyHandoverDto } from './dto/verify-handover.dto';

const CODE_MINUTES = 30;

@Injectable()
export class PickupService {
  constructor(private prisma: PrismaService) {}

  async createCode(parentId: number, dto: CreatePickupCodeDto) {
    const child = await this.prisma.child.findUnique({
      where: { id: dto.childId },
    });
    if (!child || child.parentId !== parentId) {
      throw new NotFoundException('Child not found');
    }

    const guardian = await this.prisma.guardian.findFirst({
      where: { id: dto.guardianId, childId: dto.childId },
    });
    if (!guardian) {
      throw new BadRequestException(
        'That guardian is not approved for this child',
      );
    }

    // Only one active code per child: cancel any older ones.
    await this.prisma.pickupCode.updateMany({
      where: { childId: dto.childId, status: 'ACTIVE' },
      data: { status: 'CANCELLED' },
    });

    const code = String(randomInt(0, 1000000)).padStart(6, '0');
    const expiresAt = new Date(Date.now() + CODE_MINUTES * 60 * 1000);

    await this.prisma.pickupCode.create({
      data: {
        childId: dto.childId,
        guardianId: dto.guardianId,
        codeHash: await bcrypt.hash(code, 10),
        expiresAt,
      },
    });

    // The plain code is shown once here and never stored.
    return {
      code,
      expiresAt,
      guardian: { name: guardian.name, relationship: guardian.relationship },
    };
  }

  private async refuse(
    childId: number,
    staffId: number,
    reason: string,
    guardianId?: number,
  ): Promise<never> {
    await this.prisma.handoverLog.create({
      data: {
        childId,
        staffId,
        guardianId: guardianId ?? null,
        outcome: 'REFUSED',
        reason,
      },
    });
    throw new ForbiddenException(`Handover refused: ${reason}`);
  }

  async verify(staffId: number, dto: VerifyHandoverDto) {
    const child = await this.prisma.child.findUnique({
      where: { id: dto.childId },
    });
    if (!child) throw new NotFoundException('Child not found');

    const active = await this.prisma.pickupCode.findFirst({
      where: { childId: dto.childId, status: 'ACTIVE' },
      include: { guardian: true },
      orderBy: { createdAt: 'desc' },
    });

    if (!active) {
      return this.refuse(dto.childId, staffId, 'No active pickup code');
    }

    if (active.expiresAt < new Date()) {
      await this.prisma.pickupCode.update({
        where: { id: active.id },
        data: { status: 'EXPIRED' },
      });
      return this.refuse(dto.childId, staffId, 'Code expired', active.guardianId);
    }

    const ok = await bcrypt.compare(dto.code, active.codeHash);
    if (!ok) {
      return this.refuse(dto.childId, staffId, 'Incorrect code', active.guardianId);
    }

    await this.prisma.$transaction([
      this.prisma.pickupCode.update({
        where: { id: active.id },
        data: { status: 'USED' },
      }),
      this.prisma.handoverLog.create({
        data: {
          childId: dto.childId,
          staffId,
          guardianId: active.guardianId,
          outcome: 'RELEASED',
        },
      }),
    ]);

    return {
      message: `Release ${child.name} to the guardian below. Check their ID.`,
      guardian: {
        name: active.guardian.name,
        relationship: active.guardian.relationship,
        phone: active.guardian.phone,
        idLast4: active.guardian.idLast4,
      },
    };
  }

     findMyChildLogs(parentId: number) {
    return this.prisma.handoverLog.findMany({
      where: { child: { parentId } },
      include: {
        child: { select: { id: true, name: true } },
        guardian: { select: { id: true, name: true, relationship: true } },
        staff: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findLogs() {
     const logs = await this.prisma.handoverLog.findMany({
      include: {
        child: { select: { id: true, name: true } },
        guardian: { select: { id: true, name: true, relationship: true } },
        staff: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return {
      summary: {
        total: logs.length,
        released: logs.filter((l) => l.outcome === 'RELEASED').length,
        refused: logs.filter((l) => l.outcome === 'REFUSED').length,
      },
      logs,
    };
  }
}