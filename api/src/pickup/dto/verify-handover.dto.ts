import { IsInt, IsString, Matches } from 'class-validator';

export class VerifyHandoverDto {
  @IsInt()
  childId: number;

  @IsString()
  @Matches(/^\d{6}$/, { message: 'code must be exactly 6 digits' })
  code: string;
}