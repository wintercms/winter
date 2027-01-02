import FakeDom from '../../helpers/FakeDom';

describe('A resized chart', () => {
    it('is redrawn until it is destroyed', async () => {
        const { window } = await FakeDom.new()
            .addScript([
                'modules/backend/assets/js/vendor/jquery.min.js',
                'modules/system/tests/js/fixtures/flot/FlotStub.js',
                'modules/system/assets/ui/js/chart.resize.js',
            ])
            .render('<div id="chart"></div>');
        const { $ } = window;
        const plot = {
            hooks: { bindEvents: [], shutdown: [] },
            getPlaceholder: () => $('#chart'),
            resize: jest.fn(),
            setupGrid: jest.fn(),
            draw: jest.fn(),
        };

        $.plot.plugins[0].init(plot);
        plot.hooks.bindEvents.forEach((hook) => hook());

        $(window).trigger('resize');
        expect(plot.draw).not.toHaveBeenCalled(); // The chart is hidden

        $('#chart').css({ width: 100, height: 100 });
        $(window).trigger('resize');
        expect(plot.resize).toHaveBeenCalledTimes(1);
        expect(plot.draw).toHaveBeenCalledTimes(1);

        plot.hooks.shutdown.forEach((hook) => hook());
        $(window).trigger('resize');
        expect(plot.draw).toHaveBeenCalledTimes(1);
    });
});
