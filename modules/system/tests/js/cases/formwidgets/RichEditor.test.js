import FakeDom from '../../helpers/FakeDom';

jest.setTimeout(10000);

describe('Rich editor form widget (Jodit)', function () {
    function boot() {
        return FakeDom
            .new('', {
                beforeParse: function (window) {
                    window.focus = function () {};
                    Object.defineProperty(window.HTMLElement.prototype, 'innerText', {
                        get: function () {
                            return this.textContent;
                        },
                        set: function (value) {
                            this.textContent = value;
                        },
                    });
                    window.globalEvents = [];
                    window.ocSanitize = function (html) {
                        return html;
                    };
                    window.Snowboard = {
                        globalEvent: function (name, widget) {
                            window.globalEvents.push([name, widget]);
                        },
                    };
                },
            })
            .addScript([
                'modules/backend/assets/js/vendor/jquery.min.js',
                'modules/system/assets/ui/js/foundation.baseclass.js',
                'modules/system/assets/ui/js/foundation.controlutils.js',
                'modules/system/tests/js/fixtures/formWidget/FormWidgetStubs.js',
                'modules/backend/assets/js/winter.lang.js',
                'modules/system/assets/js/lang/lang.en.js',
                'modules/system/assets/js/lang/lang.de.js',
                'modules/backend/formwidgets/richeditor/assets/js/build-min.js',
                'modules/backend/formwidgets/richeditor/assets/js/froala.js',
                'modules/backend/formwidgets/richeditor/assets/js/richeditor.js',
            ])
            .render();
    }

    function widgetHtml(attributes, value) {
        return '<form><div id="editor" class="field-richeditor size-large" data-control="richeditor"'
            + ' data-upload-handler="formRte::onUpload" data-links-handler="formRte::onLoadPageLinksForm" '
            + (attributes || '') + '>'
            + '<textarea name="content" id="content" placeholder="Write here">' + (value || '') + '</textarea>'
            + '<div class="height-indicator"></div>'
            + '</div></form>';
    }

    /*
     * Boots a page, lets `setup` register third-party code (as plugin scripts do at load time), then adds the widget
     * markup and starts the editor.
     */
    function make(attributes, value, setup) {
        return boot().then(function (dom) {
            var window = dom.window;
            var $ = window.jQuery;

            if (setup) {
                setup(window, $);
            }

            $('body').append(widgetHtml(attributes, value));
            $('#editor').richEditor();

            return {
                window: window,
                $: $,
                widget: $('#editor').data('oc.richEditor'),
            };
        });
    }

    function run(done, attributes, value, setup, assertions) {
        make(attributes, value, setup).then(function (page) {
            try {
                assertions(page);
                done();
            } catch (e) {
                done(e);
            }
        }, done);
    }

    describe('jQuery API', function () {
        it('starts Jodit on the textarea and stores the widget under oc.richEditor', function (done) {
            run(done, '', '<p>Hello</p>', null, function (page) {
                expect(page.widget).toBeTruthy();
                expect(page.widget.getElement().attr('id')).toBe('editor');
                expect(page.widget.getTextarea().attr('name')).toBe('content');
                expect(page.$('#editor .jodit-container').length).toBe(1);
                expect(page.widget.getContent()).toBe('<p>Hello</p>');
            });
        });

        it('calls methods through $.fn.richEditor and returns their values', function (done) {
            run(done, '', '<p>Hello</p>', null, function (page) {
                page.$('#editor').richEditor('setContent', '<p>Changed</p>');

                expect(page.$('#editor').richEditor('getContent')).toBe('<p>Changed</p>');
                expect(page.widget.isCodeViewActive()).toBe(false);
            });
        });

        it('fires init.oc.richeditor and the Snowboard init event', function (done) {
            var seen = [];

            run(done, '', '', function (window, $) {
                $(window.document).on('init.oc.richeditor', 'textarea', function (ev, widget) {
                    seen.push(widget);
                });
            }, function (page) {
                expect(seen).toEqual([page.widget]);
                expect(page.window.globalEvents).toEqual([
                    ['formwidgets.richeditor.beforeInit', page.widget],
                    ['formwidgets.richeditor.init', page.widget],
                ]);
            });
        });

        it('lets a plugin change the Jodit options in the Snowboard beforeInit event', function (done) {
            run(done, 'data-toolbar-buttons="bold"', '', function (window) {
                window.Snowboard.globalEvent = function (name, widget, options) {
                    if (name === 'formwidgets.richeditor.beforeInit') {
                        options.buttons.push('italic');
                        options.spellcheck = false;
                    }
                };
            }, function (page) {
                expect(page.widget.editor.jodit.o.buttons).toEqual(['bold', 'italic']);
                expect(page.widget.editor.jodit.o.spellcheck).toBe(false);
            });
        });

        it('fires setContent.oc.richeditor when content is set', function (done) {
            var seen = 0;

            run(done, '', '', null, function (page) {
                page.widget.getTextarea().on('setContent.oc.richeditor', function () {
                    seen++;
                });
                page.widget.setContent('<p>x</p>');

                expect(seen).toBe(1);
            });
        });

        it('lets syncContent.oc.richeditor listeners rewrite the saved HTML', function (done) {
            run(done, '', '<p>keep</p>', null, function (page) {
                page.widget.getTextarea().on('syncContent.oc.richeditor', function (ev, widget, container) {
                    container.html = container.html.replace('keep', 'rewritten');
                });

                page.widget.syncContent();

                expect(page.widget.getContent()).toBe('<p>rewritten</p>');
                expect(page.widget.getTextarea().val()).toBe('<p>rewritten</p>');
            });
        });

        it('writes the content to the textarea before an AJAX request', function (done) {
            run(done, '', '<p>a</p>', null, function (page) {
                page.widget.editor.jodit.value = '<p>typed</p>';
                page.widget.getTextarea().val('stale');

                page.$('form').trigger('oc.beforeRequest');

                expect(page.widget.getTextarea().val()).toBe('<p>typed</p>');
            });
        });

        it('saves HTML typed in the source view before an AJAX request', function (done) {
            run(done, '', '<p>a</p>', null, function (page) {
                var jodit = page.widget.editor.jodit;
                jodit.setMode(page.window.Jodit.constants.MODE_SOURCE);
                page.$('#editor .jodit-source textarea').val('<p>from source</p>');

                expect(page.widget.isCodeViewActive()).toBe(true);
                page.$('form').trigger('oc.beforeRequest');

                expect(page.widget.getTextarea().val()).toBe('<p>from source</p>');
            });
        });

        it('triggers change on the textarea when the content changes', function (done) {
            var changes = 0;

            run(done, '', '', null, function (page) {
                page.widget.getTextarea().on('change', function () {
                    changes++;
                });
                page.widget.syncContent();

                expect(changes).toBe(1);
            });
        });

        it('inserts HTML at the cursor', function (done) {
            run(done, '', '<p>a</p>', null, function (page) {
                page.widget.insertHtml('<em>b</em>');

                expect(page.widget.getContent()).toContain('<em>b</em>');
            });
        });

        it('disposes on dispose-control and restores the textarea', function (done) {
            run(done, '', '<p>bye</p>', null, function (page) {
                page.$('#editor').trigger('dispose-control');

                expect(page.$('#editor').data('oc.richEditor')).toBeUndefined();
                expect(page.$('#editor .jodit-container').length).toBe(0);
                expect(page.$('#content').val()).toBe('<p>bye</p>');
                expect(page.$('#content').data('froala.editor')).toBeUndefined();
            });
        });
    });

    describe('options', function () {
        it('maps Froala toolbar button names to Jodit buttons', function (done) {
            run(done, 'data-toolbar-buttons="bold,italic,strikeThrough,|,formatUL,insertLink,html"', '', null,
                function (page) {
                    expect(page.widget.editor.jodit.o.buttons).toEqual(
                        ['bold', 'italic', 'strikethrough', '|', 'ul', 'link', 'pageLinks', 'source']
                    );
                });
        });

        it('maps the buttons of the Froala plugins Winter bundled, and print and special characters', function (done) {
            var warnings = [];

            run(done, 'data-toolbar-buttons="inlineStyle,inlineClass,emoticons,specialCharacters,print"', '',
                function (window) {
                    window.console.warn = function (message) {
                        warnings.push(message);
                    };
                }, function (page) {
                    expect(page.widget.editor.jodit.o.buttons).toEqual(
                        ['inlineStyle', 'classSpan', 'emoticons', 'symbols', 'print']
                    );
                    expect(warnings).toEqual([]);
                });
        });

        it('maps the single alignment buttons of Froala', function (done) {
            run(done, 'data-toolbar-buttons="alignLeft,alignCenter,alignRight,alignJustify"', '', null, function (page) {
                expect(page.widget.editor.jodit.o.buttons).toEqual(['left', 'center', 'right', 'justify']);
            });
        });

        it('accepts the names of Jodit\'s own buttons, skips empty names and warns about names neither editor has', function (done) {
            var warnings = [];

            run(done, 'data-toolbar-buttons="find,copyformat,,lineHeight,bold,nonsense"', '', function (window) {
                window.console.warn = function (message) {
                    warnings.push(message);
                };
            }, function (page) {
                expect(page.widget.editor.jodit.o.buttons).toEqual(['find', 'copyformat', 'lineHeight', 'bold']);
                expect(warnings.length).toBe(1);
                expect(warnings[0]).toContain('"nonsense"');
            });
        });

        it('builds the same toolbar from the Jodit names of the buttons as from their Froala names', function (done) {
            var froala = 'undo,redo,bold,italic,underline,strikeThrough,subscript,superscript,clearFormatting,selectAll,'
                    + 'paragraphFormat,paragraphStyle,inlineStyle,inlineClass,fontFamily,fontSize,color,emoticons,-,'
                    + 'align,alignLeft,alignCenter,alignRight,alignJustify,formatOL,formatUL,outdent,indent,quote,'
                    + 'insertHR,|,insertLink,insertImage,insertVideo,insertAudio,insertFile,insertTable,'
                    + 'specialCharacters,print,html,fullscreen',
                jodit = 'undo,redo,bold,italic,underline,strikethrough,subscript,superscript,eraser,selectall,'
                    + 'paragraph,paragraphStyle,inlineStyle,classSpan,font,fontsize,brush,emoticons,-,'
                    + 'align,left,center,right,justify,ol,ul,outdent,indent,quote,'
                    + 'hr,|,link,image,video,audio,file,table,'
                    + 'symbols,print,source,fullsize',
                expected = ['undo', 'redo', 'bold', 'italic', 'underline', 'strikethrough', 'subscript', 'superscript',
                    'eraser', 'selectall', 'paragraph', 'paragraphStyle', 'inlineStyle', 'classSpan', 'font', 'fontsize',
                    'brush', 'emoticons', '\n', 'align', 'left', 'center', 'right', 'justify', 'ol', 'ul', 'outdent',
                    'indent', 'quote', 'hr', '|', 'link', 'pageLinks', 'image', 'video', 'audio', 'file', 'table',
                    'symbols', 'print', 'source', 'fullsize'];

            run(function (error) {
                if (error) {
                    done(error);
                    return;
                }

                run(done, 'data-use-media-manager="true" data-toolbar-buttons="' + jodit + '"', '', null, function (page) {
                    expect(page.widget.editor.jodit.o.buttons).toEqual(expected);
                });
            }, 'data-use-media-manager="true" data-toolbar-buttons="' + froala + '"', '', null, function (page) {
                expect(page.widget.editor.jodit.o.buttons).toEqual(expected);
            });
        });

        it('shows a button once when the toolbar list names it again, as Froala did', function (done) {
            run(done, 'data-toolbar-buttons="selectAll,|,bold,|,selectAll,html"', '', null, function (page) {
                expect(page.widget.editor.jodit.o.buttons).toEqual(['selectall', '|', 'bold', '|', 'source']);
            });
        });

        it('lists the inline classes of Froala, or those a plugin set in the Froala defaults', function (done) {
            run(done, '', '', null, function (page) {
                expect(page.widget.editor.jodit.o.controls.classSpan.list).toEqual({
                    'fr-class-code': 'Code',
                    'fr-class-highlighted': 'Highlighted',
                    'fr-class-transparency': 'Transparent',
                });
            });
        });

        it('applies a Froala inline style to the selected text', function (done) {
            run(done, '', '<p>abc</p>', null, function (page) {
                var jodit = page.widget.editor.jodit;
                jodit.s.select(jodit.editor.querySelector('p').firstChild);
                jodit.o.controls.inlineStyle.childExec(jodit, null, {control: {args: ['Big Red']}});

                expect(page.widget.getContent()).toBe('<p><span style="font-size: 20px; color: red;">abc</span></p>');
                expect(jodit.o.controls.inlineStyle.childTemplate(jodit, 'Big Red', 'Big Red'))
                    .toBe('<span style="font-size: 20px; color: red;">Big Red</span>');
            });
        });

        it('nests the block at the cursor in a quote, and takes a quote level away, as Froala did', function (done) {
            run(done, '', '<p>a</p>', null, function (page) {
                var jodit = page.widget.editor.jodit,
                    quote = function (change) {
                        jodit.s.setCursorIn(jodit.editor.querySelector('p'));
                        jodit.o.controls.quote.childExec(jodit, null, {control: {args: [change]}});
                    };

                quote('increase');
                expect(page.widget.getContent()).toBe('<blockquote><p>a</p></blockquote>');
                quote('increase');
                expect(page.widget.getContent()).toBe('<blockquote><blockquote><p>a</p></blockquote></blockquote>');
                quote('decrease');
                quote('decrease');
                expect(page.widget.getContent()).toBe('<p>a</p>');
            });
        });

        it('opens the list of a dropdown from the whole button rather than run it', function (done) {
            run(done, 'data-toolbar-buttons="paragraphStyle,quote,classSpan,inlineStyle,brush,paragraph"', '<p>a</p>', null, function (page) {
                var jodit = page.widget.editor.jodit,
                    lists = jodit.o.popup.cells.concat(jodit.o.popup.img).filter(function (control) {
                        return control.list;
                    });

                jodit.s.setCursorIn(jodit.editor.querySelector('p'));

                ['paragraphStyle', 'quote', 'classSpan', 'inlineStyle', 'brush', 'paragraph'].forEach(function (name) {
                    var button = jodit.container.querySelector('.jodit-toolbar-button_' + name + ' .jodit-toolbar-button__button');

                    page.$(page.window.document.body).find('.jodit-popup').remove();
                    button.dispatchEvent(new page.window.MouseEvent('click', { bubbles: true }));

                    expect([name, page.window.document.querySelectorAll('.jodit-popup').length]).toEqual([name, 1]);
                });

                // The dropdowns of the table and image popups run only for an item of their list
                expect(lists.filter(function (control) {
                    return control.exec;
                }).map(function (control) {
                    return control.name;
                })).toEqual([]);

                expect(page.widget.getContent()).toBe('<p>a</p>');
            });
        });

        it('inserts the emoticon chosen in the emoticons popup as text', function (done) {
            run(done, '', '<p>a</p>', null, function (page) {
                var jodit = page.widget.editor.jodit,
                    closed = false;
                jodit.s.setCursorIn(jodit.editor.querySelector('p'), false);
                var popup = jodit.o.controls.emoticons.popup(jodit, null, function () {
                    closed = true;
                });

                expect(popup.querySelectorAll('.richeditor-emoticon').length).toBe(56);
                page.$(popup).find('.richeditor-emoticon').first().trigger('click');

                expect(closed).toBe(true);
                expect(page.widget.getContent()).toBe('<p>a\u{1F600}</p>');
            });
        });

        it('shows the default toolbar when the field names no buttons', function (done) {
            run(done, '', '', null, function (page) {
                expect(page.widget.editor.jodit.o.buttons).toEqual(['paragraph', 'paragraphStyle', 'quote', 'bold',
                    'italic', 'align', 'ol', 'ul', 'table', 'link', 'pageLinks', 'image', 'video', 'audio', 'file', 'hr',
                    'fullsize', 'source']);
            });
        });

        it('reads the default toolbar from $.oc.richEditorButtons when it is changed at load time', function (done) {
            run(done, '', '', function (window, $) {
                $.oc.richEditorButtons.splice(0, $.oc.richEditorButtons.length, 'bold', 'underline');
            }, function (page) {
                expect(page.widget.editor.jodit.o.buttons).toEqual(['bold', 'underline']);
            });
        });

        it('adds a Browse tab to the image, file and video popups when the user may use the Media Manager', function (done) {
            run(done, 'data-use-media-manager="true" data-toolbar-buttons="insertImage,insertFile,insertVideo,insertAudio"', '', null,
                function (page) {
                    var jodit = page.widget.editor.jodit,
                        tabs = function (name) {
                            return page.$(jodit.o.controls[name].popup(jodit, null, function () {}))
                                .find('.jodit-tabs__buttons > *').map(function () {
                                    return page.$(this).text().trim();
                                }).get();
                        };

                    // As in Froala, Browse is a tab of these popups rather than a toolbar button of its own
                    expect(jodit.o.buttons).toEqual(['image', 'file', 'video', 'audio']);
                    expect(tabs('image')).toEqual(['Upload', 'URL', 'Browse']);
                    expect(tabs('file')).toEqual(['Upload', 'URL', 'Browse']);
                    expect(tabs('video')).toEqual(['Link', 'Code', 'Browse']);
                });
        });

        it('has no Browse tab when the user may not use the Media Manager', function (done) {
            run(done, 'data-toolbar-buttons="insertImage"', '', null, function (page) {
                var jodit = page.widget.editor.jodit,
                    $popup = page.$(jodit.o.controls.image.popup(jodit, null, function () {}));

                expect($popup.find('.jodit-tabs__buttons > *').map(function () {
                    return page.$(this).text().trim();
                }).get()).toEqual(['Upload', 'URL']);
            });
        });

        it('closes the popup and inserts the image chosen in the Media Manager from the Browse tab', function (done) {
            run(done, 'data-use-media-manager="true"', '<p>ab</p>', null, function (page) {
                var jodit = page.widget.editor.jodit,
                    closed = false,
                    mediaManager = null;

                page.$.wn.mediaManager = {
                    popup: function (options) {
                        mediaManager = options;
                    }
                };
                jodit.s.setCursorIn(jodit.editor.querySelector('p'), false);
                jodit.s.sel.collapse(jodit.editor.querySelector('p').firstChild, 1);

                page.$(jodit.o.controls.image.popup(jodit, null, function () {
                    closed = true;
                })).find('.jodit-tabs__buttons > *').last().trigger('click');

                expect(closed).toBe(true);
                mediaManager.onInsert.call({ hide: function () {} }, [
                    { documentType: 'image', publicUrl: '/storage/app/media/a.png', title: 'a.png' }
                ]);
                expect(page.widget.getContent()).toBe('<p>a<img src="/storage/app/media/a.png">b</p>');
            });
        });

        it('starts read-only when the field is read-only', function (done) {
            run(done, 'data-read-only="true"', '<p>locked</p>', null, function (page) {
                expect(page.widget.editor.jodit.getReadOnly()).toBe(true);
            });
        });

        it('uses the paragraph formats from the editor settings', function (done) {
            run(done, 'data-paragraph-format="{&quot;N&quot;:&quot;Normal&quot;,&quot;H2&quot;:&quot;Title&quot;}"', '',
                null, function (page) {
                    expect(page.widget.editor.jodit.o.controls.paragraph.list).toEqual({p: 'Normal', h2: 'Title'});
                });
        });

        it('uploads to the widget upload handler with the CSRF token', function (done) {
            run(done, '', '', function (window, $) {
                $('head').append('<meta name="csrf-token" content="tok">');
            }, function (page) {
                var uploader = page.widget.editor.jodit.o.uploader;
                var data = new page.window.FormData();

                uploader.prepareData.call({}, data);

                expect(uploader.headers['X-CSRF-TOKEN']).toBe('tok');
                expect(uploader.filesVariableName(0)).toBe('file_data');
                expect(data.get('_handler')).toBe('formRte::onUpload');
                expect(uploader.process({links: ['/storage/a.png']}).files).toEqual(['/storage/a.png']);
                expect(uploader.process({links: ['/storage/a.png']}).isImages).toEqual([true]);
                expect(uploader.process({links: ['/storage/a.pdf']}).isImages).toEqual([false]);
            });
        });

        it('uploads each dropped file in its own request and inserts them all', function (done) {
            make('', '', null).then(function (page) {
                var uploader = page.widget.editor.jodit.o.uploader;
                var sent = [];
                var data = new page.window.FormData();

                data.append('_handler', 'formRte::onUpload');
                data.append('file_data', new page.window.Blob(['a']), 'a.png');
                data.append('file_data', new page.window.Blob(['b']), 'b.pdf');

                page.$.ajax = function (options) {
                    sent.push(options.data);
                    var name = options.data.get('file_data').name;
                    return page.$.Deferred().resolve({ link: '/storage/' + name }).promise();
                };

                return uploader.customUploadFunction(data, function () {}).then(function (response) {
                    expect(sent.length).toBe(2);
                    expect(sent[0].getAll('file_data').length).toBe(1);
                    expect(sent[1].get('_handler')).toBe('formRte::onUpload');
                    expect(uploader.isSuccess(response)).toBe(true);
                    expect(uploader.process(response).files).toEqual(['/storage/a.png', '/storage/b.pdf']);
                    expect(uploader.process(response).isImages).toEqual([true, false]);
                });
            }).then(function () { done(); }, done);
        });

        it('inserts the files that uploaded and shows why another was rejected', function (done) {
            make('', '', null).then(function (page) {
                var uploader = page.widget.editor.jodit.o.uploader,
                    data = new page.window.FormData(),
                    messages = [];

                data.append('file_data', new page.window.Blob(['a']), 'a.png');
                data.append('file_data', new page.window.Blob(['b']), 'b.exe');

                page.widget.jodit.message.error = function (text) {
                    messages.push(text);
                };
                page.$.ajax = function (options) {
                    var name = options.data.get('file_data').name;

                    return name === 'a.png'
                        ? page.$.Deferred().resolve({ link: '/storage/a.png' }).promise()
                        : page.$.Deferred().reject({ responseText: 'Blocked file type' }, 'error').promise();
                };

                return uploader.customUploadFunction(data, function () {}).then(function (response) {
                    expect(uploader.process(response).files).toEqual(['/storage/a.png']);
                    expect(messages).toEqual(['Blocked file type']);
                });
            }).then(function () { done(); }, done);
        });

        it('skips files that an image.beforeUpload or file.beforeUpload handler cancels', function (done) {
            var seen = [];

            make('', '', function (window, $) {
                $.FroalaEditor.PLUGINS.guard = function (editor) {
                    editor.events.on('image.beforeUpload', function (files) {
                        seen.push('image:' + files[0].name);
                        return false;
                    });
                    editor.events.on('file.beforeUpload', function (files) {
                        seen.push('file:' + files[0].name);
                    });
                };
            }).then(function (page) {
                var jodit = page.widget.jodit,
                    sent = [];

                page.$.ajax = function (options) {
                    var name = options.data.get('file_data').name;
                    sent.push(name);
                    return page.$.Deferred().resolve({ link: '/storage/' + name }).promise();
                };

                return jodit.uploader.upload([
                    new page.window.File(['a'], 'a.png', { type: 'image/png' }),
                    new page.window.File(['b'], 'b.pdf', { type: 'application/pdf' })
                ]).then(function (uploaded) {
                    expect(seen).toEqual(['image:a.png', 'file:b.pdf']);
                    expect(sent).toEqual(['b.pdf']);
                    expect(uploaded.files).toEqual(['/storage/b.pdf']);
                });
            }).then(function () { done(); }, done);
        });

        it('uploads nothing and shows no error when a handler cancels every file', function (done) {
            make('', '', function (window, $) {
                $.FroalaEditor.PLUGINS.guard = function (editor) {
                    editor.events.on('file.beforeUpload', function () { return false; });
                };
            }).then(function (page) {
                var jodit = page.widget.jodit,
                    errors = [],
                    sent = 0;

                jodit.message.error = function (message) { errors.push(message); };
                page.$.ajax = function () {
                    sent++;
                    return page.$.Deferred().resolve({ link: '/storage/b.pdf' }).promise();
                };

                return jodit.uploader.upload([new page.window.File(['b'], 'b.pdf', { type: 'application/pdf' })]).then(function () {
                    expect(sent).toBe(0);
                    expect(errors).toEqual([]);
                });
            }).then(function () { done(); }, done);
        });

        it('shows the reason the server gives for a failed upload', function (done) {
            make('', '', null).then(function (page) {
                var uploader = page.widget.editor.jodit.o.uploader;
                var sent;

                page.$.ajax = function (options) {
                    sent = options;
                    return page.$.Deferred().reject({ responseText: ' The file type used is blocked for security reasons. ', statusText: '' }).promise();
                };

                var data = new page.window.FormData();
                data.append('file_data', new page.window.Blob(['x']), 'x.exe');

                return uploader.customUploadFunction(data, function () {}).then(function (response) {
                    expect(sent.type).toBe('POST');
                    expect(sent.processData).toBe(false);
                    expect(uploader.isSuccess(response)).toBe(false);
                    expect(uploader.getMessage(response)).toBe('The file type used is blocked for security reasons.');
                });
            }).then(function () { done(); }, done);
        });

        it('shows no status bar or resize handle in a stretched field', function (done) {
            boot().then(function (dom) {
                var $ = dom.window.jQuery;
                $('body').append(widgetHtml('', '<p>a</p>').replace('size-large', 'size-large stretch'));
                $('#editor').richEditor();
                var jodit = $('#editor').data('oc.richEditor').jodit;
                try {
                    expect(jodit.o.statusbar).toBe(false);
                    expect(jodit.o.allowResizeY).toBe(false);
                    expect($('#editor .jodit-status-bar').hasClass('jodit_hidden')).toBe(true);
                    done();
                } catch (e) {
                    done(e);
                }
            }, done);
        });

        it('fixes the editor height to the field size, as Froala did, so long content scrolls', function (done) {
            run(done, '', '<p>a</p>', function (window, $) {
                // jsdom has no layout, so give the size indicator the height the stylesheet would
                $.fn.height = function () {
                    return this.hasClass('height-indicator') ? 350 : 0;
                };
            }, function (page) {
                expect(page.widget.editor.jodit.o.height).toBe(350);
                expect(page.widget.editor.jodit.o.minHeight).toBe(page.window.Jodit.defaultOptions.minHeight);
            });
        });

        it('edits right to left in a right-to-left backend', function (done) {
            run(done, 'style="direction: rtl"', '<p>a</p>', null, function (page) {
                expect(page.widget.editor.jodit.o.direction).toBe('rtl');
            });
        });

        it('shows its own labels in the backend language', function (done) {
            run(done, 'data-toolbar-buttons="paragraphStyle,quote,insertAudio"', '', function (window, $) {
                $.wn.lang.load('de');
            }, function (page) {
                var controls = page.widget.editor.jodit.o.controls;
                expect(controls.paragraphStyle.tooltip).toBe('Absatzformatierung');
                expect(controls.quote.tooltip).toBe('Zitieren');
                // Froala had no German for this label, so it shows the English one
                expect(controls.audio.tooltip).toBe('Insert Audio');
            });
        });

        it('makes no request to a CDN for the source view or beautifier', function (done) {
            run(done, '', '', null, function (page) {
                expect(page.widget.editor.jodit.o.sourceEditor).toBe('area');
                expect(page.widget.editor.jodit.o.beautifyHTML).toBe(false);
            });
        });
    });

    describe('HTML cleanup', function () {
        it('removes noscript, whose content parses differently in the live editor', function (done) {
            var html = '<noscript><p title="</noscript><img src=x onerror=alert(1)>"></p></noscript><p>a</p>';

            run(done, '', html, null, function (page) {
                expect(page.widget.getContent()).not.toMatch(/noscript|onerror/);
                expect(page.widget.cleanHtml('<noscript><p>x</p></noscript><p>a</p>')).toBe('<p>a</p>');
            });
        });

        it('applies the editor settings to HTML a plugin inserts', function (done) {
            run(done, 'data-allow-attributes="class"', '<p>a</p>', null, function (page) {
                page.widget.insertHtml('<p class="c" onclick="x()" title="t">b</p>');
                expect(page.$(page.widget.editor.el).find('[onclick], [title]').length).toBe(0);
            });
        });

        it('lets the repeater find the widget to dispose of it', function (done) {
            run(done, '', '<p>a</p>', null, function (page) {
                var $el = page.$('#editor');
                expect($el.data('oc.' + $el.data('control'))).toBe(page.widget);
            });
        });

        it('removes scripts and event handler attributes with the default settings', function (done) {
            var dirty = '<p onclick="x()">a</p><img src="/a.png" onerror="alert(1)"><script>alert(2)</script><base href="//evil">';

            run(done, '', dirty, null, function (page) {
                expect(page.widget.getContent()).toBe('<p>a</p><p><img src="/a.png"></p>');
                expect(page.widget.onPaste(dirty)).toBe('<p>a</p><img src="/a.png">');
            });
        });

        it('cleans the HTML that plugin html.get handlers return', function (done) {
            run(done, '', '<p>a</p>', function (window, $) {
                $.FroalaEditor.PLUGINS.rewrite = function (editor) {
                    editor.events.on('html.get', function (html) {
                        return html + '<p class="x">b</p><script>x()</script>';
                    });
                    editor.events.on('html.get', function () {});
                };
            }, function (page) {
                expect(page.widget.getContent()).toBe('<p>a</p><p class="x">b</p>');
                page.$('form').trigger('oc.beforeRequest');
                expect(page.$('#content').val()).toBe('<p>a</p><p class="x">b</p>');
            });
        });

        it('saves unedited content as it was loaded', function (done) {
            var html = '<table class="oc-table"><thead><tr><th colspan="2">h</th></tr></thead>'
                + '<tbody><tr><td style="width: 50%;">1</td><td>2</td></tr></tbody></table>'
                + '<iframe src="/embed/x" allowfullscreen=""></iframe>'
                + '<ul><li>a<ol><li>b</li></ol></li></ul>'
                + '<p>a&nbsp;b &amp; c</p>'
                + '<p><a href="/x" target="_blank" rel="noopener">link</a></p>'
                + '<figure data-video="/v.mp4" data-label="V">&nbsp;</figure><p>end</p>';

            // Like Froala, the editor adds noreferrer to links that open a new window
            var saved = html.replace('rel="noopener"', 'rel="noopener noreferrer"');

            run(done, '', html, null, function (page) {
                expect(page.widget.getContent()).toBe(saved);
                page.$('form').trigger('oc.beforeRequest');
                expect(page.$('#content').val()).toBe(saved);
            });
        });

        it('warns about an invalid allowed attribute pattern and keeps the valid ones', function (done) {
            run(done, 'data-allow-attributes="class [x"', '<p class="c" title="t">a</p>', function (window) {
                window.warnings = [];
                window.console.warn = function (message) {
                    window.warnings.push(message);
                };
            }, function (page) {
                expect(page.widget.getContent()).toBe('<p class="c">a</p>');
                expect(page.window.warnings.join(' ')).toContain('[x');
            });
        });

        it('removes the tags in removeTags and keeps the rest', function (done) {
            run(done, 'data-remove-tags="script, style"', '<p>a</p><script>alert(1)</script><style>p{}</style>', null,
                function (page) {
                    expect(page.widget.getContent()).toBe('<p>a</p>');
                });
        });

        it('unwraps tags that are not allowed and drops attributes that are not allowed', function (done) {
            run(done, 'data-allow-tags="p, u" data-allow-attributes="class, data-.*"',
                '<p class="x" title="t" data-id="1"><u>a</u><marquee>b</marquee></p>', null, function (page) {
                    expect(page.widget.getContent()).toBe('<p class="x" data-id="1"><u>a</u>b</p>');
                });
        });

        it('removes empty tags except those the editor settings allow, as Froala did', function (done) {
            run(done, '', '', null, function (page) {
                expect(page.widget.cleanHtml(
                    '<p>a</p><p></p><div><span></span></div><a name="top"></a><i class="icon-x"></i><hr>'
                    + '<iframe src="/v"></iframe><table><tbody><tr><td></td></tr></tbody></table>',
                )).toBe(
                    '<p>a</p><a name="top"></a><i class="icon-x"></i><hr>'
                    + '<iframe src="/v"></iframe><table><tbody><tr><td></td></tr></tbody></table>',
                );
            });
        });

        it('keeps empty UI blocks with any allowEmptyTags setting', function (done) {
            run(done, 'data-allow-empty-tags="span"', '', null, function (page) {
                var blocks = '<figure data-video="/v.mp4"></figure><figure data-snippet="s" data-ui-block="true"></figure>'
                    + '<div contenteditable="false"></div>';

                expect(page.widget.cleanHtml(blocks + '<figure></figure><p></p>')).toBe(blocks + '<figure></figure>');
            });
        });

        it('keeps the empty tags and classes listed in allowEmptyTags', function (done) {
            run(done, 'data-allow-empty-tags="span, .Keep"', '', null, function (page) {
                expect(page.widget.cleanHtml('<p></p><span></span><b class="Keep"></b><a name="x"></a>'))
                    .toBe('<span></span><b class="Keep"></b>');
            });
        });

        it('leaves the tags in noWrapTags outside a paragraph', function (done) {
            run(done, 'data-no-wrap-tags="img"', '<img src="/a.png"><span>b</span>', null, function (page) {
                expect(page.widget.getContent()).toBe('<img src="/a.png"><p><span>b</span></p>');
            });
        });

        it('saves embeds, objects and iframes from any site unchanged', function (done) {
            var html = '<p>x<embed src="https://example.com/a.swf" type="application/x-shockwave-flash" width="300"></p>'
                + '<p><object data="https://example.com/b.pdf" type="application/pdf" width="400">'
                + '<param name="foo" value="bar"></object></p>'
                + '<p><iframe src="/t/sales/views/Sales/Overview?:embed=y" width="400" height="300"></iframe></p>';

            make('', html, null).then(function (page) {
                return new Promise(function (resolve) { page.window.setTimeout(resolve, 600); }).then(function () {
                    return page;
                });
            }).then(function (page) {
                expect(page.widget.getContent()).toBe(html);
                page.$('form').trigger('oc.beforeRequest');
                expect(page.$('#content').val()).toBe(html);
            }).then(function () { done(); }, done);
        });

        it('saves an empty editor as an empty string', function (done) {
            make('', '', null).then(function (page) {
                return new Promise(function (resolve) { page.window.setTimeout(resolve, 600); }).then(function () {
                    return page;
                });
            }).then(function (page) {
                expect(page.widget.getContent()).toBe('');
                page.$('form').trigger('oc.beforeRequest');
                expect(page.$('#content').val()).toBe('');
            }).then(function () { done(); }, done);
        });

        it('replaces b and i tags without attributes with strong and em, and keeps icons, as Froala did', function (done) {
            run(done, '', '<p><i class="icon-star"></i> <i>plain</i> <i class="x">classed</i> <b>bold</b> <b class="y">cb</b></p>',
                null, function (page) {
                    expect(page.widget.getContent()).toBe(
                        '<p><i class="icon-star"></i> <em>plain</em> <i class="x">classed</i> <strong>bold</strong> <b class="y">cb</b></p>'
                    );
                });
        });

        it('sanitizes pasted HTML after paste.beforeCleanup listeners run', function (done) {
            run(done, '', '', function (window) {
                window.ocSanitize = function (html) {
                    return html.replace(/ onclick="[^"]*"/, '');
                };
            }, function (page) {
                page.widget.getTextarea().on('froalaEditor.paste.beforeCleanup', function (ev, editor, html) {
                    return html.replace('b', 'B');
                });

                var result = page.widget.editor.jodit.e.fire('beforePasteInsert', '<p onclick="x()">b</p>');

                expect(result).toBe('<p>B</p>');
            });
        });
    });

    describe('tables', function () {
        var table = '<table><tbody><tr><td>1</td><td>2</td></tr></tbody></table>';

        function cellControl(page, name) {
            return page.widget.jodit.o.popup.cells.filter(function (control) {
                return control && control.name === name;
            })[0];
        }

        function select(page, cells) {
            var tables = page.widget.jodit.getInstance('Table', page.widget.jodit.o);

            cells.forEach(function (cell) {
                tables.addSelection(cell);
            });
        }

        function apply(page, name, className) {
            var control = cellControl(page, name);

            control.childExec(page.widget.jodit, null, { control: { args: [className] } });
        }

        it('lists the default table and cell styles in the table popup', function (done) {
            run(done, '', table, null, function (page) {
                expect(cellControl(page, 'tableStyle').list).toEqual({
                    'oc-dashed-borders': 'Dashed Borders',
                    'oc-alternate-rows': 'Alternate Rows',
                });
                expect(cellControl(page, 'tableCellStyle').list).toEqual({
                    'oc-cell-highlighted': 'Highlighted',
                    'oc-cell-thick-border': 'Thick',
                });
                expect(page.widget.jodit.o.popup.cells).toContain('brushCell');
            });
        });

        it('lists the table and cell styles from the editor settings', function (done) {
            run(done, 'data-table-styles=\'{"t-one":"One"}\' data-table-cell-styles=\'{"c-one":"Cell"}\'', table, null,
                function (page) {
                    expect(cellControl(page, 'tableStyle').list).toEqual({ 't-one': 'One' });
                    expect(cellControl(page, 'tableCellStyle').list).toEqual({ 'c-one': 'Cell' });
                });
        });

        it('toggles a table style on the table of the selected cells and shows it as active', function (done) {
            run(done, '', table, null, function (page) {
                var cell = page.widget.jodit.editor.querySelector('td');
                var active = function () {
                    select(page, [cell]);

                    return cellControl(page, 'tableStyle').isChildActive(page.widget.jodit, {
                        control: { args: ['oc-dashed-borders'] },
                    });
                };

                expect(active()).toBe(false);
                apply(page, 'tableStyle', 'oc-dashed-borders');
                expect(page.widget.getContent()).toContain('<table class="oc-dashed-borders">');

                expect(active()).toBe(true);
                apply(page, 'tableStyle', 'oc-dashed-borders');
                expect(page.widget.getContent()).toContain('<table>');
            });
        });

        it('toggles a cell style on the selected cells only', function (done) {
            run(done, '', table, null, function (page) {
                var cells = page.widget.jodit.editor.querySelectorAll('td');

                select(page, [cells[1]]);
                apply(page, 'tableCellStyle', 'oc-cell-highlighted');

                expect(cells[0].className).toBe('');
                expect(cells[1].classList.contains('oc-cell-highlighted')).toBe(true);
                expect(page.widget.getContent()).toContain('<td class="oc-cell-highlighted">2</td>');
            });
        });
    });

    describe('popups', function () {
        it('keeps focus moving into the editor from reaching the focus trap of an open popup', function (done) {
            run(done, '', '<p>a</p>', null, function (page) {
                var $ = page.$;
                var trapped = 0;

                $('body').append('<div class="modal in" tabindex="-1"><input id="popup-field"></div>');
                $(page.window.document).on('focusin.bs.modal', function () {
                    trapped++;
                });

                page.widget.insertHtml('<u>x</u>');
                $('#popup-field').get(0).focus();
                page.widget.jodit.editor.focus();

                expect(trapped).toBe(1);
                expect(page.widget.getContent()).toContain('<u>x</u>');
            });
        });

        it('lets focus moving into the editor reach the document when no popup is open', function (done) {
            run(done, '', '<p>a</p>', null, function (page) {
                var reached = 0;

                page.$(page.window.document).on('focusin.test', function () {
                    reached++;
                });

                page.widget.jodit.editor.focus();

                expect(reached).toBe(1);
            });
        });
    });

    describe('page links', function () {
        it('inserts the chosen page link only after the popup has closed', function (done) {
            run(done, '', '<p>a</p>', null, function (page) {
                var $ = page.$;
                var $form = $('<form><select name="pagelink"><option value="/about" selected>About</option></select></form>');
                var $editor = $(page.widget.editor.jodit.editor);

                page.widget.jodit.s.setCursorIn($editor.find('p').get(0));
                $.fn.popup = function () { return this; };
                page.widget.openPageLinks();
                page.window.richeditorPageLinksSelectPage($form);
                expect(page.widget.getContent()).not.toContain('/about');

                $editor.trigger('hidden.oc.popup');
                expect(page.widget.getContent()).toContain('<a href="/about">About</a>');
            });
        });

        it('links the selected text in each paragraph when the selection spans paragraphs', function (done) {
            run(done, '', '<p>ab</p><p>cd</p>', null, function (page) {
                var $ = page.$;
                var $form = $('<form><select name="pagelink"><option value="/x" selected>X</option></select></form>');
                var paragraphs = page.widget.jodit.editor.querySelectorAll('p');
                var range = page.window.document.createRange();

                range.setStart(paragraphs[0].firstChild, 1);
                range.setEnd(paragraphs[1].firstChild, 1);
                page.widget.jodit.s.selectRange(range);
                page.widget.setLinkFromPopup($form);

                expect(page.widget.getContent()).toBe('<p>a<a href="/x">b</a></p><p><a href="/x">c</a>d</p>');
            });
        });
    });

    describe('Media Manager', function () {
        function browse(page, method, items) {
            var $ = page.$;
            var options;
            var popup = { hidden: false, hide: function () { this.hidden = true; } };

            $.wn.mediaManager = { popup: function (opts) { options = opts; } };
            page.widget.jodit.s.setCursorIn($(page.widget.editor.jodit.editor).find('p').get(0));
            page.widget[method]();
            options.onInsert.call(popup, items);

            return popup;
        }

        it('inserts audio from the Media Manager when it is on, or from a URL when it is off', function (done) {
            var used = [];

            make('data-use-media-manager="true" data-toolbar-buttons="insertAudio"', '<p>a</p>', null).then(function (page) {
                page.widget.browseAudio = function () { used.push('browse'); };
                page.widget.jodit.o.controls.audio.exec();

                return make('data-toolbar-buttons="insertAudio"', '<p>a</p>', null);
            }).then(function (page) {
                page.widget.promptAudio = function () { used.push('prompt'); };
                page.widget.jodit.o.controls.audio.exec();

                expect(used).toEqual(['browse', 'prompt']);
            }).then(function () { done(); }, done);
        });

        it('inserts the chosen image and closes the Media Manager', function (done) {
            run(done, '', '<p>a</p>', null, function (page) {
                var popup = browse(page, 'browseImages', [{ documentType: 'image', publicUrl: '/media/a.png', title: 'a.png' }]);

                expect(popup.hidden).toBe(true);
                expect(page.widget.getContent()).toContain('<img src="/media/a.png"');
            });
        });

        it('keeps the Media Manager open and inserts nothing for a file that is not an image', function (done) {
            run(done, '', '<p>a</p>', null, function (page) {
                var alerts = [];

                page.$.wn.alert = function (message) { alerts.push(message); };
                var popup = browse(page, 'browseImages', [{ documentType: 'document', publicUrl: '/media/a.pdf', title: 'a.pdf' }]);

                expect(popup.hidden).toBe(false);
                expect(page.widget.getContent()).toBe('<p>a</p>');
                expect(alerts).toEqual(['The selected file is not an image.']);
            });
        });
    });

    describe('full page', function () {
        it('saves the doctype of a document set later, and keeps the head of a document without an html tag', function (done) {
            var later = '<!DOCTYPE html PUBLIC "-//W3C//DTD HTML 4.01//EN" "http://www.w3.org/TR/html4/strict.dtd">'
                + '<html><head><title>Later</title></head><body><p>b</p></body></html>';

            run(done, 'data-fullpage="true"', '<!DOCTYPE html><head><meta charset="utf-8"><title>T</title></head><body><p>a</p></body>', null, function (page) {
                expect(page.widget.getContent()).toContain('<meta charset="utf-8">');

                page.widget.setContent(later);

                expect(page.widget.getContent().indexOf(later.slice(0, 80))).toBe(0);
            });
        });

        it('removes scripts and event handler attributes outside the body of a full page document', function (done) {
            var doc = '<!DOCTYPE html><html onclick="x()"><head><script>alert(1)</script><base href="//evil">'
                + '<style>p { color: red; }</style><title>T</title></head><body onload="x()" class="b"><p>a</p></body></html>';

            run(done, 'data-fullpage="true"', doc, null, function (page) {
                var saved = page.widget.getContent();

                expect(saved).not.toMatch(/script|onload|onclick|<base/);
                expect(saved).toContain('<style>p { color: red; }</style>');
                expect(saved).toContain('<body class="b"><p>a</p></body>');
            });
        });

        it('keeps the public and system identifiers of the doctype', function (done) {
            var doctype = '<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" '
                + '"http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">';

            run(done, 'data-fullpage="true"', doctype + '<html><head><title>T</title></head><body><p>a</p></body></html>', null, function (page) {
                expect(page.widget.getContent().indexOf(doctype)).toBe(0);
            });
        });

        it('keeps the doctype, head and body of a full page document', function (done) {
            var doc = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>T</title></head><body class="b"><p>a</p></body></html>';

            run(done, 'data-fullpage="true"', doc, null, function (page) {
                page.$('form').trigger('oc.beforeRequest');
                var saved = page.$('#content').val();

                expect(saved).toContain('<!DOCTYPE html>');
                expect(saved).toContain('<meta charset="utf-8">');
                expect(saved).toContain('<title>T</title>');
                expect(saved).toContain('<body class="b"><p>a</p></body>');
                expect(page.widget.getContent()).toBe(saved);
            });
        });
    });

    describe('UI blocks', function () {
        it('inserts video and audio blocks that save without editor-only attributes', function (done) {
            run(done, '', '<p>a</p>', null, function (page) {
                page.widget.insertVideo('/media/v.mp4', 'Clip');
                page.widget.insertAudio('/media/a.mp3', 'Song');

                var $view = page.$(page.widget.editor.jodit.editor);
                expect($view.find('figure[data-video]').attr('contenteditable')).toBe('false');
                expect($view.find('figure[data-video]').attr('data-ui-block')).toBe('true');

                var html = page.widget.getContent();
                expect(html).toContain('<figure data-video="/media/v.mp4" data-label="Clip">');
                expect(html).toContain('<figure data-audio="/media/a.mp3" data-label="Song">');
                expect(html).not.toContain('contenteditable');
                expect(html).not.toContain('data-ui-block');
                expect(html).not.toContain('fr-draggable');
            });
        });

        it('saves blocks without the line break the editor adds to fill them', function (done) {
            run(done, '', '<figure data-audio="/a.mp3" data-label="A">&nbsp;</figure><p>a<br>b</p>', null, function (page) {
                page.$(page.widget.editor.jodit.editor).find('figure').append('<br>');

                expect(page.widget.getContent()).toBe('<figure data-audio="/a.mp3" data-label="A">&nbsp;</figure><p>a<br>b</p>');
            });
        });

        it('makes stored video blocks non-editable when loaded', function (done) {
            run(done, '', '<figure data-video="/v.mp4" data-label="V"></figure><p>a</p>', null, function (page) {
                var figure = page.$(page.widget.editor.jodit.editor).find('figure')[0];

                expect(figure.getAttribute('contenteditable')).toBe('false');
                expect(figure.classList.contains('fr-draggable')).toBe(true);
            });
        });

        it('inserts a UI block outside the paragraph it was inserted into', function (done) {
            run(done, '', '<p>a</p>', null, function (page) {
                page.widget.insertUiBlock(page.$('<figure data-snippet="s" contenteditable="false">&nbsp;</figure>'));

                var $view = page.$(page.widget.editor.jodit.editor);
                expect($view.find('p > figure').length).toBe(0);
                expect($view.find('figure[data-snippet]').length).toBe(1);
            });
        });

        it('fires figureKeydown.oc.richeditor for keys pressed on a figure', function (done) {
            var keys = [];

            run(done, '', '<figure data-snippet="s"></figure>', null, function (page) {
                page.widget.getTextarea().on('figureKeydown.oc.richeditor', function (ev, keyEv, widget) {
                    keys.push([keyEv.key, widget === page.widget]);
                });
                var figure = page.$(page.widget.editor.jodit.editor).find('figure')[0];
                figure.dispatchEvent(new page.window.KeyboardEvent('keydown', {key: ' ', bubbles: true}));

                expect(keys).toEqual([[' ', true]]);
            });
        });

        it('inserts a video URL as a video block named after its file, as Froala did', function (done) {
            run(done, '', '<p>a</p>', null, function (page) {
                var jodit = page.widget.editor.jodit;
                jodit.s.setCursorIn(jodit.editor.querySelector('p'), false);
                var $popup = page.$(jodit.o.controls.video.popup(jodit, null, function () {}));
                $popup.find('input[name=url]').val('https://www.youtube.com/watch?v=x');
                $popup.find('.jodit-ui-button_variant_primary')[0].click();

                expect(page.widget.getContent()).toBe(
                    '<p>a</p><figure data-video="https://www.youtube.com/watch?v=x" data-label="watch?v=x">&nbsp;</figure>'
                );
            });
        });

        it('keeps the empty paragraph after a block at the end for the cursor, but does not save it', function (done) {
            run(done, '', '<p>a</p>', null, function (page) {
                var jodit = page.widget.editor.jodit;
                jodit.s.setCursorIn(jodit.editor.querySelector('p'), false);
                page.widget.insertUiBlock(page.$('<figure data-snippet="hero" data-ui-block="true">&nbsp;</figure>'));

                expect(jodit.editor.lastElementChild.tagName).toBe('P');
                expect(page.widget.getContent()).toBe('<p>a</p><figure data-snippet="hero" data-ui-block="true">&nbsp;</figure>');
            });
        });

        it('keeps non-breaking spaces and does not sandbox frames when the content is edited, as Froala did', function (done) {
            var widget;

            make('', '<p>a&nbsp;b</p><iframe src="/embed/x"></iframe><p>c</p>', null).then(function (page) {
                widget = page.widget;
                widget.editor.jodit.e.fire('change');

                // The editor cleans the content a moment after it changes
                return new Promise(function (resolve) { page.window.setTimeout(resolve, 600); });
            }).then(function () {
                expect(widget.getContent()).toBe('<p>a&nbsp;b</p><iframe src="/embed/x"></iframe><p>c</p>');
            }).then(function () { done(); }, done);
        });

        it('adds a paragraph after a focused block on Enter, and leaves the text where the cursor was', function (done) {
            var keys = [];

            run(done, '', '<p>ab</p><figure data-video="/v.mp4">&nbsp;</figure><p>end</p>', null, function (page) {
                var jodit = page.widget.jodit,
                    figure = jodit.editor.querySelector('figure');

                page.widget.getTextarea().on('figureKeydown.oc.richeditor', function (ev, keyEv) {
                    keys.push(keyEv.key);
                });
                jodit.s.setCursorIn(jodit.editor.querySelector('p'));
                figure.focus();
                figure.dispatchEvent(new page.window.KeyboardEvent('keydown', { key: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true }));

                expect(keys).toEqual(['Enter']);
                expect(page.widget.getContent()).toBe('<p>ab</p><figure data-video="/v.mp4">&nbsp;</figure><p><br></p><p>end</p>');
            });
        });

        it('removes a focused block with Delete and keeps the paragraphs around it', function (done) {
            run(done, '', '<p>a</p><figure data-video="/v.mp4">&nbsp;</figure><p>b</p>', null, function (page) {
                var jodit = page.widget.jodit,
                    figure = jodit.editor.querySelector('figure');

                jodit.s.setCursorIn(jodit.editor.querySelector('p'));
                figure.focus();
                figure.dispatchEvent(new page.window.KeyboardEvent('keydown', { key: 'Delete', keyCode: 46, which: 46, bubbles: true, cancelable: true }));

                expect(page.widget.getContent()).toBe('<p>a</p><p>b</p>');
            });
        });

        it('moves to the block above with ArrowUp from formatted text in the paragraph below it', function (done) {
            run(done, '', '<figure data-video="/v.mp4">&nbsp;</figure><p><strong>a</strong></p>', null, function (page) {
                var jodit = page.widget.jodit,
                    ev = new page.window.KeyboardEvent('keydown', { key: 'ArrowUp', keyCode: 38, which: 38, bubbles: true, cancelable: true });

                jodit.s.setCursorIn(jodit.editor.querySelector('strong'));
                page.widget.handleUiBlocksKeydown(ev);

                expect(page.window.document.activeElement).toBe(jodit.editor.querySelector('figure'));
                expect(ev.defaultPrevented).toBe(true);
            });
        });

        it('removes an empty paragraph beside a block with Backspace, but not one that holds an image', function (done) {
            run(done, '', '<figure data-video="/v.mp4">&nbsp;</figure><p><br></p><figure data-video="/w.mp4">&nbsp;</figure><p><img src="/a.png"></p>', null, function (page) {
                var $ = page.$,
                    $editor = $(page.widget.jodit.editor),
                    ev = { preventDefault: function () {} };

                $editor.find('p').each(function () {
                    page.widget.clearEmptyBesideUiBlock($(this).prev(), $(this), ev);
                });

                expect(page.widget.getContent()).toBe('<figure data-video="/v.mp4">&nbsp;</figure><figure data-video="/w.mp4">&nbsp;</figure><p><img src="/a.png"></p>');
            });
        });
    });

    describe('source view', function () {
        var codeEditorAttribute = 'data-code-editor=\'{"js":"/codeeditor.js","css":"/codeeditor.css","options":{"theme":"twilight","showMinimap":false}}\'';

        // Stands in for the code editor widget, as jsdom cannot run Monaco
        function fakeCodeEditor(window, loads, editors) {
            window.Snowboard.hasPlugin = function () {
                return false;
            };
            window.Snowboard.assetLoader = function () {
                return {
                    load: function (assets) {
                        loads.push(assets);
                        return Promise.resolve();
                    },
                };
            };
            window.Snowboard['backend.formwidgets.codeeditor'] = function (element) {
                var bag = element.querySelector('[data-value-bag]'),
                    value = bag.value,
                    handlers = {create: [], input: []},
                    created = false,
                    model = {
                        getValue: function () { return value; },
                        // Like the code editor, it reports its own changes as input
                        setValue: function (newValue) { editor.type(newValue); },
                        getOffsetAt: function () { return 0; },
                        getPositionAt: function () { return {lineNumber: 1, column: 1}; },
                    },
                    monaco = {
                        updateOptions: function () {},
                        hasTextFocus: function () { return false; },
                        setSelection: function () {},
                    },
                    editor = {
                        element: element,
                        events: {
                            on: function (name, handler) { handlers[name].push(handler); },
                        },
                        getEditor: function () { return created ? monaco : null; },
                        getModel: function () { return created ? model : null; },
                        getValue: function () { return value; },
                        setValue: function (newValue) { model.setValue(newValue); },
                        destruct: function () {},
                        type: function (newValue) {
                            value = bag.value = newValue;
                            handlers.input.forEach(function (handler) { handler(newValue); });
                        },
                    };

                window.setTimeout(function () {
                    created = true;
                    handlers.create.forEach(function (handler) { handler(); });
                }, 0);

                editors.push(editor);
                return editor;
            };
        }

        function openSource(page) {
            page.widget.editor.jodit.setMode(2);

            return new Promise(function (resolve) { page.window.setTimeout(function () { resolve(page); }, 50); });
        }

        it('loads the code editor when the source view is first opened, with the user\'s code editor preferences', function (done) {
            var loads = [], editors = [], page;

            make(codeEditorAttribute, '<p>a</p>', function (window) {
                fakeCodeEditor(window, loads, editors);
            }).then(function (made) {
                page = made;
                expect(loads).toEqual([]);

                return openSource(page);
            }).then(function () {
                var element = page.$(editors[0].element);

                expect(loads).toEqual([{js: ['/codeeditor.js'], css: ['/codeeditor.css']}]);
                expect(editors.length).toBe(1);
                expect(element.attr('data-theme')).toBe('twilight');
                expect(element.attr('data-show-minimap')).toBe('false');
                expect(element.attr('data-language')).toBe('html');
                expect(page.widget.editor.jodit.__plugins.source.sourceEditor).toBe(page.widget.sourceEditor);
                expect(editors[0].getValue()).toBe('<p>a</p>');
            }).then(function () { done(); }, done);
        });

        it('sends code typed in the code editor to the content, and does not send it back while it is typed', function (done) {
            var loads = [], editors = [], page;

            make(codeEditorAttribute, '<p>a</p>', function (window) {
                fakeCodeEditor(window, loads, editors);
            }).then(function (made) {
                page = made;

                return openSource(page);
            }).then(function () {
                editors[0].type('<p>a</p><p>b <em');

                // Jodit's copy of unfinished code is not the code, so it must not replace what is being typed
                expect(editors[0].getValue()).toBe('<p>a</p><p>b <em');
                expect(page.widget.getContent()).toBe('<p>a</p><p>b </p>');

                editors[0].type('<p>a</p><p>b <em>c</em></p>');
                expect(page.widget.getContent()).toBe('<p>a</p><p>b <em>c</em></p>');
                expect(page.widget.editor.codeView.get()).toBe('<p>a</p><p>b <em>c</em></p>');
            }).then(function () { done(); }, done);
        });

    });

    describe('Froala compatibility', function () {
        it('does not fire a delayed change event on the textarea after setContent', function (done) {
            var changes = 0;

            make('', '<p>a</p>', null).then(function (page) {
                page.$('#content').on('change', function () { changes++; });
                page.widget.setContent('<p>b</p>');

                return new Promise(function (resolve) { page.window.setTimeout(resolve, 600); });
            }).then(function () {
                expect(changes).toBe(0);
            }).then(function () { done(); }, done);
        });

        it('lets a registered command replace a Jodit button of the same name, but not one of Winter\'s', function (done) {
            var calls = [];

            run(done, 'data-toolbar-buttons="bold,quote"', '<p>a</p>', function (window, $) {
                $.each(['bold', 'quote'], function (index, name) {
                    $.FroalaEditor.RegisterCommand(name, {
                        callback: function () { calls.push(name); },
                    });
                });
            }, function (page) {
                var controls = page.widget.jodit.o.controls;

                controls.bold.exec(page.widget.jodit, null, { control: controls.bold });

                expect(calls).toEqual(['bold']);
                expect(controls.quote.list).toBeTruthy();
            });
        });

        it('runs the command named by the clicked dropdown item with all its parameters', function (done) {
            var calls = [];

            run(done, 'data-toolbar-buttons="parent"', '<p>a</p>', function (window, $) {
                $.FroalaEditor.RegisterCommand('parent', {
                    type: 'dropdown',
                    html: function () {
                        return '<a href="#" class="fr-command" data-cmd="child" data-param1="one" data-param2="two">Run</a>';
                    },
                    callback: function () { calls.push(['parent'].concat([].slice.call(arguments))); },
                });
                $.FroalaEditor.RegisterCommand('child', {
                    callback: function () { calls.push(['child'].concat([].slice.call(arguments))); },
                });
            }, function (page) {
                var control = page.widget.jodit.o.controls.parent;

                page.$(control.popup(page.widget.jodit, null, function () {}, null)).find('[data-cmd="child"]').trigger('click');

                expect(calls).toEqual([['child', 'child', 'one', 'two']]);
            });
        });

        it('lets a keydown.oc.richeditor listener cancel Enter inside a figure caption', function (done) {
            run(done, '', '<figure><img src="/a.png"><figcaption>cap</figcaption></figure>', function (window, $) {
                $(window.document).on('keydown.oc.richeditor', function (ev, keyEv) {
                    keyEv.preventDefault();
                });
            }, function (page) {
                var jodit = page.widget.jodit,
                    caption = jodit.editor.querySelector('figcaption'),
                    ev = new page.window.KeyboardEvent('keydown', { key: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true });

                jodit.s.setCursorIn(caption);
                caption.dispatchEvent(ev);

                expect(ev.defaultPrevented).toBe(true);
                expect(jodit.editor.querySelectorAll('figcaption').length).toBe(1);
                expect(jodit.editor.querySelectorAll('p').length).toBe(0);
            });
        });

        it('provides the figures, language and commands modules that plugins call', function (done) {
            var picked = [];

            run(done, '', '<p>a</p>', function (window, $) {
                $.FroalaEditor.DEFAULTS.htmlAllowedTags.push('custom');
                window.markers = $.FE.MARKERS;
                $.FroalaEditor.RegisterCommand('pick', {
                    callback: function (cmd, value) {
                        picked.push([cmd, value]);
                    },
                });
            }, function (page) {
                var editor = page.$('#content').data('froala.editor');

                page.$('#content').froalaEditor('figures.insertVideo', '/v.mp4', 'V');
                editor.commands.exec('pick', ['x']);

                expect(page.window.markers).toBe('');
                expect(editor.language.translate('Bold')).toBe('Bold');
                expect(page.widget.getContent()).toContain('<figure data-video="/v.mp4" data-label="V">');
                expect(picked).toEqual([['pick', 'x']]);
            });
        });

        it('sets content without firing change events, like Froala', function (done) {
            var events = [];

            run(done, '', '<p>a</p>', function (window, $) {
                $.FroalaEditor.PLUGINS.watch = function (editor) {
                    editor.events.on('contentChanged', function () { events.push('contentChanged'); });
                };
            }, function (page) {
                page.$('#content').on('change', function () { events.push('change'); });
                page.$('#content').on('setContent.oc.richeditor', function () { events.push('setContent'); });

                page.$('#editor').richEditor('setContent', '<p>b</p>');

                expect(events).toEqual(['setContent']);
                expect(page.widget.getContent()).toBe('<p>b</p>');
            });
        });

        it('lets a plugin keydown handler cancel the editor handling of Enter', function (done) {
            run(done, '', '<p>ab</p>', function (window, $) {
                $.FroalaEditor.PLUGINS.noEnter = function (editor) {
                    editor.events.on('keydown', function (ev) {
                        if (ev.which === 13) {
                            return false;
                        }
                    });
                };
            }, function (page) {
                var jodit = page.widget.jodit;
                jodit.s.setCursorIn(jodit.editor.querySelector('p'));
                jodit.e.fire('keydown', new page.window.KeyboardEvent('keydown', { key: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true }));

                expect(jodit.editor.querySelectorAll('p').length).toBe(1);
            });
        });

        it('lets a keydown.oc.richeditor listener cancel the editor handling of Enter', function (done) {
            run(done, '', '<p>ab</p>', function (window, $) {
                $(window.document).on('keydown.oc.richeditor', function (ev, keyEv) {
                    keyEv.preventDefault();
                });
            }, function (page) {
                var jodit = page.widget.jodit;
                jodit.s.setCursorIn(jodit.editor.querySelector('p'));
                jodit.e.fire('keydown', new page.window.KeyboardEvent('keydown', { key: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true }));

                expect(jodit.editor.querySelectorAll('p').length).toBe(1);
            });
        });

        it('splits the paragraph on Enter when nothing cancels it', function (done) {
            run(done, '', '<p>ab</p>', null, function (page) {
                var jodit = page.widget.jodit;
                jodit.s.setCursorIn(jodit.editor.querySelector('p'));
                jodit.e.fire('keydown', new page.window.KeyboardEvent('keydown', { key: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true }));

                expect(jodit.editor.querySelectorAll('p').length).toBe(2);
            });
        });

        it('defines the Froala globals that plugin scripts set while loading', function (done) {
            run(done, '', '<p>a</p>', function (window, $) {
                $.FroalaEditor.POPUP_TEMPLATES['custom.popup'] = '[_BUTTONS_]';
                $.extend($.FroalaEditor.POPUP_BUTTONS, { custom: [] });
                window.enterKey = $.FE.KEYCODE.ENTER;
            }, function (page) {
                expect(page.window.enterKey).toBe(13);
            });
        });

        it('does not let change events from inside the editor reach the field', function (done) {
            run(done, '', '<p>a</p>', null, function (page) {
                var changes = 0;
                page.$('#editor').on('change', function () { changes++; });
                page.$(page.widget.jodit.container).find('.jodit-toolbar__box').trigger('change');
                expect(changes).toBe(0);
            });
        });

        it('starts the other plugins and finishes starting when one plugin throws', function (done) {
            run(done, '', '<p>a</p>', function (window, $) {
                window.errors = [];
                window.console.error = function (message) {
                    window.errors.push(message);
                };
                $.FroalaEditor.PLUGINS.broken = function () {
                    throw new Error('broken plugin');
                };
                $.FroalaEditor.PLUGINS.working = function () {
                    return { _init: function () { window.workingStarted = true; } };
                };
                $(window.document).on('init.oc.richeditor', function () {
                    window.initFired = true;
                });
            }, function (page) {
                expect(page.window.workingStarted).toBe(true);
                expect(page.window.initFired).toBe(true);
                expect(page.window.errors.join(' ')).toContain('broken');
            });
        });

        it('exposes $.FroalaEditor and $.FE before any editor starts', function (done) {
            boot().then(function (dom) {
                var $ = dom.window.jQuery;
                try {
                    expect($.FE).toBe($.FroalaEditor);
                    expect(typeof $.FroalaEditor.RegisterCommand).toBe('function');
                    expect(typeof $.FroalaEditor.DefineIcon).toBe('function');
                    expect($.FroalaEditor.DEFAULTS).toEqual(expect.any(Object));
                    expect($.FroalaEditor.PLUGINS).toEqual(expect.any(Object));
                    expect($.oc.richEditorButtons).toBe($.wn.richEditorButtons);
                    done();
                } catch (e) {
                    done(e);
                }
            }, done);
        });

        it('turns a registered command into a toolbar button whose callback can insert HTML', function (done) {
            var calls = [];

            run(done, 'data-toolbar-buttons="bold,snippets"', '<p>a</p>', function (window, $) {
                $.FroalaEditor.DefineIcon('snippets', {NAME: 'newspaper-o'});
                $.FroalaEditor.RegisterCommand('snippets', {
                    title: 'Snippets',
                    undo: true,
                    focus: true,
                    callback: function (cmd) {
                        calls.push([cmd, this.$el.closest('[data-control="richeditor"]').attr('id')]);
                        this.html.insert('<span class="snip">s</span>');
                    },
                });
            }, function (page) {
                var $button = page.$('#editor .jodit-toolbar-button_snippets button');
                expect($button.length).toBe(1);
                expect($button.find('i.icon-newspaper-o').length).toBe(1);

                $button[0].dispatchEvent(new page.window.MouseEvent('mousedown', {bubbles: true}));
                $button[0].dispatchEvent(new page.window.MouseEvent('click', {bubbles: true}));

                expect(calls).toEqual([['snippets', 'editor']]);
                expect(page.widget.getContent()).toContain('<span class="snip">s</span>');
            });
        });

        /*
         * Opens the dropdown of a registered command and returns its jQuery element and whether it closed.
         */
        function openDropdown(page, name) {
            var state = { closed: false },
                control = page.widget.jodit.o.controls[name],
                popup = control.popup(page.widget.jodit, null, function () { state.closed = true; }, null);

            state.$popup = page.$(popup);

            return state;
        }

        it('shows the html() markup of a dropdown command and calls back with the chosen value', function (done) {
            var picked = [];

            run(done, 'data-toolbar-buttons="album"', '<p>a</p>', function (window, $) {
                $.FroalaEditor.RegisterCommand('album', {
                    title: 'Album',
                    type: 'dropdown',
                    html: function () {
                        return '<ul class="fr-dropdown-list">'
                            + '<li><a class="fr-command" data-cmd="album" data-param1="7">Holiday</a></li>'
                            + '<li><a class="fr-command" data-cmd="album" data-param1="video">Video</a></li>'
                            + '</ul>';
                    },
                    callback: function (cmd, value) {
                        picked.push([cmd, value]);
                    },
                });
            }, function (page) {
                var dropdown = openDropdown(page, 'album');

                expect(dropdown.$popup.find('.fr-command').map(function () { return this.textContent; }).get()).toEqual(['Holiday', 'Video']);

                dropdown.$popup.find('[data-param1="video"]').trigger('click');

                expect(picked).toEqual([['album', 'video']]);
                expect(dropdown.closed).toBe(true);
            });
        });

        it('builds a dropdown from the options of a registered command', function (done) {
            var picked = [];

            run(done, 'data-toolbar-buttons="sizes"', '', function (window, $) {
                $.FroalaEditor.RegisterCommand('sizes', {
                    title: 'Sizes',
                    type: 'dropdown',
                    options: {s: 'Small', l: 'Large'},
                    callback: function (cmd, value) {
                        picked.push(value);
                    },
                });
            }, function (page) {
                var dropdown = openDropdown(page, 'sizes');

                expect(dropdown.$popup.find('.fr-command').map(function () { return this.textContent; }).get()).toEqual(['Small', 'Large']);

                dropdown.$popup.find('[data-param1="l"]').trigger('click');

                expect(picked).toEqual(['l']);
            });
        });

        it('calls refreshOnShow each time a dropdown opens', function (done) {
            var calls = [];

            run(done, 'data-toolbar-buttons="album"', '', function (window, $) {
                $.FroalaEditor.RegisterCommand('album', {
                    type: 'dropdown',
                    refreshOnShow: function ($btn, $dropdown) {
                        calls.push(this === page_editor());
                        $dropdown.find('ul.fr-dropdown-list').html('<li><a class="fr-command" data-cmd="album" data-param1="1">One</a></li>');
                    },
                    callback: function () {},
                });

                function page_editor() {
                    return $('#content').data('froala.editor');
                }
            }, function (page) {
                expect(openDropdown(page, 'album').$popup.find('.fr-command').text()).toBe('One');
                openDropdown(page, 'album');

                expect(calls).toEqual([true, true]);
            });
        });

        it('opens a dropdown command from its button without calling back', function (done) {
            run(done, 'data-toolbar-buttons="album"', '', function (window, $) {
                $.FroalaEditor.RegisterCommand('album', {
                    type: 'dropdown',
                    options: {1: 'One'},
                    callback: function () {
                        throw new Error('called without a value');
                    },
                });
            }, function (page) {
                expect(page.widget.jodit.o.controls.album.exec).toBeUndefined();
            });
        });

        it('keeps a command named like an editor control apart from that control', function (done) {
            var picked = [];

            run(done, 'data-toolbar-buttons="paste"', '', function (window, $) {
                $.FroalaEditor.RegisterCommand('paste', {
                    type: 'dropdown',
                    options: {a: 'Saved text'},
                    callback: function (cmd, value) {
                        picked.push(value);
                    },
                });
            }, function (page) {
                var control = page.widget.jodit.o.controls.paste;

                expect(control.isChildDisabled).toBeUndefined();
                expect(control.list).toBeUndefined();

                openDropdown(page, 'paste').$popup.find('[data-param1="a"]').trigger('click');

                expect(picked).toEqual(['a']);
            });
        });

        it('starts registered plugins with an editor that has events, opts and html', function (done) {
            var log = [];

            run(done, '', '<p>a</p>', function (window, $) {
                $.FroalaEditor.DEFAULTS = $.extend($.FroalaEditor.DEFAULTS, {counterMax: 5});
                $.FroalaEditor.PLUGINS.counter = function (editor) {
                    return {
                        _init: function () {
                            log.push(['init', editor.opts.counterMax, editor.$el.hasClass('fr-view')]);
                            editor.events.on('keyup contentChanged', function () {
                                log.push(['changed', editor.html.get()]);
                            });
                            editor.events.on('destroy', function () {
                                log.push(['destroy']);
                            }, true);
                        },
                    };
                };
            }, function (page) {
                page.widget.syncContent();
                page.$('#editor').trigger('dispose-control');

                expect(log).toEqual([['init', 5, true], ['changed', '<p>a</p>'], ['destroy']]);
            });
        });

        it('passes the Froala-style editor to code that reads data(froala.editor)', function (done) {
            var focused = 0;

            run(done, '', '', null, function (page) {
                var editor = page.$('#content').data('froala.editor');
                expect(editor).toBe(page.widget.getEditor());

                editor.events.on('focus', function () {
                    focused++;
                });
                page.widget.editor.jodit.e.fire('focus');

                expect(focused).toBe(1);
            });
        });

        it('fires froalaEditor.contentChanged on the textarea', function (done) {
            var changed = 0;

            run(done, '', '', null, function (page) {
                page.$('#content').on('froalaEditor.contentChanged', function (ev, editor) {
                    changed += editor === page.widget.getEditor() ? 1 : 0;
                });
                page.widget.syncContent();

                expect(changed).toBe(1);
            });
        });

        it('adds the Froala class names that plugins select on', function (done) {
            run(done, '', '', null, function (page) {
                expect(page.$('#editor .fr-box.control-richeditor').length).toBe(1);
                expect(page.$('#editor .fr-toolbar').length).toBe(1);
                expect(page.$('#editor .fr-wrapper').length).toBe(1);
                expect(page.$('#editor .fr-view.fr-element').length).toBe(1);
            });
        });

        it('dispatches $.fn.froalaEditor method calls to the editor', function (done) {
            run(done, '', '<p>a</p>', null, function (page) {
                page.$('#content').froalaEditor('html.set', '<p>b</p>');

                expect(page.$('#content').froalaEditor('html.get')).toBe('<p>b</p>');
            });
        });
    });
});
