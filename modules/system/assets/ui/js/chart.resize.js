/*
 * Redraws Flot charts when the window is resized
 *
 * Flot's own resize plugin depends on jQuery Resize, which leaks memory.
 *
 * Dependences:
 * - Flot (jquery.flot.js)
 */

+function ($) { "use strict";

    $.plot.plugins.push({
        name: 'resize',
        version: '1.0',
        options: {},
        init: function(plot) {
            function onResize() {
                var placeholder = plot.getPlaceholder()

                // A hidden chart has no dimensions to draw with
                if (placeholder.width() == 0 || placeholder.height() == 0) {
                    return
                }

                plot.resize()
                plot.setupGrid()
                plot.draw()
            }

            plot.hooks.bindEvents.push(function() {
                $(window).on('resize', onResize)
            })

            plot.hooks.shutdown.push(function() {
                $(window).off('resize', onResize)
            })
        }
    })

}(window.jQuery);
