import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateChildDto } from './dto/create-child.dto';
import { CreateGuardianDto } from './dto/create-guardian.dto';

@Injectable()
export class ChildrenService {
  constructor(private prisma: PrismaService) {}

  create(parentId: number, dto: CreateChildDto) {
    return this.prisma.child.create({
      data: { name: dto.name, parentId },
    });
  }

  findMine(parentId: number) {
    return this.prisma.child.findMany({
      where: { parentId },
      include: { guardians: true },
      orderBy: { id: 'asc' },
    });
  }

  findAll() {
    return this.prisma.child.findMany({
      include: {
        parent: { select: { id: true, name: true, phone: true } },
      },
      orderBy: { name: 'asc' },
    });
  }

  async addGuardian(parentId: number, childId: number, dto: CreateGuardianDto) {
    const child = await this.prisma.child.findUnique({ where: { id: childId } });
    if (!child || child.parentId !== parentId) {
      throw new NotFoundException('Child not found');
    }
    return this.prisma.guardian.create({ data: { ...dto, childId } });
  }
}