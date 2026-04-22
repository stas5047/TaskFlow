import { WeightsSumConstraint } from './update-project.dto';

describe('WeightsSumConstraint', () => {
  let constraint: WeightsSumConstraint;

  beforeEach(() => {
    constraint = new WeightsSumConstraint();
  });

  it('returns true for exact sum 1.0', () => {
    const dto = {
      urgency: 0.5,
      criticality: 0.3,
      dependencies: 0.2,
    };
    expect(constraint.validate(dto)).toBe(true);
  });

  it('returns false when sum is 1.01 (outside tolerance)', () => {
    const dto = {
      urgency: 0.5,
      criticality: 0.3,
      dependencies: 0.21,
    };
    expect(constraint.validate(dto)).toBe(false);
  });

  it('returns true for 0.1+0.2+0.7 (float precision within tolerance)', () => {
    const dto = {
      urgency: 0.1,
      criticality: 0.2,
      dependencies: 0.7,
    };
    expect(constraint.validate(dto)).toBe(true);
  });

  it('returns true for 0.333+0.334+0.333 = 1.000', () => {
    const dto = {
      urgency: 0.333,
      criticality: 0.334,
      dependencies: 0.333,
    };
    expect(constraint.validate(dto)).toBe(true);
  });
});
