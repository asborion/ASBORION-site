/* Thème de Noël ASBORION (temporaire)
   - S'active tout seul jusqu'à FIN (exclue), puis disparaît sans rien toucher.
   - Aperçu forcé : ajouter ?noel=1 à l'adresse ; désactivé : ?noel=0.
   Chargé dans <head> pour poser la classe avant l'affichage. */
(function () {
  'use strict';
  var FIN = new Date(2027, 0, 1, 0, 0, 0); // 1er janvier 2027, heure du visiteur

  var force = /[?&]noel=([01])/.exec(location.search);
  var actif = force ? force[1] === '1' : new Date() < FIN;
  if (!actif) return;
  document.documentElement.classList.add('noel');

  var en = (document.documentElement.lang || '').toLowerCase().indexOf('en') === 0;
  var TEXTE = en
    ? { avant: 'Christmas at ASBORION', corps: 'Essential <strong>€349</strong> and Business website <strong>€719</strong> until December 31', lien: 'See the offers',
        titre: '<strong>Christmas <span>offers</span></strong>', rappel: 'Essential €349 and Business website €719, until December 31.' }
    : { avant: 'Noël chez ASBORION', corps: 'Essentiel <strong>349 €</strong> et Vitrine <strong>719 €</strong> jusqu’au 31 décembre', lien: 'Voir les offres',
        titre: '<strong>Les offres <span>de Noël</span></strong>', rappel: 'Essentiel 349 € et Vitrine 719 €, jusqu’au 31 décembre.' };

  var FLECHE = ' <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';

  function cible() {
    var carte = document.querySelector('.service-card');
    if (document.querySelector('.noel-offres')) return '#offres-noel';
    if (carte) { carte.parentElement.id = carte.parentElement.id || 'formules'; return '#' + carte.parentElement.id; }
    return 'services.html';
  }

  function bandeau() {
    var header = document.querySelector('.site-header');
    if (!header || document.querySelector('.noel-bandeau')) return;
    var div = document.createElement('div');
    div.className = 'noel-bandeau';
    div.setAttribute('data-neige', '18');
    div.innerHTML =
      '<div class="noel-bandeau__inner">' +
      '<span class="noel-bandeau__texte">' + TEXTE.avant + ' · ' + TEXTE.corps + '</span>' +
      '<a class="noel-bandeau__lien" href="' + cible() + '">' + TEXTE.lien + FLECHE + '</a>' +
      '</div>';
    header.insertAdjacentElement('afterend', div);
  }

  /* Petit rappel en bas de page : photo du salon en fondu + neige + carte en verre */
  function rappel() {
    var footer = document.querySelector('.site-footer');
    var inner = footer && footer.querySelector('.site-footer__inner');
    if (!inner || footer.querySelector('.noel-rappel')) return;
    footer.setAttribute('data-neige', '35');
    var div = document.createElement('div');
    div.className = 'noel-rappel';
    div.innerHTML =
      '<p class="noel-rappel__texte">' + TEXTE.titre + TEXTE.rappel + '</p>' +
      '<a class="noel-bandeau__lien" href="' + cible() + '">' + TEXTE.lien + FLECHE + '</a>';
    inner.insertBefore(div, inner.firstChild);
  }

  /* Neige légère, dessinée sur un canvas dans chaque zone [data-neige] */
  function neige(zone) {
    var calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var c = document.createElement('canvas');
    c.setAttribute('aria-hidden', 'true');
    zone.insertBefore(c, zone.firstChild);
    var ctx = c.getContext('2d');
    var densite = parseInt(zone.getAttribute('data-neige'), 10) || 60;
    var w = 0, h = 0, dpr = 1, flocons = [], visible = true, raf = 0, t0 = 0;

    function taille() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = zone.clientWidth; h = zone.clientHeight;
      c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
      c.style.width = w + 'px'; c.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round(densite * Math.max(0.5, Math.min(2, (w * h) / (1000 * 500))));
      flocons = [];
      for (var i = 0; i < n; i++) flocons.push(nouveau(true));
      if (calme) dessiner(0);
    }
    function nouveau(partout) {
      var r = 0.8 + Math.random() * 2.2;
      return { x: Math.random() * w, y: partout ? Math.random() * h : -6, r: r,
               v: 12 + r * 9 + Math.random() * 10, a: 0.35 + Math.random() * 0.5,
               p: Math.random() * Math.PI * 2, d: 8 + Math.random() * 14 };
    }
    function dessiner(dt) {
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < flocons.length; i++) {
        var f = flocons[i];
        f.y += f.v * dt; f.p += dt * 0.8;
        if (f.y > h + 6) flocons[i] = f = nouveau(false);
        var x = f.x + Math.sin(f.p) * f.d;
        ctx.globalAlpha = f.a;
        ctx.beginPath(); ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = '#fff9ee'; ctx.shadowColor = 'rgba(255,249,238,0.8)'; ctx.shadowBlur = f.r * 2;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    function boucle(t) {
      raf = 0;
      if (!visible) return;
      var dt = t0 ? Math.min((t - t0) / 1000, 0.05) : 0; t0 = t;
      dessiner(dt);
      raf = requestAnimationFrame(boucle);
    }
    taille();
    window.addEventListener('resize', function () { taille(); });
    if (calme) return;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) {
        visible = e[0].isIntersecting; t0 = 0;
        if (visible && !raf) raf = requestAnimationFrame(boucle);
      }).observe(zone);
    } else {
      raf = requestAnimationFrame(boucle);
    }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { visible = false; } else { visible = true; t0 = 0; if (!raf) raf = requestAnimationFrame(boucle); }
    });
  }

  function demarrer() {
    bandeau();
    rappel();
    var zones = document.querySelectorAll('[data-neige]');
    for (var i = 0; i < zones.length; i++) neige(zones[i]);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer);
  else demarrer();
})();
