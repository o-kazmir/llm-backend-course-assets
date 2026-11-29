import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateTicketDto {
  /** У справжньому сервісі адреса приходить з листа або сесії, а не з тіла запиту. */
  @IsEmail()
  customerEmail: string;

  @IsString()
  @MinLength(3)
  @MaxLength(4_000)
  message: string;
}
