import '@testing-library/jest-dom';
import { afterEach } from 'vitest';
import { resetAiRuntimeConfigForTests } from '@/ai/runtime-config-store';

// API tests must never open or migrate the workspace's persistent database.
process.env.DATABASE_PATH = ':memory:';

afterEach(() => {
  resetAiRuntimeConfigForTests();
});
