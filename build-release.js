'use strict';

const cp = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const root = __dirname;
const releaseUrl = 'https://github.com/DohmenICT/mcu/releases/download/catalog/';
const rideTubeApp = require('./ridetube/apps/jap_ridetube/app.json');
const rideTubeService = require('./ridetube/native/jap-ridetube-d/component.json');
const rideTubeTouch = require('./ridetube/native/mgu-render-id7-touch/component.json');
const pinnedRideTubeAssets = {
    'jap-node22@22.23.4.tgz': {
        size: 49203293,
        sha256: 'c62a8e2a3803b858b4d1020cb19746c8bd9ae8b753145f80c5adf7d781692743'
    },
    'mgu-render-id7-touch@1.4.0.tgz': {
        size: 3499,
        sha256: '74606000de4c70b4e81c72f39bfc7ff5d96b89cc22706e02d8fcb2bcd612df84'
    },
    'jap_ridetube.png': {
        size: 14570,
        sha256: 'afbf63c28de964d4f249f062bdbddf853fe1e676cc8d62f59028ea0f1c6a9876'
    }
};

const localSpecs = [
    { folder: 'waze', id: 'u11_waze_hud', kind: 'app', version: '0.1.2', title: 'Waze HUD (test)', description: 'Waze CarPlay-kaart op het HUD; getest op iX1 U11 OS8, vaste schermindeling.', requires: { 'u11-waze-hud': '0.1.0' } },
    { folder: 'waze', id: 'u11-waze-hud', kind: 'tool', version: '0.1.0', title: 'Waze HUD U11 helper', description: 'Schermuitsnede en HUD-uitvoer voor Waze HUD.', requires: { 'cluster-render': '0.6.9', 'mgu-deploy': '0.8.22' } },
    { folder: 'youtube', id: 'u11_youtube', kind: 'app', version: '0.1.4', title: 'YouTube (test - setup vereist)', description: 'Lokaal prototype: nog niet afspeelklaar. FFmpeg, yt-dlp, BMW-audio en voertuigsignalen moeten op de auto worden ingericht en getest.', requires: { 'u11-youtube': '0.1.4', 'mgu-render': '0.6.23' } },
    { folder: 'youtube', id: 'u11-youtube', kind: 'tool', version: '0.1.4', title: 'YouTube OS8 player (test)', description: 'Experimentele afspeelservice. Binaries en bevestigde audio-configuratie worden niet meegeleverd.', requires: { 'mgu-deploy': '0.8.22' } }
];

function digest(data) {
    return crypto.createHash('sha256').update(data).digest('hex');
}

function artifact(file) {
    const data = fs.readFileSync(file);
    const name = path.basename(file);
    return { name, url: releaseUrl + name, size: data.length, sha256: digest(data) };
}

function assertPinned(file) {
    const expected = pinnedRideTubeAssets[path.basename(file)];
    if (!expected) return;
    const actual = artifact(file);
    if (actual.size !== expected.size || actual.sha256 !== expected.sha256) {
        throw new Error(`${actual.name} does not match the pinned byte-identical upstream artifact`);
    }
}

function tarNames(file) {
    return cp.execFileSync('tar', ['-tzf', file], { encoding: 'utf8' }).split(/\r?\n/).filter(Boolean);
}

function tarJson(file, member) {
    return JSON.parse(cp.execFileSync('tar', ['-xOzf', file, member], { encoding: 'utf8' }));
}

function validateRideTubeApp(file) {
    const names = tarNames(file);
    if (names.some(name => name.includes('node_modules/oap-sdk'))) {
        throw new Error('RideTube release package contains BMW oap-sdk');
    }
    const packageJson = names.find(name => /(^|\/)package\.json$/.test(name) && !name.includes('node_modules/'));
    if (!packageJson) throw new Error('RideTube app package has no package.json');
    const metadata = tarJson(file, packageJson);
    if (metadata.name !== rideTubeApp.id || metadata.version !== rideTubeApp.version) {
        throw new Error(`RideTube app package must be ${rideTubeApp.id}@${rideTubeApp.version}`);
    }
    for (const hmi of rideTubeApp.mguHmi) {
        if (!names.some(name => name.includes(`/uiDescriptions/${hmi}/application.xml`))) {
            throw new Error(`RideTube app package has no ${hmi} RHMI description`);
        }
    }
}

function rideTubeEntries(artifacts, iconSha256) {
    return [
        {
            id: rideTubeApp.id,
            kind: 'app',
            title: rideTubeApp.title,
            description: rideTubeApp.description,
            version: rideTubeApp.version,
            artifact: artifacts.app,
            requires: {
                [rideTubeService.id]: rideTubeService.version,
                'mgu-render': '0.6.11',
                'mgu-inputgate': '1.1.0'
            },
            uninstallable: true,
            mguHmi: rideTubeApp.mguHmi,
            icon: 'jap_ridetube.png',
            iconSha256
        },
        {
            id: rideTubeService.id,
            kind: rideTubeService.kind,
            title: rideTubeService.title,
            description: rideTubeService.description,
            version: rideTubeService.version,
            artifact: artifacts.service,
            requires: rideTubeService.requires,
            uninstallable: true,
            mguHmi: rideTubeService.mguHmi
        },
        {
            id: rideTubeTouch.id,
            kind: rideTubeTouch.kind,
            title: rideTubeTouch.title,
            description: rideTubeTouch.description,
            version: rideTubeTouch.version,
            artifact: artifacts.touch,
            requires: rideTubeTouch.requires,
            uninstallable: true,
            mguHmi: rideTubeTouch.mguHmi,
            optional: true
        },
        {
            id: 'jap-node22',
            kind: 'tool',
            title: 'Node.js 22',
            description: "Node.js 22 LTS for the background services of Moonride and RideTube (BMW's apps keep the system Node 8)",
            version: '22.23.4',
            artifact: artifacts.node,
            requires: { 'mgu-deploy': '0.7.0' },
            uninstallable: true,
            mguHmi: ['ID7', 'ID8'],
            optional: true
        }
    ];
}

function rideTubeComponents(assetDir) {
    const names = {
        app: `${rideTubeApp.id}@${rideTubeApp.version}.tgz`,
        service: `${rideTubeService.id}@${rideTubeService.version}.tgz`,
        touch: `${rideTubeTouch.id}@${rideTubeTouch.version}.tgz`,
        node: 'jap-node22@22.23.4.tgz',
        icon: 'jap_ridetube.png'
    };
    const files = Object.fromEntries(Object.entries(names).map(([key, name]) => [key, path.join(assetDir, name)]));
    for (const [key, file] of Object.entries(files)) {
        if (!fs.existsSync(file)) throw new Error(`RideTube ${key} asset missing: ${file}`);
    }
    validateRideTubeApp(files.app);
    assertPinned(files.touch);
    assertPinned(files.node);
    assertPinned(files.icon);

    const artifacts = Object.fromEntries(['app', 'service', 'touch', 'node'].map(key => [key, artifact(files[key])]));
    const iconSha256 = artifact(files.icon).sha256;
    return {
        files: Object.values(files),
        components: rideTubeEntries(artifacts, iconSha256)
    };
}

function parseArgs(args) {
    if (!args.length) return {};
    if (args.length === 2 && args[0] === '--ridetube-assets') return { rideTubeAssets: path.resolve(args[1]) };
    throw new Error('Usage: node build-release.js [--ridetube-assets <ridetube/dist/release>]');
}

function main(args) {
    const options = parseArgs(args);
    const out = path.join(root, 'dist', 'release');
    fs.rmSync(out, { recursive: true, force: true });
    fs.mkdirSync(out, { recursive: true });
    for (const app of ['waze', 'youtube']) {
        cp.execFileSync(process.execPath, [path.join(root, app, 'build.js')], { cwd: root, stdio: 'inherit' });
    }
    const components = localSpecs.map(spec => {
        const name = `${spec.id}@${spec.version}.tgz`;
        const source = path.join(root, spec.folder, 'dist', name);
        fs.copyFileSync(source, path.join(out, name));
        const entry = Object.assign({}, spec, {
            mguHmi: ['ID8'],
            uninstallable: true,
            artifact: artifact(source)
        });
        delete entry.folder;
        if (spec.kind === 'app') entry.build = 'unit';
        return entry;
    });

    if (options.rideTubeAssets) {
        const rideTube = rideTubeComponents(options.rideTubeAssets);
        for (const file of rideTube.files) fs.copyFileSync(file, path.join(out, path.basename(file)));
        components.push(...rideTube.components);
    }

    const catalog = JSON.stringify({ schema: 2, components }, null, 2) + '\n';
    fs.writeFileSync(path.join(root, 'catalog.json'), catalog);
    fs.writeFileSync(path.join(out, 'catalog.json'), catalog);
    console.log(`Release assets prepared in ${path.relative(root, out)}. No SDK or private vehicle files included.`);
    if (!options.rideTubeAssets) {
        console.log('RideTube was not added: pass --ridetube-assets after producing its complete verified release set.');
    }
}

if (require.main === module) {
    try {
        main(process.argv.slice(2));
    } catch (error) {
        console.error(`build-release: ${error.message}`);
        process.exitCode = 1;
    }
}

module.exports = { artifact, parseArgs, rideTubeComponents, rideTubeEntries, validateRideTubeApp };
