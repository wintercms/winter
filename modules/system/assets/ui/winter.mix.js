/* eslint-disable */
const mix = require('laravel-mix');
const fs = require('fs');
const path = require('path');
/* eslint-enable */

// Copies the Storm UI vendor libraries from npm. To update one, change its version in modules/system/package.json, then follow "Updating a vendored library" in AGENTS.md
const packagePath = (name) => path.dirname(require.resolve(`${name}/package.json`));
const moment = packagePath('moment');
const momentTimezone = packagePath('moment-timezone');

mix.setPublicPath(__dirname);

mix
    .copy(
        [
            path.join(moment, 'moment.js'),
            path.join(moment, 'LICENSE'),
            path.join(momentTimezone, 'builds/moment-timezone-with-data.js'),
        ],
        path.join(__dirname, 'vendor/moment'),
    )
    .copy(path.join(moment, 'locale'), path.join(__dirname, 'vendor/moment/locale'))

    // Winter displays Arabic dates with Western digits, see https://github.com/octobercms/october/issues/5213
    .after(() => {
        const arabic = path.join(__dirname, 'vendor/moment/locale/ar.js');

        fs.writeFileSync(arabic, fs.readFileSync(arabic, 'utf8').replace(/(\d): '[٠-٩]'/g, "$1: '$1'"));
    });
