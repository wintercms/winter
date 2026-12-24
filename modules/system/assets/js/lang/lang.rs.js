/*
 * This file has been compiled from: /modules/system/lang/rs/client.php
 */
if ($.wn === undefined) $.wn = {}
if ($.oc === undefined) $.oc = $.wn
if ($.wn.langMessages === undefined) $.wn.langMessages = {}
$.wn.langMessages['rs'] = $.extend(
    $.wn.langMessages['rs'] || {},
    {"markdowneditor":{"formatting":"Formatiranje","quote":"Citat","code":"Kod","header1":"Zaglavlje 1","header2":"Zaglavlje 2","header3":"Zaglavlje 3","header4":"Zaglavlje 4","header5":"Zaglavlje 5","header6":"Zaglavlje 6","bold":"Podebljaj","italic":"Ukosi","unorderedlist":"Neure\u0111ena lista","orderedlist":"Ure\u0111ena lista","video":"Video","image":"Slika","link":"Link","horizontalrule":"Ubaci horizontalnu liniju","fullscreen":"Ceo ekran","preview":"Pregled"},"mediamanager":{"insert_link":"Ubaci link","insert_image":"Ubaci sliku","insert_video":"Ubaci video zapis","insert_audio":"Ubaci zvu\u010dni zapis","invalid_file_empty_insert":"Odaberi fajl za ubacivanje linkova.","invalid_file_single_insert":"Odaberi jedan fajl za ubacivanje.","invalid_image_empty_insert":"Odaberi sliku\/slike za ubacivanje.","invalid_video_empty_insert":"Odaberi video zapis za ubacivanje.","invalid_audio_empty_insert":"Odaberi audio zapis za ubacivanje."},"alert":{"confirm_button_text":"OK","cancel_button_text":"Otka\u017ei","widget_remove_confirm":"Otkloni ovaj posredni\u010dki element?"},"datepicker":{"previousMonth":"Prethodni mesec","nextMonth":"Slede\u0107i mesec","months":["Januar","Februar","Mart","April","Maj","Juni","Juli","Avgust","Septembar","Oktobar","Novembar","Decembar"],"weekdays":["Nedelja","Ponedeljak","Utorak","Sreda","\u010cetvrtak","Petak","Subota"],"weekdaysShort":["Ned","Pon","Uto","Sre","\u010cet","Pet","Sub"]},"colorpicker":{"last_color":"Use previously selected color","aria_palette":"Color selection area","aria_hue":"Hue selection slider","aria_opacity":"Opacity selection slider","choose":"Ok"},"filter":{"group":{"all":"sve"},"scopes":{"apply_button_text":"Primeni","clear_button_text":"O\u010disti"},"dates":{"all":"svi","filter_button_text":"Filtriraj","reset_button_text":"Resetuj","date_placeholder":"Datum","after_placeholder":"Pre","before_placeholder":"Posle"},"numbers":{"all":"svi","filter_button_text":"Filtriraj","reset_button_text":"Resetuj","min_placeholder":"Minimum","max_placeholder":"Maksimum"}},"eventlog":{"show_stacktrace":"Prika\u017ei trag","hide_stacktrace":"Sakrij trag","tabs":{"formatted":"Formatiraj","raw":"Izvorno"},"editor":{"title":"Izvorni kod editora","description":"Va\u0161 operativni sistem treba da bude konfigurisan za oslu\u0161kivanje ovih URL \u0161ema.","openWith":"Otvori sa","remember_choice":"Zapamti izabranu opciju za ovu sesiju","open":"Otvori","cancel":"Otka\u017ei"}}}
);

//! moment.js locale configuration
//! locale : Serbian [sr]
//! author : Milan Janačković<milanjanackovic@gmail.com> : https://github.com/milan-j
//! author : Stefan Crnjaković <stefan@hotmail.rs> : https://github.com/crnjakovic

;(function (global, factory) {
   typeof exports === 'object' && typeof module !== 'undefined'
       && typeof require === 'function' ? factory(require('../moment')) :
   typeof define === 'function' && define.amd ? define(['../moment'], factory) :
   factory(global.moment)
}(this, (function (moment) { 'use strict';

    //! moment.js locale configuration

    var translator = {
        words: {
            //Different grammatical cases
            ss: ['sekunda', 'sekunde', 'sekundi'],
            m: ['jedan minut', 'jednog minuta'],
            mm: ['minut', 'minuta', 'minuta'],
            h: ['jedan sat', 'jednog sata'],
            hh: ['sat', 'sata', 'sati'],
            d: ['jedan dan', 'jednog dana'],
            dd: ['dan', 'dana', 'dana'],
            M: ['jedan mesec', 'jednog meseca'],
            MM: ['mesec', 'meseca', 'meseci'],
            y: ['jednu godinu', 'jedne godine'],
            yy: ['godinu', 'godine', 'godina'],
        },
        correctGrammaticalCase: function (number, wordKey) {
            if (
                number % 10 >= 1 &&
                number % 10 <= 4 &&
                (number % 100 < 10 || number % 100 >= 20)
            ) {
                return number % 10 === 1 ? wordKey[0] : wordKey[1];
            }
            return wordKey[2];
        },
        translate: function (number, withoutSuffix, key, isFuture) {
            var wordKey = translator.words[key],
                word;

            if (key.length === 1) {
                // Nominativ
                if (key === 'y' && withoutSuffix) return 'jedna godina';
                return isFuture || withoutSuffix ? wordKey[0] : wordKey[1];
            }

            word = translator.correctGrammaticalCase(number, wordKey);
            // Nominativ
            if (key === 'yy' && withoutSuffix && word === 'godinu') {
                return number + ' godina';
            }

            return number + ' ' + word;
        },
    };

    var sr = moment.defineLocale('sr', {
        months: 'januar_februar_mart_april_maj_jun_jul_avgust_septembar_oktobar_novembar_decembar'.split(
            '_'
        ),
        monthsShort:
            'jan._feb._mar._apr._maj_jun_jul_avg._sep._okt._nov._dec.'.split('_'),
        monthsParseExact: true,
        weekdays: 'nedelja_ponedeljak_utorak_sreda_četvrtak_petak_subota'.split(
            '_'
        ),
        weekdaysShort: 'ned._pon._uto._sre._čet._pet._sub.'.split('_'),
        weekdaysMin: 'ne_po_ut_sr_če_pe_su'.split('_'),
        weekdaysParseExact: true,
        longDateFormat: {
            LT: 'H:mm',
            LTS: 'H:mm:ss',
            L: 'D. M. YYYY.',
            LL: 'D. MMMM YYYY.',
            LLL: 'D. MMMM YYYY. H:mm',
            LLLL: 'dddd, D. MMMM YYYY. H:mm',
        },
        calendar: {
            sameDay: '[danas u] LT',
            nextDay: '[sutra u] LT',
            nextWeek: function () {
                switch (this.day()) {
                    case 0:
                        return '[u] [nedelju] [u] LT';
                    case 3:
                        return '[u] [sredu] [u] LT';
                    case 6:
                        return '[u] [subotu] [u] LT';
                    case 1:
                    case 2:
                    case 4:
                    case 5:
                        return '[u] dddd [u] LT';
                }
            },
            lastDay: '[juče u] LT',
            lastWeek: function () {
                var lastWeekDays = [
                    '[prošle] [nedelje] [u] LT',
                    '[prošlog] [ponedeljka] [u] LT',
                    '[prošlog] [utorka] [u] LT',
                    '[prošle] [srede] [u] LT',
                    '[prošlog] [četvrtka] [u] LT',
                    '[prošlog] [petka] [u] LT',
                    '[prošle] [subote] [u] LT',
                ];
                return lastWeekDays[this.day()];
            },
            sameElse: 'L',
        },
        relativeTime: {
            future: 'za %s',
            past: 'pre %s',
            s: 'nekoliko sekundi',
            ss: translator.translate,
            m: translator.translate,
            mm: translator.translate,
            h: translator.translate,
            hh: translator.translate,
            d: translator.translate,
            dd: translator.translate,
            M: translator.translate,
            MM: translator.translate,
            y: translator.translate,
            yy: translator.translate,
        },
        dayOfMonthOrdinalParse: /\d{1,2}\./,
        ordinal: '%d.',
        week: {
            dow: 1, // Monday is the first day of the week.
            doy: 7, // The week that contains Jan 7th is the first week of the year.
        },
    });

    return sr;

})));


moment.defineLocale('rs', { parentLocale: 'sr' });
