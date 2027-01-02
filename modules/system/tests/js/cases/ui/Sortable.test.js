import FakeDom from '../../helpers/FakeDom';

describe('The sortable list', () => {
    const items = '<li><a href="#">First</a></li><li><a href="#">Second</a></li>';

    const render = async () => {
        const { window } = await FakeDom.new()
            .addScript([
                'modules/backend/assets/js/vendor/jquery.min.js',
                'modules/system/assets/ui/js/foundation.baseclass.js',
                'modules/system/assets/ui/js/foundation.controlutils.js',
                'modules/system/assets/ui/vendor/sortable/jquery-sortable.js',
                'modules/system/assets/ui/js/drag.sort.js',
            ])
            .render(`<ol id="list">${items}</ol>`);

        return window.$;
    };

    const send = ($, type, position) => {
        const link = $('#list a').get(0);
        const event = new link.ownerDocument.defaultView.Event(type, { bubbles: true, cancelable: true });

        link.dispatchEvent(Object.assign(event, { which: type.startsWith('mouse') ? 1 : 0, touches: [position] }));

        return event;
    };

    it('keeps the library apart from the Winter plugin of the same name', async () => {
        const $ = await render();

        $('#list').sortable();

        expect($('#list').data('jqSortable')).toBeDefined();
        expect($('#list').data('oc.sortable')).toBeDefined();
    });

    it('moves an item with the finger', async () => {
        const $ = await render();
        $('#list').sortable({ tweakCursorAdjustment: () => null });

        send($, 'touchstart', { pageX: 10, pageY: 10 });
        send($, 'touchmove', { pageX: 40, pageY: 60 });

        expect($('#list li').filter('.dragged').css(['left', 'top'])).toEqual({ left: '40px', top: '60px' });
    });

    it('lets a touch on a link through, but not a mouse press', async () => {
        const press = async (type) => {
            const $ = await render();
            $('#list').sortable();

            return send($, type, { pageX: 10, pageY: 10 });
        };

        expect((await press('touchstart')).defaultPrevented).toBe(false);
        expect((await press('mousedown')).defaultPrevented).toBe(true);
    });

    it('does not scroll the page during a drag with the default options', async () => {
        const $ = await render();
        $('#list').jqSortable();

        send($, 'touchstart', { pageX: 10, pageY: 10 });

        expect(send($, 'touchmove', { pageX: 40, pageY: 60 }).defaultPrevented).toBe(true);
    });
});
