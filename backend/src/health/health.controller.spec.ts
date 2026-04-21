import { HealthController } from './health.controller';

describe('HealthController', () => {
  let controller: HealthController;

  beforeEach(() => {
    controller = new HealthController();
  });

  it('returns service health status', () => {
    expect(controller.getHealth()).toEqual({ status: 'ok' });
  });
});
