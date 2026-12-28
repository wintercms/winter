import FakeDom from '../../helpers/FakeDom';

describe('The Media Manager uploader', () => {
    const template = `
        <form>
            <div id="manager">
                <input data-type="current-folder" value="/docs">
                <div data-control="upload-ui" class="hide">
                    <h5 data-label="file-number-and-progress" data-message-template="" data-success-template=""></h5>
                    <div data-control="upload-progress-bar"></div>
                </div>
                <script type="text/template" data-control="upload-conflict-template">
                    <ul data-control="conflict-list"></ul>
                    <button data-resolution="keep"></button>
                    <button data-resolution="replace"></button>
                    <button data-dismiss="popup"></button>
                </script>
            </div>
        </form>`;

    /**
     * Adds files to the uploader of a server that reports the given conflicts, by file index.
     */
    const add = async (names, conflicts) => {
        const { window } = await FakeDom.new()
            .addScript([
                'modules/backend/assets/js/vendor/jquery.min.js',
                'modules/backend/assets/vendor/dropzone/dropzone.js',
                'modules/system/assets/ui/vendor/bootstrap/js/transition.js',
                'modules/system/assets/ui/vendor/bootstrap/js/modal.js',
                'modules/system/assets/ui/js/foundation.baseclass.js',
                'modules/system/assets/ui/js/foundation.controlutils.js',
                'modules/system/assets/ui/js/popup.js',
                'modules/backend/widgets/mediamanager/assets/js/mediamanager.js',
            ])
            .render(template);
        const { $ } = window;
        const sent = [];
        const checks = [];

        $.support.transition = false;
        window.Snowboard = { globalEvent: () => {} };
        window.XMLHttpRequest = class {
            constructor() { this.upload = {}; }

            open() {}

            setRequestHeader() {}

            getResponseHeader() { return 'application/json'; }

            send(data) {
                sent.push([data.get('file_data').name, data.get('path'), data.get('replace_existing')]);
                setTimeout(() => {
                    Object.assign(this, { readyState: 4, status: 200, responseText: '{}' });
                    this.onload();
                });
            }
        };
        $.fn.request = (handler, { data }) => {
            checks.push(data);
            return $.Deferred().resolve({ conflicts });
        };

        const manager = Object.create($.fn.mediaManager.Constructor.prototype);
        Object.assign(manager, {
            $el: $('#manager'),
            $form: $('form'),
            options: { alias: 'manager', url: '/' },
            itemListElement: window.document.body,
            pendingUploads: [],
            proxiedMethods: {},
            refresh: jest.fn(),
        });
        manager.initUploader();
        names.forEach((name) => manager.dropzone.addFile(new window.File(['x'], name)));

        const settle = () => new Promise((resolve) => { setTimeout(resolve, 400); });
        await settle();

        return {
            $,
            window,
            manager,
            sent,
            checks,
            answer: async (selector) => {
                $(selector).trigger('click');
                await settle();
            },
        };
    };

    it('uploads without asking when no name is taken', async () => {
        const { $, sent, checks } = await add(['a.txt', 'b.txt'], {});

        expect(checks).toEqual([{ path: '/docs', names: ['a.txt', 'b.txt'] }]);
        expect($('[data-resolution]')).toHaveLength(0);
        expect(sent).toEqual([['a.txt', '/docs', null], ['b.txt', '/docs', null]]);
    });

    it('holds back only the files whose name is taken until the user answers', async () => {
        const { $, sent, answer } = await add(['a.txt', 'b.txt'], { 0: 'a.txt' });

        expect($('[data-control="conflict-list"]').text()).toBe('a.txt');
        expect(sent).toEqual([['b.txt', '/docs', null]]);

        await answer('[data-resolution="keep"]');

        expect(sent.slice(1)).toEqual([['a.txt', '/docs', null]]);
    });

    it('replaces an existing file once when several files take its name', async () => {
        const { sent, answer } = await add(['a (1).txt', 'a [1].txt'], { 0: 'a-1.txt', 1: 'a-1.txt' });

        await answer('[data-resolution="replace"]');

        expect(sent).toEqual([['a (1).txt', '/docs', '1'], ['a [1].txt', '/docs', null]]);
    });

    it('uploads to the folder the files were added to', async () => {
        const { $, sent, answer } = await add(['a.txt'], { 0: 'a.txt' });

        $('[data-type="current-folder"]').val('/other');
        await answer('[data-resolution="replace"]');

        expect(sent).toEqual([['a.txt', '/docs', '1']]);
    });

    it('drops the conflicting files and shows the uploaded ones when the user cancels', async () => {
        const { $, manager, sent, answer } = await add(['a.txt', 'b.txt'], { 0: 'a.txt' });

        expect(manager.refresh).not.toHaveBeenCalled();

        await answer('[data-dismiss="popup"]');

        expect(sent).toEqual([['b.txt', '/docs', null]]);
        expect(manager.refresh).toHaveBeenCalledTimes(1);
        expect($('[data-control="upload-ui"]').hasClass('hide')).toBe(true);
    });

    it('keeps the upload controls when other files are still being checked', async () => {
        const { $, window, manager, answer } = await add(['a.txt'], { 0: 'a.txt' });

        $.fn.request = () => $.Deferred();
        manager.dropzone.addFile(new window.File(['x'], 'b.txt'));
        await answer('[data-dismiss="popup"]');

        expect($('[data-control="upload-ui"]').hasClass('hide')).toBe(false);
    });
});
