// Builds seo-duo-<version>.mcpb for Claude Desktop from mcpb/manifest.json and the bundled dist/server.mjs.
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const bridge = fileURLToPath(new URL('..', import.meta.url));
const plugin = join(bridge, '..');
const repository = join(plugin, '..', '..');
const manifestFile = join(plugin, 'mcpb', 'manifest.json');
const versionOf = (file) => JSON.parse(readFileSync(file, 'utf8')).version;
const version = versionOf(join(bridge, 'package.json'));

// The plugin, the bridge and the extension ship the same bridge, so they must have the same version.
for (const file of [manifestFile, join(plugin, '.claude-plugin', 'plugin.json')]) {
    if (versionOf(file) !== version) {
        throw new Error(`${file} has version ${versionOf(file)}, bridge/package.json has ${version}.`);
    }
}

const mcpb = join(bridge, 'node_modules', '.bin', 'mcpb');
const staging = mkdtempSync(join(tmpdir(), 'seo-duo-mcpb-'));
const output = join(bridge, `seo-duo-${version}.mcpb`);

try {
    mkdirSync(join(staging, 'server'));
    copyFileSync(manifestFile, join(staging, 'manifest.json'));
    copyFileSync(join(bridge, 'dist', 'server.mjs'), join(staging, 'server', 'server.mjs'));
    copyFileSync(join(bridge, 'dist', 'THIRD_PARTY_LICENSES.txt'), join(staging, 'THIRD_PARTY_LICENSES.txt'));
    copyFileSync(join(repository, 'LICENSE'), join(staging, 'LICENSE'));
    copyFileSync(join(repository, 'NOTICE'), join(staging, 'NOTICE'));
    execFileSync(mcpb, ['validate', join(staging, 'manifest.json')], { stdio: 'inherit' });
    execFileSync(mcpb, ['pack', staging, output], { stdio: 'inherit' });
} finally {
    rmSync(staging, { recursive: true, force: true });
}
