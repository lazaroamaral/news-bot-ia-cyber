import { defineConfig } from '@prisma/config';
import * as path from 'path';

export default defineConfig({
  schema: path.join(__dirname, 'prisma', 'schema.prisma'),
  migrate: {
    migrationsDir: path.join(__dirname, 'prisma', 'migrations'),
  },
  earlyAccess: true,
});