import {
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PickupService } from './pickup.service';

function makePrisma() {
  return {
    child: { findUnique: jest.fn() },
    guardian: { findFirst: jest.fn() },
    pickupCode: {
      findFirst: jest.fn(),
      updateMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    handoverLog: { create: jest.fn() },
    $transaction: jest.fn().mockResolvedValue([]),
  };
}

describe('PickupService', () => {
  let prisma: ReturnType<typeof makePrisma>;
  let service: PickupService;

  beforeEach(() => {
    prisma = makePrisma();
    service = new PickupService(prisma as any);
  });

  describe('createCode', () => {
    it('rejects a parent who does not own the child', async () => {
      prisma.child.findUnique.mockResolvedValue({ id: 1, parentId: 99 });

      await expect(
        service.createCode(5, { childId: 1, guardianId: 2 }),
      ).rejects.toThrow(NotFoundException);
    });

    it('returns a 6-digit code and stores only its hash', async () => {
      prisma.child.findUnique.mockResolvedValue({ id: 1, parentId: 5 });
      prisma.guardian.findFirst.mockResolvedValue({
        id: 2,
        name: 'Grace',
        relationship: 'Aunt',
      });

      const result = await service.createCode(5, { childId: 1, guardianId: 2 });

      expect(result.code).toMatch(/^\d{6}$/);
      const saved = prisma.pickupCode.create.mock.calls[0][0].data;
      expect(saved.codeHash).not.toBe(result.code);
      expect(await bcrypt.compare(result.code, saved.codeHash)).toBe(true);
    });

    it('cancels older active codes for the same child', async () => {
      prisma.child.findUnique.mockResolvedValue({ id: 1, parentId: 5 });
      prisma.guardian.findFirst.mockResolvedValue({ id: 2, name: 'Grace', relationship: 'Aunt' });

      await service.createCode(5, { childId: 1, guardianId: 2 });

      expect(prisma.pickupCode.updateMany).toHaveBeenCalledWith({
        where: { childId: 1, status: 'ACTIVE' },
        data: { status: 'CANCELLED' },
      });
    });
  });

  describe('verify', () => {
    const dto = { childId: 1, code: '123456' };

    it('refuses and logs when there is no active code', async () => {
      prisma.child.findUnique.mockResolvedValue({ id: 1, name: 'Amani' });
      prisma.pickupCode.findFirst.mockResolvedValue(null);

      await expect(service.verify(7, dto)).rejects.toThrow(ForbiddenException);
      expect(prisma.handoverLog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ outcome: 'REFUSED', childId: 1, staffId: 7 }),
      });
    });

    it('refuses an expired code and marks it EXPIRED', async () => {
      prisma.child.findUnique.mockResolvedValue({ id: 1, name: 'Amani' });
      prisma.pickupCode.findFirst.mockResolvedValue({
        id: 10,
        guardianId: 2,
        codeHash: await bcrypt.hash('123456', 4),
        expiresAt: new Date(Date.now() - 60 * 1000),
        guardian: { name: 'Grace' },
      });

      await expect(service.verify(7, dto)).rejects.toThrow('Code expired');
      expect(prisma.pickupCode.update).toHaveBeenCalledWith({
        where: { id: 10 },
        data: { status: 'EXPIRED' },
      });
    });

    it('refuses an incorrect code', async () => {
      prisma.child.findUnique.mockResolvedValue({ id: 1, name: 'Amani' });
      prisma.pickupCode.findFirst.mockResolvedValue({
        id: 10,
        guardianId: 2,
        codeHash: await bcrypt.hash('999999', 4),
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
        guardian: { name: 'Grace' },
      });

      await expect(service.verify(7, dto)).rejects.toThrow('Incorrect code');
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('releases the child when the code is correct and valid', async () => {
      prisma.child.findUnique.mockResolvedValue({ id: 1, name: 'Amani' });
      prisma.pickupCode.findFirst.mockResolvedValue({
        id: 10,
        guardianId: 2,
        codeHash: await bcrypt.hash('123456', 4),
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
        guardian: {
          name: 'Grace',
          relationship: 'Aunt',
          phone: '0712345678',
          idLast4: '4821',
        },
      });

      const result = await service.verify(7, dto);

      expect(result.guardian.name).toBe('Grace');
      expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    });
  });
});