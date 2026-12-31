// JobAssist Form Detector
// Detects normal HTML inputs + Google Forms/custom contenteditable fields.

const FormDetector = {

  // Normal fields + Google Forms/custom widgets
  FILLABLE: [
    'input',
    'textarea',
    'select',
    '[role="textbox"]',
    '[contenteditable="true"]'
  ].join(','),

  isVisible(el) {
    const style = window.getComputedStyle(el);

    if (
      style.display === "none" ||
      style.visibility === "hidden" ||
      style.opacity === "0"
    ) {
      return false;
    }

    const rect = el.getBoundingClientRect();

    return rect.width > 0 && rect.height > 0;
  },

  isFillableType(el) {

    // Google Forms / custom textbox
    if (
      el.getAttribute("role") === "textbox" ||
      el.getAttribute("contenteditable") === "true"
    ) {
      return true;
    }

    if (
      el.tagName === "TEXTAREA" ||
      el.tagName === "SELECT"
    ) {
      return true;
    }

    const type = (el.type || "text").toLowerCase();

    return [
      "text",
      "email",
      "tel",
      "url",
      "number",
      "date",
      ""
    ].includes(type);
  },

  labelFor(el) {

    // ------------------------------------------
    // 1. Normal HTML <label for="">
    // ------------------------------------------

    const explicit = Array.from(el.labels || []).map(label => label.textContent.trim()).filter(Boolean).join(" ");
    if (explicit) return explicit.slice(0,150);
    if (el.id) {

      try {

        const label = document.querySelector(
          `label[for="${CSS.escape(el.id)}"]`
        );

        if (label && label.textContent.trim()) {
          return label.textContent.trim();
        }

      } catch (e) {}
    }


    // ------------------------------------------
    // 2. Wrapped label
    // ------------------------------------------

    const wrapper = el.closest("label");

    if (wrapper) {

      const clone = wrapper.cloneNode(true);

      clone
        .querySelectorAll(
          'input, textarea, select, [role="textbox"], [contenteditable="true"]'
        )
        .forEach(n => n.remove());

      const text = clone.textContent.trim();

      if (text) {
        return text;
      }
    }


    // ------------------------------------------
    // 3. aria-label
    // ------------------------------------------

    const ariaLabel = el.getAttribute("aria-label");

    if (ariaLabel && ariaLabel.trim()) {
      return ariaLabel.trim();
    }


    // ------------------------------------------
    // 4. aria-labelledby
    // ------------------------------------------

    const labelledBy = el.getAttribute("aria-labelledby");

    if (labelledBy) {

      const ids = labelledBy.split(/\s+/);

      const text = ids
        .map(id => document.getElementById(id)?.textContent || "")
        .join(" ")
        .trim();

      if (text) {
        return text;
      }
    }


    // ------------------------------------------
    // 5. Google Forms specific detection
    // ------------------------------------------

    const googleLabel =
      el.closest('[role="listitem"]')
        ?.querySelector(
          '[role="heading"], .M7eMe, .HoXoMd, .z12JJ'
        );

    if (googleLabel && googleLabel.textContent.trim()) {
      return googleLabel.textContent.trim();
    }


    // ------------------------------------------
    // 6. Search nearby text
    // ------------------------------------------

    let parent = el.parentElement;

    for (let i = 0; i < 5 && parent; i++) {

      const text = (parent.innerText || "")
        .replace(/\s+/g, " ")
        .trim();

      if (
        text &&
        text.length < 200 &&
        text !== el.textContent.trim()
      ) {
        return text;
      }

      parent = parent.parentElement;
    }

    return "";
  },


  nearbyText(el) {

    // Previous siblings
    let node = el.previousElementSibling;

    for (let i = 0; node && i < 5; i++) {

      const text = (node.innerText || node.textContent || "")
        .replace(/\s+/g, " ")
        .trim();

      if (text && text.length < 150) {
        return text;
      }

      node = node.previousElementSibling;
    }


    // Limit context extraction to small containers (never clone huge page sections).
    let parent = el.parentElement;
    for (let i = 0; parent && i < 2; i++, parent=parent.parentElement) {
      if (parent.childElementCount > 12) break;
      const text = Array.from(parent.childNodes).filter(n => n.nodeType === 3 || (n.nodeType === 1 && n.matches("label,legend,p,span")))
        .map(n => n.textContent || "").join(" ").replace(/\s+/g," ").trim();
      if (text && text.length < 150) return text;
    }
    return "";
  },


  descriptor(el) {
    const label = this.labelFor(el);
    return {

      el,

      label,

      placeholder:
        el.getAttribute("placeholder") || "",

      name:
        el.getAttribute("name") || "",

      id:
        el.id || "",

      ariaLabel:
        el.getAttribute("aria-label") || "",

      ariaLabelledBy:
        el.getAttribute("aria-labelledby") || "",

      autocomplete:
        el.getAttribute("autocomplete") || "",

      role:
        el.getAttribute("role") || "",

      contenteditable:
        el.getAttribute("contenteditable") || "",

      type:
        (el.type || el.tagName || "").toLowerCase(),

      nearbyText:
        label ? "" : this.nearbyText(el),

      tag:
        el.tagName.toLowerCase()
    };
  },


  detectFields() {

    const nodes = Array.from(document.querySelectorAll(this.FILLABLE))
      .filter(el => !el.closest("#jobassist-root, [data-ja-ignore], [inert]"))
      .filter(el => !el.closest("form")?.querySelector('input[type="password"]'))
      .filter(el => ["INPUT","TEXTAREA","SELECT"].includes(el.tagName) || (el.isContentEditable && !el.parentElement?.isContentEditable));

    return nodes

      .filter(el => this.isFillableType(el))

      .filter(el => this.isVisible(el))

      .filter(el => !el.disabled)

      .filter(el => !el.readOnly)

      .filter(el => {

        const type =
          (el.type || "").toLowerCase();

        return ![
          "hidden",
          "password",
          "file",
          "submit",
          "button",
          "reset",
          "checkbox",
          "radio"
        ].includes(type);
      })

      .map(el => this.descriptor(el));
  },


  hasForm() {
    return this.detectFields().length >= 1;
  }
};


if (typeof window !== "undefined") {
  window.JA_FormDetector = FormDetector;
}