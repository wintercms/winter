<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Client-side Language Lines
    |--------------------------------------------------------------------------
    |
    | These are messages made available to the client browser via JavaScript.
    | To compile this file run: php artisan winter:util compile lang
    |
    */

    'markdowneditor' => [
        'formatting' => 'التنسيق',
        'quote' => 'اقتباس',
        'code' => 'كود',
        'header1' => 'عنوان 1',
        'header2' => 'عنوان 2',
        'header3' => 'عنوان 3',
        'header4' => 'عنوان 4',
        'header5' => 'عنوان 5',
        'header6' => 'عنوان 6',
        'bold' => 'عريض',
        'italic' => 'مائل',
        'unorderedlist' => 'قائمة غير مرتبة',
        'orderedlist' => 'قائمة مرتبة',
        'video' => 'فيديو',
        'image' => 'صورة',
        'link' => 'رابط',
        'horizontalrule' => 'إدراج خط أفقي',
        'fullscreen' => 'ملء الشاشة',
        'preview' => 'معاينة',
    ],
    'mediamanager' => [
        'insert_link' => 'إدراج رابط وسائط',
        'insert_image' => 'إدراج صورة وسائط',
        'insert_video' => 'إدراج فيديو وسائط',
        'insert_audio' => 'إدراج صوت وسائط',
        'invalid_file_empty_insert' => 'يرجى اختيار ملف لإدراج رابط إليه.',
        'invalid_file_single_insert' => 'يرجى اختيار ملف واحد.',
        'invalid_image_empty_insert' => 'يرجى اختيار صورة (أو صور) لإدراجها.',
        'invalid_video_empty_insert' => 'يرجى اختيار ملف فيديو لإدراجه.',
        'invalid_audio_empty_insert' => 'يرجى اختيار ملف صوتي لإدراجه.',
    ],
    'alert' => [
        'confirm_button_text' => 'موافق',
        'cancel_button_text' => 'إلغاء',
        'widget_remove_confirm' => 'إزالة هذه الأداة؟',
    ],
    'datepicker' => [
        'previousMonth' => 'الشهر السابق',
        'nextMonth' => 'الشهر التالي',
        'months' => ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
        'weekdays' => ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
        'weekdaysShort' => ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت']
    ],
    'colorpicker' => [
        'last_color' => 'استخدام اللون المحدد سابقًا',
        'aria_palette' => 'منطقة اختيار اللون',
        'aria_hue' => 'منزلق اختيار درجة اللون',
        'aria_opacity' => 'منزلق اختيار الشفافية',
    ],
    'filter' => [
        'group' => [
            'all' => 'الكل',
        ],
        'scopes' => [
            'apply_button_text' => 'تطبيق',
            'clear_button_text' => 'مسح',
        ],
        'dates' => [
            'all' => 'الكل',
            'filter_button_text' => 'تصفية',
            'reset_button_text' => 'إعادة تعيين',
            'date_placeholder' => 'التاريخ',
            'after_placeholder' => 'بعد',
            'before_placeholder' => 'قبل',
        ],
        'numbers' => [
            'all' => 'الكل',
            'filter_button_text' => 'تصفية',
            'reset_button_text' => 'إعادة تعيين',
            'min_placeholder' => 'الأدنى',
            'max_placeholder' => 'الأقصى',
        ],
    ],
    'eventlog' => [
        'show_stacktrace' => 'إظهار تتبع المكدس',
        'hide_stacktrace' => 'إخفاء تتبع المكدس',
        'tabs' => [
            'formatted' => 'منسّق',
            'raw' => 'خام',
        ],
        'editor' => [
            'title' => 'محرر الكود المصدري',
            'description' => 'يجب أن يكون نظام التشغيل لديك مهيأً للاستماع إلى أحد مخططات الروابط هذه.',
            'openWith' => 'فتح باستخدام',
            'remember_choice' => 'تذكّر الخيار المحدد لهذه الجلسة',
            'open' => 'فتح',
            'cancel' => 'إلغاء',
        ],
    ],
];
