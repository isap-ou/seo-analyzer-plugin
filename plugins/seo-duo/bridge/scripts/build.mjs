// Builds dist/server.mjs, one file with all dependencies, and dist/THIRD_PARTY_LICENSES.txt, the license texts of
// every package in that file. The bundle has no license comments of its own, so the texts are written here.
import { build } from 'esbuild';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const bridge = fileURLToPath(new URL('..', import.meta.url));

const { metafile } = await build({
    absWorkingDir: bridge,
    entryPoints: ['src/server.mjs'],
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node20',
    outfile: 'dist/server.mjs',
    legalComments: 'eof',
    minify: true,
    metafile: true,
    logLevel: 'info',
});

/** The package folder of an input path, for example node_modules/@scope/name or node_modules/a/node_modules/b. */
const packageFolder = (input) => {
    const parts = input.split('/');
    const last = parts.lastIndexOf('node_modules');

    if (last === -1) {
        return null;
    }

    const length = parts[last + 1]?.startsWith('@') ? 3 : 2;

    return parts.slice(0, last + length).join('/');
};

const folders = [...new Set(Object.keys(metafile.inputs).map(packageFolder).filter(Boolean))];
const packages = folders
    .map((folder) => {
        const directory = join(bridge, folder);
        const { name, version, license } = JSON.parse(readFileSync(join(directory, 'package.json'), 'utf8'));
        const licenseFile = readdirSync(directory).find((file) => /^licen[cs]e/i.test(file));

        // A bundled package without a license text cannot ship: stop the build and check the package by hand.
        if (!licenseFile) {
            throw new Error(`${name} ${version} has no license file. Add its license text before the release.`);
        }

        return { name, version, license, text: readFileSync(join(directory, licenseFile), 'utf8').trim() };
    })
    .sort((first, second) => first.name.localeCompare(second.name) || first.version.localeCompare(second.version));

const sections = packages.map(({ name, version, license, text }) =>
    [`${name} ${version}`, `License: ${license ?? 'see the package'}`, '', text].join('\n'),
);

writeFileSync(
    join(bridge, 'dist', 'THIRD_PARTY_LICENSES.txt'),
    [
        'Third-party software in dist/server.mjs of the SEO Duo bridge.',
        'Each package keeps its own license. The texts follow.',
        ...sections,
    ].join(`\n\n${'-'.repeat(72)}\n\n`) + '\n',
);

console.log(`Wrote the licenses of ${packages.length} packages to dist/THIRD_PARTY_LICENSES.txt.`);
