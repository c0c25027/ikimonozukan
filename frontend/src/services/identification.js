import { IdentificationService } from './IdentificationService.js';
import { AiProvider } from './providers/AiProvider.js';
import { DemoProvider } from './providers/DemoProvider.js';

/**
 * 参考判定のサービスです。静的サイト版(vite build --mode pages)と完全版で、中身を差し替えます。
 * 条件はビルドのときに決まるため、静的サイト版には AI の通信のコードが入りません。
 */
export const identification = new IdentificationService(
  import.meta.env.MODE === 'pages' ? new DemoProvider() : new AiProvider('/api/identify'),
);
