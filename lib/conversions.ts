/**
 * Conversion events TTR OS counts in Google Analytics 4 (TTR-3457, TTR-3566).
 * - phone_call_click: the first tap on any tel: link in a page view (a second tap on the same page is the same call).
 * generate_lead is not sent here: the main site has no form of its own (booking is the scheduler's iframe).
 * Each event goes out once: through gtag() when the Google tag is on the page (gtag queues it in dataLayer until
 * Google's script loads), otherwise as a Tag Manager dataLayer event. No number, name or other personal data is sent.
 */
export const PHONE_TAP_SCRIPT =
  `(function(){var f=false;document.addEventListener('click',function(e){var a=e.target&&e.target.closest&&e.target.closest('a[href^="tel:"]');` +
  `if(!a||f)return;f=true;var p={page_path:location.pathname};` +
  `if(window.gtag)window.gtag('event','phone_call_click',p);else(window.dataLayer=window.dataLayer||[]).push(Object.assign({event:'phone_call_click'},p))},true)})();`;
