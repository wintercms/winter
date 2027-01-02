import FakeDom from '../../helpers/FakeDom';

describe('The popup', () => {
    const open = async () => {
        const dom = await FakeDom.new()
            .addScript([
                'modules/backend/assets/js/vendor/jquery.min.js',
                'modules/system/assets/ui/vendor/bootstrap/js/transition.js',
                'modules/system/assets/ui/vendor/bootstrap/js/modal.js',
                'modules/system/assets/ui/js/foundation.baseclass.js',
                'modules/system/assets/ui/js/popup.js',
            ])
            .render('<div id="modal" tabindex="-1"></div><input id="other"><input id="search" class="select2-search__field"><input id="filter" class="popup-allow-focus">');

        dom.window.$('#modal').modal({ backdrop: false });

        return dom.window.document;
    };

    it.each(['search', 'filter'])('lets a %s field outside it take focus', async (id) => {
        const document = await open();

        document.getElementById(id).focus();

        expect(document.activeElement.id).toBe(id);
    });

    it('takes the focus back from any other field outside it', async () => {
        const document = await open();

        document.getElementById('other').focus();

        expect(document.activeElement.id).toBe('modal');
    });
});
