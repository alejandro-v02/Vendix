import 'dotenv/config';
import { resolve } from 'path';
import { config } from 'dotenv';
import { DataSource } from 'typeorm';
import { buildDataSourceOptions } from '../config/database.config';

// El .env vive en la raíz del monorepo.
config({ path: resolve(__dirname, '../../../../.env') });

export default new DataSource(buildDataSourceOptions(process.env));
