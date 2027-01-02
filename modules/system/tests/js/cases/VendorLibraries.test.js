import fs from 'fs';
import path from 'path';

const modules = path.join(__dirname, '../../../..');
const storm = 'system/assets/ui/vendor';
const backend = 'backend/assets';
const prettify = 'system/assets/vendor/prettify';
const isotope = 'backend/widgets/reportcontainer/assets/vendor/isotope';

// Git may check files out with Windows line endings
const read = (file) => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');

describe('The vendor libraries copied from npm', () => {
    it.each([
        ['bootstrap/js/dropdown.js', `${storm}/bootstrap/js/dropdown.js`],
        ['bootstrap/js/modal.js', `${storm}/bootstrap/js/modal.js`],
        ['bootstrap/js/tab.js', `${storm}/bootstrap/js/tab.js`],
        ['bootstrap/js/tooltip.js', `${storm}/bootstrap/js/tooltip.js`],
        ['bootstrap/js/transition.js', `${storm}/bootstrap/js/transition.js`],
        ['diff/dist/diff.js', 'cms/assets/vendor/jsdiff/diff.js'],
        ['dropzone/dist/dropzone.js', `${backend}/vendor/dropzone/dropzone.js`],
        ['flag-icon-css/flags/1x1/ca.svg', `${storm}/flag-icon/flags/1x1/ca.svg`],
        ['flag-icon-css/flags/4x3/ca.svg', `${storm}/flag-icon/flags/4x3/ca.svg`],
        ['flag-icon-css/less/flag-icon-list.less', `${storm}/flag-icon/less/flag-icon-list.less`],
        ['flot/jquery.flot.js', `${storm}/flot/jquery.flot.js`],
        ['flot/jquery.flot.time.js', `${storm}/flot/jquery.flot.time.js`],
        ['google-code-prettify/bin/prettify.min.css', `${prettify}/prettify.css`],
        ['google-code-prettify/bin/prettify.min.js', `${prettify}/prettify.js`],
        ['google-code-prettify/styles/desert.css', `${prettify}/theme-desert.css`],
        ['isotope-layout/dist/isotope.pkgd.js', `${isotope}/jquery.isotope.js`],
        ['isotope-layout/dist/isotope.pkgd.min.js', `${isotope}/jquery.isotope.min.js`],
        ['jquery/dist/jquery.min.js', `${backend}/js/vendor/jquery.min.js`],
        ['jquery-jcrop/css/jquery.Jcrop.min.css', `${backend}/vendor/jcrop/css/jquery.Jcrop.min.css`],
        ['jquery-jcrop/js/jquery.Jcrop.js', `${backend}/vendor/jcrop/js/jquery.Jcrop.js`],
        ['jquery-mousewheel/jquery.mousewheel.js', `${storm}/mousewheel/mousewheel.js`],
        ['jquery.cookie/jquery.cookie.js', `${backend}/js/vendor/jquery.cookie.js`],
        ['moment/moment.js', `${storm}/moment/moment.js`],
        ['moment/locale/de.js', `${storm}/moment/locale/de.js`],
        ['moment-timezone/builds/moment-timezone-with-data.js', `${storm}/moment/moment-timezone-with-data.js`],
        ['mustache/mustache.js', `${storm}/mustache/mustache.js`],
        ['pikaday/css/pikaday.css', `${storm}/pikaday/css/pikaday.css`],
        ['pikaday/pikaday.js', `${storm}/pikaday/js/pikaday.js`],
        ['pikaday/plugins/pikaday.jquery.js', `${storm}/pikaday/js/pikaday.jquery.js`],
        ['raphael/raphael.js', `${storm}/raphael/raphael.js`],
        ['select2/dist/js/select2.full.js', `${storm}/select2/js/select2.full.js`],
        ['select2/dist/js/i18n/de.js', `${storm}/select2/js/i18n/de.js`],
    ])('includes %s unchanged', (source, bundled) => {
        // A plain comparison, as Jest takes minutes to print a diff of files this large
        expect(read(path.join(modules, bundled)) === read(require.resolve(source))).toBe(true);
    });

    it.each(['1x1', '4x3'])('keeps the white background of the Northern Ireland flag (%s)', (shape) => {
        const flag = read(path.join(modules, storm, `flag-icon/flags/${shape}/gb-nir.svg`));

        expect(flag).toContain('<rect width="100%" height="100%" fill="#fff"');
    });

    it('does not include executable files', () => {
        ['README.md', 'css/pikaday.css', 'js/pikaday.js', 'js/pikaday.jquery.js'].forEach((file) => {
            expect(fs.statSync(path.join(modules, storm, 'pikaday', file)).mode & 0o111).toBe(0);
        });
    });

    it('includes jQuery Migrate, on its own and combined with jQuery', () => {
        const jquery = read(require.resolve('jquery/dist/jquery.min.js'));
        const migrate = read(path.join(modules, backend, 'js/vendor/jquery-migrate.min.js'));

        expect(migrate).toContain('jQuery Migrate v3.4.1');
        expect(migrate).not.toContain('sourceMappingURL');
        expect(read(path.join(modules, backend, 'js/vendor/jquery-and-migrate.min.js')) === jquery + migrate).toBe(true);
    });
});
