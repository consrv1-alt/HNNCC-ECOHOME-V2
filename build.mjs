
import { mkdirSync, cpSync, rmSync } from 'node:fs';

rmSync('public', {
    recursive: true,
    force: true
});

mkdirSync('public', {
    recursive: true
});

for (const file of ['index.html', 'admin', 'assets']) {
    cpSync(file, 'public/' + file, {
        recursive: true
    });
}

console.log('ECOHOME HNNCC V2.0 - Build successfully!');
