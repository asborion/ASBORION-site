/* ==========================================================
   ASBORION — Scripts du site
   1. Apparition douce des blocs au défilement
   2. Année automatique dans le pied de page
   3. Formulaire de contact (Netlify Forms, sinon messagerie pré-remplie)
   4. Formulaire d'avis
   5. Affichage des avis validés (fichier avis.json)
   6. Carrousel des projets (accueil)
   7. Démos en vidéo qui défilent toutes seules
   ========================================================== */

// Adresse qui reçoit les demandes de devis
const CONTACT_EMAIL = "contact@asborion.com";

/* ---------- Langue de la page (fr ou en) ---------- */
const LANG = document.documentElement.lang.startsWith("en") ? "en" : "fr";
const MESSAGES = {
  fr: {
    missing: "Merci de remplir votre nom, un email valide et votre message.",
    pick: "Choisissez une réponse pour continuer.",
    missingMessage: "Dites-m’en un peu plus sur votre projet pour continuer.",
    missingContact: "Merci d’indiquer votre nom et un email valide.",
    mailOpen: "Votre messagerie s'ouvre avec la demande pré-remplie.",
    sent: "Merci ! Votre demande est bien envoyée. Je vous réponds sous 48h.",
    needComment: "Merci de saisir votre commentaire.",
    photoSize: "La photo doit faire 5 Mo maximum.",
    anon: "Client anonyme",
    unspecified: "Non précisé",
    reviewMail: "Votre messagerie s’ouvre avec un brouillon. Envoyez l’e-mail pour transmettre votre avis.",
    reviewThanks: "Merci pour votre avis ! Il sera publié après relecture.",
    reviewToast: "Merci pour votre avis !",
  },
  en: {
    missing: "Please enter your name, a valid email and your message.",
    pick: "Pick an answer to continue.",
    missingMessage: "Tell me a little about your project to continue.",
    missingContact: "Please enter your name and a valid email.",
    mailOpen: "Your email app is opening with your request pre-filled.",
    sent: "Thank you! Your request has been sent. I'll reply within 48 hours.",
    needComment: "Please enter your comment.",
    photoSize: "The photo must be 5 MB or less.",
    anon: "Anonymous client",
    unspecified: "Not specified",
    reviewMail: "Your email app is opening with a draft. Send the email to submit your review.",
    reviewThanks: "Thank you for your review! It will be published after approval.",
    reviewToast: "Thank you for your review!",
  },
};
const t = (key) => MESSAGES[LANG][key];

document.addEventListener("DOMContentLoaded", () => {
  setupReveal();
  setupYear();
  setupContactForm();
  setupReviewsList();
});

/* ---------- 1. Apparition au défilement ---------- */
function setupReveal() {
  const items = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("is-visible"));
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );
  items.forEach((el) => observer.observe(el));
}

/* ---------- 2. Année ---------- */
function setupYear() {
  document.querySelectorAll("[data-year]").forEach((el) => {
    el.textContent = new Date().getFullYear();
  });
}

/* ---------- Notification ---------- */
let toastTimer;
function showToast(message, type = "success") {
  let toast = document.querySelector(".toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.className = "toast";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.toggle("toast--error", type === "error");
  requestAnimationFrame(() => toast.classList.add("is-visible"));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 4000);
}

/* ---------- 3. Formulaire de contact (une question par étape) ---------- */
function setupContactForm() {
  const form = document.querySelector("#contact-form");
  if (!form) return;

  const steps = Array.from(form.querySelectorAll(".step"));
  const current = form.querySelector("[data-current]");
  const bar = form.querySelector("[data-bar]");
  let index = 0;

  const show = (i) => {
    steps[index].hidden = true;
    index = i;
    steps[index].hidden = false;
    current.textContent = index + 1;
    bar.style.width = ((index + 1) / steps.length) * 100 + "%";
    steps[index].querySelector(".step__title").focus({ preventScroll: true });
    form.scrollIntoView({ block: "start", behavior: "smooth" });
  };

  // Une étape est valide si ses choix obligatoires et ses champs requis sont remplis
  const validate = (step) => {
    const group = step.querySelector('.choices input[type="radio"]');
    if (group && step.dataset.step !== "2" && !step.querySelector("input:checked")) {
      step.querySelector(".choices").classList.add("is-invalid");
      showToast(t("pick"), "error");
      return false;
    }
    if (step.dataset.step === "2" && !step.querySelector("input:checked") && !form.querySelector("#date").value) {
      step.querySelector(".choices").classList.add("is-invalid");
      showToast(t("pick"), "error");
      return false;
    }
    const bad = Array.from(step.querySelectorAll(".input")).filter((input) => {
      const v = input.value.trim();
      if (input.required && !v) return true;
      return input.type === "email" && v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
    });
    if (bad.length) {
      bad.forEach((input) => input.setAttribute("aria-invalid", "true"));
      bad[0].focus();
      showToast(t(step.dataset.step === "5" ? "missingContact" : "missingMessage"), "error");
      return false;
    }
    return true;
  };

  form.querySelectorAll("[data-next]").forEach((btn) =>
    btn.addEventListener("click", () => { if (validate(steps[index])) show(index + 1); })
  );
  form.querySelectorAll("[data-back]").forEach((btn) =>
    btn.addEventListener("click", () => show(index - 1))
  );

  // Un choix unique fait passer à l'étape suivante tout seul
  form.querySelectorAll('.choices input[type="radio"]').forEach((radio) => {
    radio.addEventListener("change", () => {
      radio.closest(".choices").classList.remove("is-invalid");
      const step = radio.closest(".step");
      if (step.dataset.step === "2") form.querySelector("#date").value = "";
      setTimeout(() => { if (steps[index] === step) show(index + 1); }, 280);
    });
  });
  form.querySelector("#date").addEventListener("change", () => {
    form.querySelectorAll('input[name="delai"]').forEach((r) => { r.checked = false; });
    form.querySelector('[data-step="2"] .choices').classList.remove("is-invalid");
  });

  // Retire l'erreur dès que l'on retape ; Entrée passe à la suite
  form.querySelectorAll(".input").forEach((input) => {
    input.addEventListener("input", () => input.removeAttribute("aria-invalid"));
    if (input.tagName === "INPUT") {
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && index < steps.length - 1) {
          e.preventDefault();
          if (validate(steps[index])) show(index + 1);
        }
      });
    }
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (index < steps.length - 1) { if (validate(steps[index])) show(index + 1); return; }
    for (let i = 0; i < steps.length; i++) {
      if (!validate(steps[i])) { if (i !== index) show(i); return; }
    }

    const data = new FormData(form);
    const get = (k) => String(data.get(k) || "").trim();
    const when = get("date") || get("delai");
    const subject = `Demande de devis — ${get("projectType")}`;
    const body =
      `Nom : ${get("name")}\nEmail : ${get("email")}\nTéléphone : ${get("phone") || t("unspecified")}\n` +
      `Type de projet : ${get("projectType")}\nPour quand : ${when || t("unspecified")}\n` +
      `Budget : ${get("budget") || t("unspecified")}\n\n${get("message")}`;
    const openMail = () => {
      window.location.href =
        `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      showToast(t("mailOpen"));
    };

    // Envoi via Netlify Forms ; si le site n'est pas sur Netlify, on ouvre la messagerie.
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    fetch("/", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(data).toString(),
    })
      .then((response) => {
        if (!response.ok) throw new Error("Envoi impossible");
        form.reset();
        show(0);
        showToast(t("sent"));
      })
      .catch(openMail)
      .finally(() => { button.disabled = false; });
  });
}

/* ---------- 4. Avis clients ----------
   Envoi via Netlify Forms (avec photo facultative).
   Sinon, la messagerie s'ouvre avec un brouillon.
   Aucun avis n'est publié automatiquement : tu les ajoutes toi-même après relecture. */
document.addEventListener("DOMContentLoaded", () => {
  const form = document.querySelector("#review-form");
  if (!form) return;
  const status = form.querySelector("#review-status");
  const comment = form.querySelector("#review-comment");
  const photo = form.querySelector("#review-photo");
  const MAX_PHOTO = 5 * 1024 * 1024;

  comment.addEventListener("input", () => comment.setCustomValidity(""));
  photo.addEventListener("change", () => photo.setCustomValidity(""));

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    comment.setCustomValidity(String(comment.value).trim() ? "" : t("needComment"));
    const file = photo.files[0];
    photo.setCustomValidity(file && file.size > MAX_PHOTO ? t("photoSize") : "");
    if (!form.reportValidity()) return;

    const data = new FormData(form);
    const name = String(data.get("displayName") || "").trim() || t("anon");
    const company = String(data.get("company") || "").trim() || t("unspecified");

    const openMail = () => {
      const body = [
        "Nom affiché : " + name,
        "Entreprise / projet : " + company,
        "Note : " + data.get("rating") + "/5",
        "", String(comment.value).trim(), "",
        LANG === "en" ? "I allow the publication of this review and the information I share, after approval." : "J’autorise la publication de cet avis et des informations que je transmets, après validation.",
        file ? (LANG === "en" ? "Photo: please attach it to this email before sending." : "Photo : merci de la joindre à cet e-mail avant l’envoi.") : "",
      ].join("\n");
      window.location.href = "mailto:" + CONTACT_EMAIL + "?subject=" +
        encodeURIComponent("Avis client — ASBORION") + "&body=" + encodeURIComponent(body);
      status.textContent = t("reviewMail");
    };

    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    fetch("/", { method: "POST", body: data })
      .then((response) => {
        if (!response.ok) throw new Error("Envoi impossible");
        form.reset();
        status.textContent = t("reviewThanks");
        showToast(t("reviewToast"));
      })
      .catch(openMail)
      .finally(() => { button.disabled = false; });
  });
});

/* ---------- 5. Avis validés ----------
   Les avis affichés viennent du fichier avis.json (à la racine du site).
   Pour publier un avis reçu dans Netlify > Forms : copie-le dans avis.json, puis republie le site.
   Tant que avis.json est vide ([]), la liste reste cachée. */
function setupReviewsList() {
  const list = document.querySelector("#reviews-list");
  if (!list) return;
  fetch(list.dataset.src)
    .then((response) => (response.ok ? response.json() : []))
    .then((reviews) => {
      if (!Array.isArray(reviews) || !reviews.length) return;
      reviews.forEach((review) => {
        const card = document.createElement("figure");
        card.className = "tile review";
        const rating = Math.max(1, Math.min(5, Number(review.note) || 5));
        const stars = document.createElement("p");
        stars.className = "review__stars";
        stars.textContent = "★".repeat(rating) + "☆".repeat(5 - rating);
        stars.setAttribute("aria-label", LANG === "en" ? `${rating} out of 5` : `${rating} sur 5`);
        const comment = document.createElement("blockquote");
        comment.className = "review__comment";
        comment.textContent = review.commentaire || "";
        const author = document.createElement("figcaption");
        author.className = "review__author";
        author.textContent = review.nom || t("anon");
        if (review.entreprise) {
          const company = document.createElement("span");
          company.textContent = " · " + review.entreprise;
          author.appendChild(company);
        }
        card.append(stars, comment, author);
        list.appendChild(card);
      });
      list.hidden = false;
    })
    .catch(() => {});
}


/* ---------- 6. Carrousel des projets (accueil) ---------- */
document.querySelectorAll("[data-carousel]").forEach((carousel) => {
  const track = carousel.querySelector(".carousel__track");
  const slides = Array.from(track.children);
  const dots = carousel.querySelector(".carousel__dots");
  const [prev, next] = carousel.querySelectorAll(".carousel__btn");
  slides.forEach(() => dots.appendChild(document.createElement("span")));

  // Indice de la diapositive la plus proche du centre
  const current = () => {
    const mid = track.scrollLeft + track.clientWidth / 2;
    let best = 0, gap = Infinity;
    slides.forEach((s, i) => {
      const d = Math.abs(s.offsetLeft + s.offsetWidth / 2 - mid);
      if (d < gap) { gap = d; best = i; }
    });
    return best;
  };
  const go = (i) => {
    const s = slides[Math.max(0, Math.min(slides.length - 1, i))];
    track.scrollTo({ left: s.offsetLeft - (track.clientWidth - s.offsetWidth) / 2 });
  };
  const update = () => {
    const i = current();
    Array.from(dots.children).forEach((d, k) => d.classList.toggle("is-active", k === i));
    prev.disabled = i === 0;
    next.disabled = i === slides.length - 1;
  };

  prev.addEventListener("click", () => go(current() - 1));
  next.addEventListener("click", () => go(current() + 1));
  track.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); go(current() + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(current() - 1); }
  });
  let raf;
  track.addEventListener("scroll", () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); }, { passive: true });
  window.addEventListener("resize", update);
  update();
});

/* ---------- 7. Démos en vidéo qui défilent toutes seules ---------- */
document.querySelectorAll("[data-marquee]").forEach((marquee) => {
  const track = marquee.querySelector(".marquee__track");
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Liste doublée pour une boucle sans à-coup
  if (!still) {
    Array.from(track.children).forEach((item) => {
      const copy = item.cloneNode(true);
      copy.setAttribute("aria-hidden", "true");
      track.appendChild(copy);
    });
  }

  // Les vidéos ne tournent que lorsqu'elles sont à l'écran
  const videos = track.querySelectorAll("video");
  if (!("IntersectionObserver" in window)) { videos.forEach((v) => v.play().catch(() => {})); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.preload = "auto"; e.target.play().catch(() => {}); }
      else e.target.pause();
    });
  }, { threshold: 0.2 });
  videos.forEach((v) => io.observe(v));
});
