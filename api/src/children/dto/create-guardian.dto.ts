import { IsNotEmpty, IsString, Matches } from 'class-validator';

export class CreateGuardianDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  phone: string;

  @IsString()
  @IsNotEmpty()
  relationship: string;

  @IsString()
  @Matches(/^\d{4}$/, { message: 'idLast4 must be exactly 4 digits' })
  idLast4: string;
}