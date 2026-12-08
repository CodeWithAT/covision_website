import * as migration_20261202_101520_initial_schema from './20261202_101520_initial_schema';
import * as migration_20261202_125454_phase3c_content_model from './20261202_125454_phase3c_content_model';
import * as migration_20261203_053247_phase4_migration_fields from './20261203_053247_phase4_migration_fields';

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
];
