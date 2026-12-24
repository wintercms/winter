/* eslint-disable */
const mix = require('laravel-mix');
const fs = require('fs');
const path = require('path');
/* eslint-enable */

// Copies the Storm UI vendor libraries from npm. To update one, change its version in modules/system/package.json, then follow "Updating a vendored library" in AGENTS.md
const npm = (name, file) => path.join(path.dirname(require.resolve(`${name}/package.json`)), file);
const vendor = (file) => path.join(__dirname, 'vendor', file);
const prettify = (file) => path.join(__dirname, '../vendor/prettify', file);

// Applies Winter's changes to a copied library, and stops the build when a new release no longer contains the code to change
const patch = (file, changes) => {
    const patched = changes.reduce((code, [original, replacement]) => {
        if (code.split(original).length !== 2) {
            throw new Error(`Cannot patch ${file}, as it does not contain this exactly once: ${original}`);
        }

        return code.replace(original, () => replacement);
    }, fs.readFileSync(vendor(file), 'utf8').replace(/\r\n/g, '\n'));

    fs.writeFileSync(vendor(file), patched);
};

mix.setPublicPath(__dirname);

mix
    .copy(
        ['dropdown', 'modal', 'tab', 'tooltip', 'transition'].map((plugin) => npm('bootstrap', `js/${plugin}.js`)),
        vendor('bootstrap/js'),
    )
    .copy(
        [
            npm('moment', 'moment.js'),
            npm('moment', 'LICENSE'),
            npm('moment-timezone', 'builds/moment-timezone-with-data.js'),
        ],
        vendor('moment'),
    )
    .copy(npm('flag-icon-css', 'flags'), vendor('flag-icon/flags'))
    .copy(npm('flag-icon-css', 'less'), vendor('flag-icon/less'))
    .copy(['LICENSE.txt', 'jquery.flot.js', 'jquery.flot.time.js'].map((file) => npm('flot', file)), vendor('flot'))
    .copy(npm('moment', 'locale'), vendor('moment/locale'))
    .copy(npm('jquery-mousewheel', 'jquery.mousewheel.js'), vendor('mousewheel/mousewheel.js'))
    .copy(npm('mustache', 'mustache.js'), vendor('mustache/mustache.js'))
    .copy(npm('pikaday', 'README.md'), vendor('pikaday/README.md'))
    .copy(npm('pikaday', 'css/pikaday.css'), vendor('pikaday/css/pikaday.css'))
    .copy([npm('pikaday', 'pikaday.js'), npm('pikaday', 'plugins/pikaday.jquery.js')], vendor('pikaday/js'))
    .copy(npm('jquery-sortable', 'source/js/jquery-sortable.js'), vendor('sortable/jquery-sortable.js'))
    .copy(npm('raphael', 'raphael.js'), vendor('raphael/raphael.js'))
    // Select2's styles are Winter's own
    .copy(npm('select2', 'dist/js/select2.full.js'), vendor('select2/js/select2.full.js'))
    .copy(npm('select2', 'dist/js/i18n/*.js'), vendor('select2/js/i18n'))
    .copy(npm('google-code-prettify', 'bin/prettify.min.js'), prettify('prettify.js'))
    .copy(npm('google-code-prettify', 'bin/prettify.min.css'), prettify('prettify.css'))
    .copy(npm('google-code-prettify', 'styles/desert.css'), prettify('theme-desert.css'))

    // Winter displays Arabic dates with Western digits, see https://github.com/octobercms/october/issues/5213
    .after(() => {
        const arabic = vendor('moment/locale/ar.js');

        fs.writeFileSync(arabic, fs.readFileSync(arabic, 'utf8').replace(/(\d): '[٠-٩]'/g, "$1: '$1'"));

        patch('sortable/jquery-sortable.js', [
            // Winter's own plugin in drag.sort.js is called "sortable"
            ["}(jQuery, window, 'sortable');", "}(jQuery, window, 'jqSortable');"],
            // Stop the page from scrolling while an item is dragged
            ['      $item.css(position)\n', '      $item.css(position)\n      event.preventDefault()\n'],
            // Preventing the default of a touch would stop taps on links and buttons inside an item
            ['        event.preventDefault()\n        return true', '        if (event.type.match(/^mouse/)) event.preventDefault()\n        return true'],
            // Touch events have their position in "touches"
            [
                'var o = e.originalEvent || e.originalEvent.touches && e.originalEvent.touches[0]',
                'var o = e.originalEvent,\n          t = (e.originalEvent.touches && e.originalEvent.touches[0]) || {}',
            ],
            ['left: e.pageX || o.pageX,', 'left: e.pageX || o.pageX || t.pageX,'],
            ['top: e.pageY || o.pageY\n', 'top: e.pageY || o.pageY || t.pageY\n'],
        ]);

        // Without a size, the flag's white background is not drawn
        ['1x1', '4x3'].forEach((shape) => patch(`flag-icon/flags/${shape}/gb-nir.svg`, [
            ['<rect fill="#fff"', '<rect width="100%" height="100%" fill="#fff"'],
        ]));

        // Pikaday's npm release marks its files as executable
        ['README.md', 'css/pikaday.css', 'js/pikaday.js', 'js/pikaday.jquery.js']
            .forEach((file) => fs.chmodSync(vendor(`pikaday/${file}`), 0o644));
    });
