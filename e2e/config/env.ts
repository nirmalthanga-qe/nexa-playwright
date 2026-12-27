import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..', '..');

const appRoot = process.env.NEXA_APP_PATH
  ? path.resolve(projectRoot, process.env.NEXA_APP_PATH)
  : path.resolve(projectRoot, '..', 'nexa');

export const E2E_CONFIG = {
  projectRoot,
  appRoot,
  distIndexPath: path.join(appRoot, 'dist', 'index.html'),
  electronBin: process.env.NEXA_ELECTRON_BIN || undefined,
  defaultPin: process.env.NEXA_E2E_PIN ?? '123456',
  alternatePin: process.env.NEXA_E2E_ALT_PIN ?? '654321',
  invalidPin: '000000',
  wifiTestPort: Number(process.env.NEXA_E2E_WIFI_PORT ?? 4799),
  wifiTestPin: process.env.NEXA_E2E_WIFI_PIN ?? '8844',
  failOnPageError: process.env.NEXA_E2E_IGNORE_PAGE_ERRORS !== '1',
} as const;
