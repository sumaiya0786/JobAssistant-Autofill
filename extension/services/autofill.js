// Profile-based autofill. Never changes submit controls, existing values, or sensitive fields.
const Autofill = {
  isProtectedField(el) {
    if (!el || el.disabled || el.readOnly || el.getAttribute("aria-disabled") === "true" || el.getAttribute("aria-readonly") === "true" ||
        el.closest("#jobassist-root, [data-ja-ignore], [inert]")) return true;
    const type = String(el.type || "").toLowerCase();
    if (["button","submit","reset","file","password","hidden","checkbox","radio","search"].includes(type)) return true;
    if (el.tagName === "BUTTON" || el.closest("form")?.querySelector('input[type="password"]')) return true;
    return false;
  },
  hasValue(el) {
    if (el.tagName === "SELECT") {
      const option = el.options[el.selectedIndex];
      if (!option) return false;
      return !!el.value && !/^(select|choose|please select|please choose)(\b|…|\.)/i.test(option.textContent.trim());
    }
    return !!String(el.isContentEditable ? el.textContent : el.value || "").trim();
  },
  isSensitive(f, m) {
    const text = [f.label, f.name, f.id, f.ariaLabel, f.placeholder, f.autocomplete].join(" ").replace(/[_-]/g," ");
    return m?.sensitive || ["workAuthorization","willingToRelocate","dateOfBirth"].includes(m?.fieldKey) ||
      /\b(password|passcode|otp|verification code|social security|ssn|aadhaar|aadhar|passport|national id|pan number|tax id|bank account|card number|cvv|gender|religion|ethnicity|race|disability|salary|compensation|work authorization|visa|sponsorship|relocat\w*|birth date|date of birth)\b/i.test(text);
  },
  setValue(el, value) {
    if (this.isProtectedField(el) || this.hasValue(el) || value == null || !String(value).trim()) return false;
    if (el.tagName === "SELECT") return this.setSelect(el, value);
    let text = String(value);
    if (el.type === "number" && !/^-?\d+(?:\.\d+)?$/.test(text.trim())) return false;
    if (el.type === "date" && !/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
    if (el.maxLength >= 0 && text.length > el.maxLength) return false;
    try {
      if (el.isContentEditable) el.textContent = text;
      else {
        const proto = el.tagName === "TEXTAREA" ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
        if (setter) setter.call(el, text); else el.value = text;
        if (!el.value) return false;
      }
      el.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
      el.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
      return true;
    } catch { return false; }
  },
  setSelect(el, value) {
    const wanted = String(value).toLowerCase().trim();
    const options = Array.from(el.options || []).filter(o => !o.disabled && !o.parentElement?.disabled && o.value);
    const normalize = v => String(v).toLowerCase().trim();
    let option = options.find(o => normalize(o.value) === wanted) || options.find(o => normalize(o.textContent) === wanted);
    // Partial matches are only accepted when unambiguous.
    if (!option && wanted.length >= 3) {
      const partial = options.filter(o => normalize(o.textContent).includes(wanted));
      if (partial.length === 1) option = partial[0];
    }
    if (!option) return false;
    el.value = option.value;
    el.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    el.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
    return el.value === option.value;
  },
  highlight(el, ok) {
    if (!el) return;
    el.classList.remove("ja-filled", "ja-attention");
    el.classList.add(ok ? "ja-filled" : "ja-attention");
    setTimeout(() => el.classList.remove("ja-filled", "ja-attention"), 2500);
  },
  async run(fields, profile, { useBackendForAmbiguous = true } = {}) {
    const filled = [], needsAttention = [], unresolved = [];
    if (!Array.isArray(fields) || !profile) return { filled, needsAttention, total: 0 };
    const mapper = window.JA_FieldMapper;
    const mark = (f, m, reason) => {
      needsAttention.push({ descriptor: f, reason, mapping: m });
      if (reason !== "already-filled") this.highlight(f.el, false);
    };
    const fill = (f, m) => {
      if (this.isProtectedField(f.el)) return;
      if (this.hasValue(f.el)) return mark(f,m,"already-filled");
      if (this.isSensitive(f,m)) return mark(f,m,"sensitive");
      if (!m?.fieldKey || m.confidence < 0.5 || (m.ambiguous && m.confidence < 0.75)) return mark(f,m,"ambiguous");
      const value = mapper.resolveValue(profile,m.fieldKey);
      if (value == null || !String(value).trim()) return mark(f,m,"no-data");
      if (!this.setValue(f.el,value)) return mark(f,m,"could-not-set");
      filled.push({fieldKey:m.fieldKey,label:mapper.label(m.fieldKey),value:String(value)});
      this.highlight(f.el,true);
    };

    // The local pass runs immediately and never waits for the network.
    for (const f of fields) {
      if (!f?.el || this.isProtectedField(f.el)) continue;
      const mapping = mapper.map(f);
      if (this.hasValue(f.el)) { mark(f,mapping,"already-filled"); continue; }
      if (this.isSensitive(f,mapping)) { mark(f,mapping,"sensitive"); continue; }
      if (!mapping.fieldKey || mapping.confidence < 0.5 || (mapping.ambiguous && mapping.confidence < 0.75)) unresolved.push({f,m:mapping});
      else fill(f,mapping);
    }
    // Only safe, unresolved field labels go to the backend; never field values or surrounding page text.
    if (useBackendForAmbiguous && unresolved.length && window.JA_Api?.formMapping) {
      try {
        const batch = unresolved.slice(0, 60);
        const response = await window.JA_Api.formMapping(batch.map(({f}) => ({
          label:String(f.label || "").slice(0,150), placeholder:String(f.placeholder || "").slice(0,150),
          name:String(f.name || "").slice(0,100), id:String(f.id || "").slice(0,100),
          ariaLabel:String(f.ariaLabel || "").slice(0,150), autocomplete:String(f.autocomplete || ""), type:f.type
        })));
        batch.forEach((x,i) => {
          const candidate = response?.results?.[i];
          if (candidate?.fieldKey && candidate.confidence > x.m.confidence && !candidate.ambiguous) x.m=candidate;
        });
      } catch { /* Offline: local results remain available. */ }
    }
    for (const {f,m} of unresolved) fill(f,m);
    return {filled,needsAttention,total:fields.length};
  },
  fillOne(el, profile, fieldKey) {
    if (this.isProtectedField(el) || this.hasValue(el) || !profile || !fieldKey) return false;
    return this.setValue(el, window.JA_FieldMapper.resolveValue(profile,fieldKey));
  }
};
if (typeof window !== "undefined") window.JA_Autofill = Autofill;
