/* ===== ТЕЗКОР АДАПТЕРИ — ДАСТУРЧИ ФАҚАТ ШУ ФАЙЛНИ ЁЗАДИ (бир марта) =====
   Тезкор файллари (tezkor_ui.js, memo.js, tezkor_engine.js, *.json) ҳеч қачон
   қўлда ўзгартирилмайди. Сервер функция номлари бошқача бўлса — шу ерда улаймиз.
   Янгиланишда бу файл АЛМАШТИРИЛМАЙДИ.
   Юкланиш тартиби: асосий скрипт → tezkor_adapter.js → JSON → engine → ui → memo → tiroid_usi → anamnez.

   Мисол (фақат номи бошқача бўлганлари учун, қолганини ўчириб қўйинг):
   window.ageNow = () => getPatientAge();
   window.val    = name => document.querySelector(`[name="${name}"]`)?.value || '';
*/

// УЗИ ва анамнез модуллари (сервер майдонларига қараб ўзгартиринг):
// window.USI_MOUNT  = 'textarea[name="objective_note"]';
// window.USI_TARGET = 'input[name="objective"]';   // УЗИ қатори объектив майдонига (4.2.1)
// window.ANAM_TARGET = 'textarea[name="complaint"]';
