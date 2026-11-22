import {writeFileSync} from 'node:fs';
import path from 'node:path';
writeFileSync(path.resolve(import.meta.dirname,'../.local/stop'),'stop');
console.log('Отправлена команда корректного завершения АСНИ.');
