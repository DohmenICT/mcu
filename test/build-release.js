'use strict';

const assert = require('assert');
const cp = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const release = require('../build-release');

assert.deepStrictEqual(release.parseArgs([]), {});
assert.throws(() => release.parseArgs(['--ridetube-assets']), /Usage/);

const entries = release.rideTubeEntries({
    app: { name: 'app' },
    service: { name: 'service' },
    touch: { name: 'touch' },
    node: { name: 'node' }
}, 'icon-hash');
const appEntry = entries.find(entry => entry.id === 'jap_ridetube');
const serviceEntry = entries.find(entry => entry.id === 'jap-ridetube-d');
const touchEntry = entries.find(entry => entry.id === 'mgu-render-id7-touch');
assert.deepStrictEqual(appEntry.mguHmi, ['ID7', 'ID8']);
assert.deepStrictEqual(serviceEntry.mguHmi, ['ID7', 'ID8']);
assert.strictEqual(appEntry.requires['jap-ridetube-d'], '0.5.10');
assert.strictEqual(appEntry.requires['mgu-inputgate'], '1.1.0');
assert.deepStrictEqual(touchEntry.mguHmi, ['ID7']);
assert.strictEqual(touchEntry.optional, true);

const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'mcu-ridetube-test-'));
try {
    const source = path.join(temporary, 'source');
    const packageRoot = path.join(source, 'package');
    fs.mkdirSync(path.join(packageRoot, 'rhmiData', 'uiDescriptions', 'ID7'), { recursive: true });
    fs.mkdirSync(path.join(packageRoot, 'rhmiData', 'uiDescriptions', 'ID8'), { recursive: true });
    fs.writeFileSync(path.join(packageRoot, 'package.json'), JSON.stringify({ name: 'jap_ridetube', version: '0.7.1' }));
    fs.writeFileSync(path.join(packageRoot, 'rhmiData', 'uiDescriptions', 'ID7', 'application.xml'), '<id7/>');
    fs.writeFileSync(path.join(packageRoot, 'rhmiData', 'uiDescriptions', 'ID8', 'application.xml'), '<id8/>');
    const app = path.join(temporary, 'jap_ridetube@0.7.1.tgz');
    cp.execFileSync('tar', ['-czf', app, '-C', source, 'package']);
    assert.doesNotThrow(() => release.validateRideTubeApp(app));

    fs.writeFileSync(path.join(packageRoot, 'package.json'), JSON.stringify({ name: 'jap_ridetube', version: '0.7.0' }));
    cp.execFileSync('tar', ['-czf', app, '-C', source, 'package']);
    assert.throws(() => release.validateRideTubeApp(app), /must be jap_ridetube@0.7.1/);

    fs.writeFileSync(path.join(packageRoot, 'package.json'), JSON.stringify({ name: 'jap_ridetube', version: '0.7.1' }));
    fs.mkdirSync(path.join(packageRoot, 'node_modules', 'oap-sdk'), { recursive: true });
    fs.writeFileSync(path.join(packageRoot, 'node_modules', 'oap-sdk', 'index.js'), '');
    cp.execFileSync('tar', ['-czf', app, '-C', source, 'package']);
    assert.throws(() => release.validateRideTubeApp(app), /contains BMW oap-sdk/);
} finally {
    fs.rmSync(temporary, { recursive: true, force: true });
}

console.log('build-release tests passed');
