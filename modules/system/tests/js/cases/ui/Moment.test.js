// Moment Timezone requires "moment" as a package, but Winter bundles it as a vendor file.
jest.mock('moment', () => jest.requireActual('../../../../assets/ui/vendor/moment/moment'), { virtual: true });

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
});
