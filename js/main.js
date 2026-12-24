// Kam maji chodit odpovedi z formulare.
// RSVP_FORM je kod z aktivacniho e-mailu FormSubmit, ne e-mailova adresa.
// Druhou adresu doplnte do RSVP_EMAIL_KOPIE, dostane kopii kazde odpovedi.
const RSVP_EMAIL = "radka.skacelova.33@gmail.com";
const RSVP_FORM = "831fa797da80f99e623a2081992b881a";
const RSVP_EMAIL_KOPIE = "";

const form = document.querySelector("#rsvp");
const group = document.querySelector("#spolecnost");
const statusBox = document.querySelector("#form-status");
const thanks = document.querySelector("#dekujeme");
const thanksText = document.querySelector("#dekujeme-text");
const preview = document.querySelector("#nahled");
const previewData = document.querySelector("#nahled-data");
const again = document.querySelector("#zpet-nahled");
const fileBanner = document.querySelector("#soubor-upozorneni");
const navLinks = [...document.querySelectorAll(".site-nav a")];

const isLocal = ["localhost", "127.0.0.1"].includes(location.hostname);
const isFile = location.protocol === "file:";
const isPlaceholderEmail = !RSVP_EMAIL || RSVP_EMAIL === "vas-email@example.com";

if (isFile && fileBanner) fileBanner.hidden = false;

if (isPlaceholderEmail) {
  console.info("RSVP: ukazkovy e-mail. Formular se jen nahleduje. Zmente RSVP_EMAIL v js/main.js.");
}

function setActive(link) {
  navLinks.forEach((item) => {
    const on = item === link;
    item.classList.toggle("is-active", on);
    if (on) item.setAttribute("aria-current", "true");
    else item.removeAttribute("aria-current");
  });
}

navLinks.forEach((link) => {
  link.addEventListener("click", () => setActive(link));
});

const sections = navLinks
  .map((link) => document.querySelector(link.getAttribute("href")))
  .filter(Boolean);

if ("IntersectionObserver" in window) {
  const spy = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const link = navLinks.find((item) => item.getAttribute("href") === `#${entry.target.id}`);
        if (link) setActive(link);
      });
    },
    { rootMargin: "-45% 0px -50% 0px", threshold: 0.01 }
  );
  sections.forEach((section) => spy.observe(section));
}

function syncSleep() {
  const staying = form.nocleh.value === "postel" || form.nocleh.value === "lehatko";
  const coming = form.ucast.value === "ano";
  const box = document.querySelector("#noc-pocet");
  box.hidden = !staying;
  form.nocujicich.disabled = !staying || !coming;
  form.nocujicich.required = staying && coming;
}

function syncAttendance() {
  const coming = form.ucast.value === "ano";
  group.hidden = !coming;
  group.querySelectorAll("input, select, textarea").forEach((field) => {
    field.disabled = !coming;
  });
  form.pocet.required = coming;
  form.omezeni.required = coming;
  syncSleep();
}

form.querySelectorAll('input[name="ucast"]').forEach((radio) => {
  radio.addEventListener("change", syncAttendance);
});
form.querySelectorAll('input[name="nocleh"]').forEach((radio) => {
  radio.addEventListener("change", syncSleep);
});
syncAttendance();

function showErrors(errors) {
  statusBox.className = "form-status is-error";
  statusBox.replaceChildren();
  const list = document.createElement("ul");
  errors.forEach((message) => {
    const item = document.createElement("li");
    item.textContent = message;
    list.append(item);
  });
  statusBox.append(list);
  statusBox.focus();
}

function clearStatus() {
  statusBox.className = "form-status";
  statusBox.replaceChildren();
}

function wholeNumber(raw) {
  const text = String(raw).trim().replace(/\s/g, "").replace(",", ".").replace(/\.(?:0+)?$/, "");
  if (text === "") return null;
  if (!/^\d+$/.test(text)) return NaN;
  return Number(text);
}

function checkCount(raw, emptyMessage, rangeMessage) {
  const count = wholeNumber(raw);
  if (count === null) return emptyMessage;
  if (!Number.isInteger(count) || count < 1 || count > 30) return rangeMessage;
  return "";
}

function validate() {
  const errors = [];
  if (form.jmeno.value.trim().length < 2) errors.push("Napište prosím jména.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.value.trim())) {
    errors.push("E-mail nevypadá správně.");
  }
  if (!form.ucast.value) errors.push("Vyberte, jestli přijdete.");
  if (form.ucast.value === "ano") {
    const countError = checkCount(
      form.pocet.value,
      "Doplňte počet osob.",
      "Počet osob napište jako celé číslo od 1 do 30."
    );
    if (countError) errors.push(countError);
    if (form.omezeni.value.trim().length < 2) {
      errors.push("Napište potravinové intolerance, nebo že žádné nemáte.");
    }
    if (!form.nocleh.value) errors.push("Vyberte, jestli chcete přespat.");
    if (form.nocleh.value === "postel" || form.nocleh.value === "lehatko") {
      const sleepError = checkCount(
        form.nocujicich.value,
        "Doplňte, kolik vás bude spát.",
        "Počet na noc napište jako celé číslo od 1 do 30."
      );
      if (sleepError) errors.push(sleepError);
    }
  }
  if (form.zprava.value.trim().length > 2000) errors.push("Zpráva je moc dlouhá.");
  return errors;
}

function payload() {
  const coming = form.ucast.value === "ano";
  const data = {
    _subject: "Potvrzení účasti na svatbě",
    _template: "table",
    _captcha: "false",
    _replyto: form.email.value.trim(),
    Jména: form.jmeno.value.trim(),
    "E-mail": form.email.value.trim(),
    Účast: coming ? "Ano, přijdeme" : "Ne, tentokrát nedorazíme",
  };
  if (coming) {
    data["Počet osob"] = form.pocet.value;
    data["Potravinové intolerance"] = form.omezeni.value.trim();
    const sleepLabel = {
      postel: "Chceme přespat v areálu",
      lehatko: "Stačí lehátko v teple pod střechou",
      ne: "Nocleh nepotřebujeme",
    };
    data.Nocleh = sleepLabel[form.nocleh.value] || form.nocleh.value;
    if (form.nocleh.value === "postel" || form.nocleh.value === "lehatko") {
      data["Počet na noc"] = form.nocujicich.value;
    }
  }
  if (form.zprava.value.trim()) data.Zpráva = form.zprava.value.trim();
  return data;
}

function showPairs(target, data) {
  target.replaceChildren();
  Object.entries(data)
    .filter(([key]) => !key.startsWith("_"))
    .forEach(([key, value]) => {
      const dt = document.createElement("dt");
      dt.textContent = key;
      const dd = document.createElement("dd");
      dd.textContent = value;
      target.append(dt, dd);
    });
}

function showThanks(coming) {
  form.hidden = true;
  preview.hidden = true;
  thanksText.textContent = coming
    ? "Vaše odpověď je u nás. Kdyby se něco změnilo, napište nám."
    : "Mrzí nás, že tentokrát nedorazíte, a děkujeme, že jste nám dali vědět.";
  thanks.hidden = false;
  thanks.querySelector("h3").focus();
}

again.addEventListener("click", () => {
  preview.hidden = true;
  thanks.hidden = true;
  form.hidden = false;
  clearStatus();
  form.jmeno.focus();
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearStatus();
  if (form.website.value) {
    showThanks(true);
    return;
  }

  const errors = validate();
  if (errors.length) {
    showErrors(errors);
    return;
  }

  const data = payload();
  const coming = form.ucast.value === "ano";
  console.info("RSVP", data);

  if (isFile) {
    showErrors(["Stránku otevřete přes nahled.bat, ať jde odpověď vyzkoušet."]);
    return;
  }

  if (isPlaceholderEmail) {
    form.hidden = true;
    thanks.hidden = true;
    showPairs(previewData, data);
    preview.hidden = false;
    preview.querySelector("h3").focus();
    return;
  }

  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = "Odesílám, chvíli to trvá…";
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 90000);
  try {
    if (RSVP_EMAIL_KOPIE) data._cc = RSVP_EMAIL_KOPIE;
    const response = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(RSVP_FORM)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(data),
      signal: controller.signal,
    });
    let body = null;
    try {
      body = await response.json();
    } catch (error) {
      body = null;
    }
    const message = String((body && (body.message || body.error)) || "");
    const rejected = body && String(body.success).toLowerCase() === "false";
    if (!response.ok || rejected) throw new Error(message || String(response.status));
    showThanks(coming);
  } catch (error) {
    console.error(error);
    const detail = String(error && error.message ? error.message : "");
    const activation = /activat|confirm your email|check your (inbox|email|spam)/i.test(detail);
    const timedOut = error && error.name === "AbortError";
    showErrors([
      activation
        ? "FormSubmit ještě chce potvrzení. Nový odkaz Activate Form nech chvíli načíst. Když stránka spadne na čas, pošli formulář znovu."
        : timedOut
          ? "FormSubmit teď odpovídá moc pomalu a odeslání nestihlo dojít. Počkej minutu a zkus to znovu. Na starý odkaz v e-mailu už neklikej."
          : "Odeslání se nepovedlo. Zkus to prosím za chvíli znovu.",
    ]);
    button.disabled = false;
    button.textContent = "Odeslat potvrzení";
  } finally {
    clearTimeout(timer);
  }
});
