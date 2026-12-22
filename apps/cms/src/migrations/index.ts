import * as migration_20261202_101520_initial_schema from './20261202_101520_initial_schema';
import * as migration_20261202_125454_phase3c_content_model from './20261202_125454_phase3c_content_model';
import * as migration_20261203_053247_phase4_migration_fields from './20261203_053247_phase4_migration_fields';
import * as migration_20261221_120000_phase6_2_saas_slug_reconciliation from './20261221_120000_phase6_2_saas_slug_reconciliation';

export const migrations = [
  {
    up: migration_20261202_101520_initial_schema.up,
    down: migration_20261202_101520_initial_schema.down,
    name: '20261202_101520_initial_schema',
  },
  {
    up: migration_20261202_125454_phase3c_content_model.up,
    down: migration_20261202_125454_phase3c_content_model.down,
    name: '20261202_125454_phase3c_content_model',
  },
  {
    up: migration_20261203_053247_phase4_migration_fields.up,
    down: migration_20261203_053247_phase4_migration_fields.down,
    name: '20261203_053247_phase4_migration_fields'
  },
  {
    up: migration_20261221_120000_phase6_2_saas_slug_reconciliation.up,
    down: migration_20261221_120000_phase6_2_saas_slug_reconciliation.down,
    name: '20261221_120000_phase6_2_saas_slug_reconciliation',
  },
];
