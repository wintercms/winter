/*
 * Rich text editor preview
 *
 * The preview renders its value in a frame that is sandboxed without `allow-scripts`. This dresses that frame in the stylesheets of the page around it, so that the preview looks like the editor whatever skin is in use, and keeps it as tall as its content.
 *
 * Nothing here listens to events inside the frame: some browsers do not run listeners in a document whose sandbox disallows scripts.
 *
 * Data attributes:
 * - data-control="richeditor-preview" - enables the preview on an iframe
 */
+function ($) { "use strict";

    var RichEditorPreview = function(frame) {
        var self = this

        this.frame = frame
        this.width = 0
        this.isStyled = frame.hasAttribute('data-page-styles')

        frame.addEventListener('load', function() {
            self.syncTheme()
            self.fit()
            self.observeContent()
        })

        // Covers a resized window or panel, and a frame that gains its size when its tab or section is revealed
        if (window.ResizeObserver) {
            new ResizeObserver(function() {
                if (frame.offsetWidth !== self.width) {
                    self.fit()
                }
            }).observe(frame)

            this.contentObserver = new ResizeObserver(function() {
                self.fit()
            })
        }

        if (this.isStyled) {
            this.applyPageStyles()
        }

        this.fit()
    }

    /*
     * Replaces the frame's fallback styles with every stylesheet of this page, in the same order. The parsed document is inert, its scripts never run.
     */
    RichEditorPreview.prototype.applyPageStyles = function() {
        var doc = new DOMParser().parseFromString(this.frame.srcdoc, 'text/html'),
            reset = doc.querySelector('style[data-preview-reset]')

        doc.head.querySelectorAll('[data-preview-fallback]').forEach(function(element) {
            element.parentNode.removeChild(element)
        })

        document.querySelectorAll('link[rel~="stylesheet"], style').forEach(function(element) {
            doc.head.insertBefore(doc.importNode(element, true), reset)
        })

        doc.documentElement.className = document.documentElement.className

        this.frame.srcdoc = '<!DOCTYPE html>' + doc.documentElement.outerHTML
    }

    /*
     * Skins switch themes with a class on the root element
     */
    RichEditorPreview.prototype.syncTheme = function() {
        var doc = this.frame.contentDocument

        if (this.isStyled && doc && doc.documentElement) {
            doc.documentElement.className = document.documentElement.className
        }
    }

    /*
     * Content can change height by itself, such as a `details` element being opened. Each load brings a new document.
     */
    RichEditorPreview.prototype.observeContent = function() {
        var doc = this.frame.contentDocument

        if (this.contentObserver && doc && doc.body) {
            this.contentObserver.disconnect()
            this.contentObserver.observe(doc.body)
        }
    }

    RichEditorPreview.prototype.fit = function() {
        var frame = this.frame,
            doc = frame.contentDocument

        this.width = frame.offsetWidth

        // A hidden frame has no layout to measure
        if (!this.width || !doc || !doc.body) {
            return
        }

        var style = window.getComputedStyle(frame),
            chrome = frame.offsetHeight - frame.clientHeight + parseFloat(style.paddingTop) + parseFloat(style.paddingBottom),
            content

        if (this.isStyled) {
            content = doc.body.offsetHeight
        } else {
            // A full page document is measured from nothing, as it is never shorter than its frame
            frame.style.height = 0
            content = doc.documentElement.scrollHeight
        }

        frame.style.height = Math.ceil(content + chrome) + 'px'
    }

    // RICHEDITOR PREVIEW DATA-API
    // ===============

    $(document).render(function() {
        $('iframe[data-control="richeditor-preview"]').each(function() {
            if (!$.data(this, 'oc.richEditorPreview')) {
                $.data(this, 'oc.richEditorPreview', new RichEditorPreview(this))
            }
        })
    })

    new MutationObserver(function() {
        $('iframe[data-control="richeditor-preview"]').each(function() {
            var preview = $.data(this, 'oc.richEditorPreview')
            if (preview) {
                preview.syncTheme()
            }
        })
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })

}(window.jQuery);
