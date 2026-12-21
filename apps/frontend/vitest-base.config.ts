import { defineConfig } from 'vitest/config';

// Con muchos archivos en paralelo, las primeras pruebas tardan más de los 5 s por defecto.
export default defineConfig({
  test: { testTimeout: 20000 },
});
