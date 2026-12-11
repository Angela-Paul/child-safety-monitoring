import { IsInt } from 'class-validator';

export class CreatePickupCodeDto {
  @IsInt()
  childId: number;

  @IsInt()
  guardianId: number;
}