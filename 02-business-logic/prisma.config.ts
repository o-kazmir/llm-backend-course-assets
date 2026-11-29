import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations', seed: 'tsx prisma/seed.ts' },
  // prisma generate працює і без бази, тому порожній рядок не заважає першому npm install
  datasource: { url: process.env.DATABASE_URL ?? '' },
});
