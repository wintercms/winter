import FakeDom from '../../helpers/FakeDom';

describe('The Media Manager crop popup', () => {
    it('leaves no document handlers behind when it closes', async () => {
        const { window } = await FakeDom.new()
            .addScript([
                'modules/backend/assets/js/vendor/jquery.min.js',
                'modules/system/assets/ui/js/foundation.baseclass.js',
                'modules/backend/assets/vendor/jcrop/js/jquery.Jcrop.js',
                'modules/backend/widgets/mediamanager/assets/js/mediamanager.imagecroppopup.js',
            ])
            .render('<div id="popup"><div id="image" style="width: 10px; height: 10px"></div></div>');
        const { $ } = window;
        const handlers = () => ($._data(window.document, 'events') || {}).touchstart;

        $.fn.select2 = $.fn.toolbar = function () { return this; };

        const popup = Object.create($.wn.mediaManager.imageCropPopup.prototype);
        popup.$popupElement = $('#popup');
        popup.jCrop = $.Jcrop('#image', { touchSupport: true });

        expect(handlers()).toHaveLength(1);

        popup.removeAttachedControls();

        expect(handlers()).toBeUndefined();
        expect(popup.jCrop).toBeNull();
    });
});
