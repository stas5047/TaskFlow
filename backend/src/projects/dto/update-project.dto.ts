import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  Validate,
  ValidateNested,
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
} from 'class-validator';

@ValidatorConstraint({ name: 'weightsSum', async: false })
export class WeightsSumConstraint implements ValidatorConstraintInterface {
  validate(
    value: UpdateProjectWeightsDto | number,
    args?: ValidationArguments,
  ): boolean {
    const dto = (args?.object as UpdateProjectWeightsDto | undefined) ?? value;
    if (
      typeof dto !== 'object' ||
      dto === null ||
      typeof dto.urgency !== 'number' ||
      typeof dto.criticality !== 'number' ||
      typeof dto.dependencies !== 'number'
    ) {
      return false;
    }

    const sum = dto.urgency + dto.criticality + dto.dependencies;
    return Math.abs(sum - 1.0) <= 0.001;
  }

  defaultMessage(): string {
    return 'Weights must sum to 1.0';
  }
}

export class UpdateProjectWeightsDto {
  @IsNumber()
  @Min(0)
  @Max(1)
  urgency: number;

  @IsNumber()
  @Min(0)
  @Max(1)
  criticality: number;

  @IsNumber()
  @Min(0)
  @Max(1)
  @Validate(WeightsSumConstraint)
  dependencies: number;
}

export class UpdateProjectDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @ApiProperty({ required: false, type: () => UpdateProjectWeightsDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => UpdateProjectWeightsDto)
  weights?: UpdateProjectWeightsDto;
}
