import FakeDom from '../../helpers/FakeDom';

describe('An image media finder', () => {
    const build = async (classes = '') => {
        const { window } = await FakeDom.new()
            .addScript([
                'modules/backend/assets/js/vendor/jquery.min.js',
                'modules/system/assets/ui/js/foundation.baseclass.js',
                'modules/system/assets/ui/js/foundation.controlutils.js',
                'modules/system/tests/js/fixtures/formWidget/FormWidgetStubs.js',
                'modules/backend/formwidgets/mediafinder/assets/js/mediafinder.js',
            ])
            .render(`
                <div
                    id="finder"
                    class="field-mediafinder is-image is-populated ${classes}"
                    data-mediafinder-mode="image"
                    data-thumbnail-width="200"
                    data-thumbnail-height="150"
                >
                    <img data-find-image src="">
                    <input type="hidden" value="/image.jpg" data-find-value>
                </div>
            `);
        const popup = jest.fn();

        window.$.wn.mediaManager = { popup };
        window.$('#finder').mediaFinder();

        return { image: window.document.querySelector('[data-find-image]'), popup };
    };

    it('limits both the width and the height of the image', async () => {
        const { image } = await build();

        expect(image.style.maxWidth).toBe('200px');
        expect(image.style.maxHeight).toBe('150px');
    });

    it('opens the media library when the image is clicked', async () => {
        const { image, popup } = await build();

        image.click();

        expect(popup).toHaveBeenCalledTimes(1);
    });

    it('does not open the media library in preview mode', async () => {
        const { image, popup } = await build('is-preview');

        image.click();

        expect(popup).not.toHaveBeenCalled();
    });
});
