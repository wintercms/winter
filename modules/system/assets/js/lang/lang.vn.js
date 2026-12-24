/*
 * This file has been compiled from: /modules/system/lang/vn/client.php
 */
if ($.wn === undefined) $.wn = {}
if ($.oc === undefined) $.oc = $.wn
if ($.wn.langMessages === undefined) $.wn.langMessages = {}
$.wn.langMessages['vn'] = $.extend(
    $.wn.langMessages['vn'] || {},
    {"markdowneditor":{"formatting":"\u0110\u1ecbnh d\u1ea1ng","quote":"\u0110o\u1ea1n tr\u00edch d\u1eabn","code":"Code","header1":"Ti\u00eau \u0111\u1ec1 1","header2":"Ti\u00eau \u0111\u1ec1 2","header3":"Ti\u00eau \u0111\u1ec1 3","header4":"Ti\u00eau \u0111\u1ec1 4","header5":"Ti\u00eau \u0111\u1ec1 5","header6":"Ti\u00eau \u0111\u1ec1 6","bold":"Ch\u1eef \u0111\u1eadm","italic":"Ch\u1eef nghi\u00eang","unorderedlist":"Danh s\u00e1ch kh\u00f4ng th\u1ee9 t\u1ef1","orderedlist":"Danh s\u00e1ch c\u00f3 th\u1ee9 t\u1ef1","video":"Video","image":"H\u00ecnh \u1ea3nh","link":"Link","horizontalrule":"Ch\u00e8n d\u00f2ng k\u1ebb ngang","fullscreen":"To\u00e0n m\u00e0n h\u00ecnh","preview":"Xem tr\u01b0\u1edbc"},"mediamanager":{"insert_link":"Ch\u00e8n Link","insert_image":"Ch\u00e8n h\u00ecnh \u1ea3nh","insert_video":"Ch\u00e8n Video","insert_audio":"Ch\u00e8n t\u1ec7p \u00e2m thanh","invalid_file_empty_insert":"Vui l\u00f2ng ch\u1ecdn file \u0111\u1ec3 ch\u00e8n v\u00e0o link.","invalid_file_single_insert":"Ch\u1ecdn m\u1ed9t file duy nh\u1ea5t.","invalid_image_empty_insert":"Ch\u1ecdn m\u1ed9t ho\u1eb7c nhi\u1ec1u \u1ea3nh \u0111\u1ec3 ch\u00e8n v\u00e0o.","invalid_video_empty_insert":"Ch\u1ecdn video \u0111\u1ec3 ch\u00e8n v\u00e0o.","invalid_audio_empty_insert":"Ch\u1ecdn t\u1ec7p tin audio \u0111\u1ec3 ch\u00e8n v\u00e0o."},"alert":{"confirm_button_text":"\u0110\u1ed3ng \u00fd","cancel_button_text":"B\u1ecf qua","widget_remove_confirm":"\u0110\u1ed3ng \u00fd x\u00f3a widget n\u00e0y?"},"datepicker":{"previousMonth":"Th\u00e1ng tr\u01b0\u1edbc","nextMonth":"Th\u00e1ng ti\u1ebfp theo","months":["Th\u00e1ng gi\u00eang","Th\u00e1ng 2","Th\u00e1ng 3","Th\u00e1ng 4","Th\u00e1ng 5","Th\u00e1ng 6","Th\u00e1ng 7","Th\u00e1ng 8","Th\u00e1ng 9","Th\u00e1ng 10","Th\u00e1ng 11","Th\u00e1ng 12"],"weekdays":["Ch\u1ee7 nh\u1eadt","Th\u1ee9 2","Th\u1ee9 3","Th\u1ee9 4","Th\u1ee9 5","Th\u1ee9 6","Th\u1ee9 7"],"weekdaysShort":["CN","T2","T3","T4","T5","T6","T7"]},"colorpicker":{"last_color":"Use previously selected color","aria_palette":"Color selection area","aria_hue":"Hue selection slider","aria_opacity":"Opacity selection slider","choose":"Ch\u1ecdn"},"filter":{"group":{"all":"t\u1ea5t c\u1ea3"},"scopes":{"apply_button_text":"Apply","clear_button_text":"Clear"},"dates":{"all":"t\u1ea5t c\u1ea3","filter_button_text":"L\u1ecdc","reset_button_text":"Reset","date_placeholder":"Ng\u00e0y","after_placeholder":"Sau ng\u00e0y","before_placeholder":"Tr\u01b0\u1edbc ng\u00e0y"},"numbers":{"all":"all","filter_button_text":"L\u1ecdc","reset_button_text":"Reset","min_placeholder":"Nh\u1ecf nh\u1ea5t","max_placeholder":"L\u1edbn nh\u1ea5t"}},"eventlog":{"show_stacktrace":"Hi\u1ec3n th\u1ecb ng\u0103n x\u1ebfp","hide_stacktrace":"\u1ea8n ng\u0103n x\u1ebfp","tabs":{"formatted":"\u0110\u00e3 \u0111\u1ecbnh d\u1ea1ng","raw":"Raw"},"editor":{"title":"Tr\u00ecnh so\u1ea1n th\u1ea3o code","description":"H\u1ec7 th\u1ed1ng c\u1ee7a b\u1ea1n c\u1ea7n \u0111\u01b0\u1ee3c c\u1ea5u h\u00ecnh \u0111\u1ec3 hi\u1ec3u \u0111\u01b0\u1ee3c m\u1ed9t trong nh\u1eefng c\u1ea5u tr\u00fac URL n\u00e0y","openWith":"M\u1edf b\u1eb1ng","remember_choice":"Nh\u1edb l\u1ef1a ch\u1ecdn n\u00e0y cho c\u00e1c l\u1ea7n ti\u1ebfp theo","open":"M\u1edf ra","cancel":"B\u1ecf qua"}}}
);

//! moment.js locale configuration
//! locale : Vietnamese [vi]
//! author : Bang Nguyen : https://github.com/bangnk
//! author : Chien Kira : https://github.com/chienkira

;(function (global, factory) {
   typeof exports === 'object' && typeof module !== 'undefined'
       && typeof require === 'function' ? factory(require('../moment')) :
   typeof define === 'function' && define.amd ? define(['../moment'], factory) :
   factory(global.moment)
}(this, (function (moment) { 'use strict';

    //! moment.js locale configuration

    var vi = moment.defineLocale('vi', {
        months: 'tháng 1_tháng 2_tháng 3_tháng 4_tháng 5_tháng 6_tháng 7_tháng 8_tháng 9_tháng 10_tháng 11_tháng 12'.split(
            '_'
        ),
        monthsShort:
            'Thg 01_Thg 02_Thg 03_Thg 04_Thg 05_Thg 06_Thg 07_Thg 08_Thg 09_Thg 10_Thg 11_Thg 12'.split(
                '_'
            ),
        monthsParseExact: true,
        weekdays: 'chủ nhật_thứ hai_thứ ba_thứ tư_thứ năm_thứ sáu_thứ bảy'.split(
            '_'
        ),
        weekdaysShort: 'CN_T2_T3_T4_T5_T6_T7'.split('_'),
        weekdaysMin: 'CN_T2_T3_T4_T5_T6_T7'.split('_'),
        weekdaysParseExact: true,
        meridiemParse: /sa|ch/i,
        isPM: function (input) {
            return /^ch$/i.test(input);
        },
        meridiem: function (hours, minutes, isLower) {
            if (hours < 12) {
                return isLower ? 'sa' : 'SA';
            } else {
                return isLower ? 'ch' : 'CH';
            }
        },
        longDateFormat: {
            LT: 'HH:mm',
            LTS: 'HH:mm:ss',
            L: 'DD/MM/YYYY',
            LL: 'D MMMM [năm] YYYY',
            LLL: 'D MMMM [năm] YYYY HH:mm',
            LLLL: 'dddd, D MMMM [năm] YYYY HH:mm',
            l: 'DD/M/YYYY',
            ll: 'D MMM YYYY',
            lll: 'D MMM YYYY HH:mm',
            llll: 'ddd, D MMM YYYY HH:mm',
        },
        calendar: {
            sameDay: '[Hôm nay lúc] LT',
            nextDay: '[Ngày mai lúc] LT',
            nextWeek: 'dddd [tuần tới lúc] LT',
            lastDay: '[Hôm qua lúc] LT',
            lastWeek: 'dddd [tuần trước lúc] LT',
            sameElse: 'L',
        },
        relativeTime: {
            future: '%s tới',
            past: '%s trước',
            s: 'vài giây',
            ss: '%d giây',
            m: 'một phút',
            mm: '%d phút',
            h: 'một giờ',
            hh: '%d giờ',
            d: 'một ngày',
            dd: '%d ngày',
            w: 'một tuần',
            ww: '%d tuần',
            M: 'một tháng',
            MM: '%d tháng',
            y: 'một năm',
            yy: '%d năm',
        },
        dayOfMonthOrdinalParse: /\d{1,2}/,
        ordinal: function (number) {
            return number;
        },
        week: {
            dow: 1, // Monday is the first day of the week.
            doy: 4, // The week that contains Jan 4th is the first week of the year.
        },
    });

    return vi;

})));


moment.defineLocale('vn', { parentLocale: 'vi' });
