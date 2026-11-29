import { IsString, MaxLength, MinLength } from 'class-validator';

export class TicketDto {
  @IsString()
  @MinLength(3)
  @MaxLength(4_000)
  message: string;
}
