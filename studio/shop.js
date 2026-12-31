/* studio/shop.js (31 Dec 2026): the shop's rows in the Studio. "Sell and earn" is for everyone; "Shop and sellers" stands under "Only you".
   The pages themselves are store/seller.js, the same ones the product page shows. */
(function () {
  'use strict';
  var W = window, C = W.LowiShopCore, S = W.LowiSeller; if (!C || !S || W.StudioShop) return;
  var L = (function () { var l = ''; try { l = localStorage.getItem('lowispike.lang') || ''; } catch (e) { } l = String(l || navigator.language || 'en').slice(0, 2).toLowerCase(); return l === 'de' || l === 'es' ? l : 'en'; })();
  var FN = 'https://vnfwmifmsfecascwaody.supabase.co/functions/v1/shop', PUBKEY = 'sb_publishable_iVA3wCYxzfWu2q8SSgieWw_adXbx4Qd';   /* the app's public client key */
  function call(body) {
    var sb = W.__studioSB; if (!sb || !sb.auth) return Promise.reject(new Error('sign_in'));
    return sb.auth.getSession().then(function (r) { var s = r && r.data && r.data.session; if (!s) throw new Error('sign_in');
      return fetch(FN, {method: 'POST', headers: {'Content-Type': 'application/json', apikey: PUBKEY, Authorization: 'Bearer ' + s.access_token}, body: JSON.stringify(body)}); })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j && j.error || 'http'); return j; }); });
  }
  function page(id, title, draw) { W.StudioPages.push(id, {title: title, cls: 'sl-pg', tray: true, html: '<div class="sl-box"></div>', render: function (b) { draw(b.querySelector('.sl-box'), {lang: L, call: call}); }}); }
  var SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  W.StudioShop = {
    icon: function () { return SVG + '<path d="M4 9.5V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9.5"/><path d="M3 9l1.8-5h14.4L21 9a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z"/></svg>'; },
    title: function () { return C.t('myT', L); }, sub: function () { return C.t('myRow', L); }, ownTitle: function () { return C.t('ownT', L); }, ownSub: function () { return C.t('ownRow', L); },
    /* someone without an account gets the Studio's one sign-in sheet first */
    open: function () { var m = W.StudioMember, s = m && m.state ? m.state() : null; if (s && !s.signed) { m.doorSheet('view'); return; } page('sell', C.t('myT', L), S.me); },
    owner: function () { page('sellers', C.t('ownT', L), S.owner); }
  };
})();
