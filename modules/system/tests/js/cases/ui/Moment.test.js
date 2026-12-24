// Moment Timezone requires "moment" as a package, so point it at the copy that Winter bundles.
jest.mock('moment', () => jest.requireActual('../../../../assets/ui/vendor/moment/moment'));

const fs = require('fs');
const path = require('path');
const moment = require('moment');
require('../../../../assets/ui/vendor/moment/moment-timezone-with-data');
require('../../../../assets/ui/vendor/moment/locale/ar');

describe('The bundled Moment library', () => {
    it('converts dates to the Europe/Kyiv timezone', () => {
        const format = 'YYYY-MM-DD HH:mm';

        expect(moment.tz('2026-01-15 12:00', 'UTC').tz('Europe/Kyiv').format(format)).toBe('2026-01-15 14:00');
        expect(moment.tz('2026-07-01 22:30', 'UTC').tz('Europe/Kyiv').format(format)).toBe('2026-07-02 01:30');
    });

    it('formats Arabic dates with Western digits', () => {
        const date = moment.utc('2026-07-20 18:30').locale('ar');

        expect(date.format('D MMMM YYYY HH:mm')).toBe('20 يوليو 2026 18:30');
    });

    it.each([
        ['es-ar', '20 de mayo de 2026', 'hace 2 horas'],
        ['kr', '2026년 5월 20일', '2시간 전'],
        ['nb-no', '20. mai 2026', '2 timer siden'],
        ['pt-pt', '20 de maio de 2026', 'há 2 horas'],
        ['rs', '20. maj 2026.', 'pre 2 sata'],
        ['vn', '20 tháng 5 năm 2026', '2 giờ trước'],
    ])('translates dates for the "%s" backend locale', (locale, longDate, relative) => {
        // Run the files as browser scripts, as Moment loads missing locales from disk under Node.
        const window = {};
        const run = (file) => new Function('$', 'moment', fs.readFileSync(
            path.resolve(__dirname, '../../../../assets', file),
            'utf8'
        )).call(window, { extend: Object.assign }, window.moment);

        run('ui/vendor/moment/moment.js');
        run(`js/lang/lang.${locale}.js`);

        const date = window.moment.utc('2026-05-20 13:05').locale(locale);

        expect(date.locale()).toBe(locale);
        expect(date.format('LL')).toBe(longDate);
        expect(date.from(window.moment.utc('2026-05-20 15:05'))).toBe(relative);
    });
});
