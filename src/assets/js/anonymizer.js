// Tapar datos personales antes de pegar un texto en otra IA.
// Dos capas, para no depender solo del modelo:
//   1. Reglas fijas (instantáneas y fiables): correos, teléfonos, DNI/NIE, pasaporte, Seguridad Social,
//      NIF de empresa, fecha de nacimiento, cuentas, tarjetas (y CVV/caducidad), IP, matrículas, bastidor,
//      coordenadas, códigos postales, referencia catastral y monederos de criptomonedas.
//      Opcionales: claves y tokens (API keys, .env, cookies, SSH…), usuarios @, enlaces, rutas y datos de equipos.
//   2. La IA para lo que las reglas no ven: nombres de personas, organizaciones y lugares
//      (y, si se pide, datos delicados como salud, religión o ideología).
//      El modelo solo devuelve una lista; el texto lo cambia este código, así nunca se inventa nada.
// Cada dato recibe una etiqueta estable ({{NOMBRE 1}}…) y se puede deshacer con restore().
const Anonymizer = (() => {
  // Textos visibles traducidos con t() (i18n.js). Fuera del navegador (pruebas con Node) se quedan en español.
  const tr = typeof t === "function" ? t : (s) => s;
  // Las etiquetas son una sola palabra en mayúsculas: así la vista y restore() las reconocen.
  // Traducidas, siguen siendo una sola palabra (en árabe, sin mayúsculas: la vista acepta \p{Lu} y \p{Lo}).
  const LABEL = {
    person: tr("NOMBRE"), org: tr("ORGANIZACIÓN"), place: tr("LUGAR"), email: tr("EMAIL"), phone: tr("TELÉFONO"), id: tr("DNI"), iban: tr("IBAN"),
    card: tr("TARJETA"), ip: tr("IP"), secret: tr("CLAVE"), url: tr("URL"), path: tr("RUTA"),
    nuss: tr("NUSS"), passport: tr("PASAPORTE"), cif: tr("CIF"), birth: tr("NACIMIENTO"), plate: tr("MATRÍCULA"), vin: tr("BASTIDOR"),
    account: tr("CUENTA"), crypto: tr("CRIPTO"), cadastre: tr("CATASTRO"), gps: tr("UBICACIÓN"), postal: tr("CP"), user: tr("USUARIO"),
    device: tr("EQUIPO"), special: tr("DELICADO"),
  };
  const TYPE_NAME = {
    person: tr("Nombre"), org: tr("Organización"), place: tr("Lugar"), email: tr("Correo"), phone: tr("Teléfono"), id: tr("DNI/NIE"), iban: tr("Cuenta bancaria"),
    card: tr("Tarjeta"), ip: tr("Dirección IP"), secret: tr("Clave o contraseña"), url: tr("Enlace"), path: tr("Ruta de archivo"),
    nuss: tr("Nº de la Seguridad Social"), passport: tr("Pasaporte"), cif: tr("NIF de empresa"), birth: tr("Fecha de nacimiento"),
    plate: tr("Matrícula"), vin: tr("Nº de bastidor"), account: tr("Cuenta bancaria"), crypto: tr("Monedero de criptomonedas"),
    cadastre: tr("Referencia catastral"), gps: tr("Ubicación"), postal: tr("Código postal"), user: tr("Usuario de redes"),
    device: tr("Equipo o red"), special: tr("Dato delicado"),
  };

  const digits = (s) => s.replace(/\D/g, "");

  // Comprobaciones para no tapar números que solo se parecen.
  const dniOk = (s) => {
    const m = s.toUpperCase().match(/^([XYZ]?)(\d{7,8})([A-Z])$/);
    if (!m) return false;
    const num = Number(({ X: "0", Y: "1", Z: "2" }[m[1]] ?? "") + m[2]);
    return "TRWAGMYFPDXBNJZSQVHLCKE"[num % 23] === m[3];
  };
  const luhnOk = (s) => {
    const d = digits(s);
    if (d.length < 13 || d.length > 19) return false;
    let sum = 0;
    for (let i = 0; i < d.length; i++) {
      let n = Number(d[d.length - 1 - i]);
      if (i % 2) n = n * 2 > 9 ? n * 2 - 9 : n * 2;
      sum += n;
    }
    return sum % 10 === 0;
  };
  const ibanOk = (s) => {
    const v = s.replace(/\s/g, "").toUpperCase();
    if (v.length < 15 || v.length > 34) return false;
    const re = (v.slice(4) + v.slice(0, 4)).replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
    let r = 0;
    for (const ch of re) r = (r * 10 + Number(ch)) % 97;
    return r === 1;
  };
  // Cuenta antigua española (CCC, 20 dígitos): dos dígitos de control.
  const cccOk = (s) => {
    const d = digits(s);
    if (d.length !== 20) return false;
    const w = [1, 2, 4, 8, 5, 10, 9, 7, 3, 6];
    const dc = (str) => {
      let sum = 0;
      for (let i = 0; i < 10; i++) sum += Number(str[i]) * w[i];
      const r = 11 - (sum % 11);
      return r === 11 ? 0 : r === 10 ? 1 : r;
    };
    return dc("00" + d.slice(0, 8)) === Number(d[8]) && dc(d.slice(10)) === Number(d[9]);
  };
  // Número de la Seguridad Social: provincia (2) + número (8) + control (2) = resto entre 97.
  const nussOk = (s) => {
    const d = digits(s);
    if (d.length !== 12) return false;
    const prov = Number(d.slice(0, 2));
    const num = Number(d.slice(2, 10));
    if (prov < 1 || (prov > 53 && prov !== 66)) return false;
    const n = num < 1e7 ? prov * 1e7 + num : Number(d.slice(0, 10));
    return n % 97 === Number(d.slice(10));
  };
  // NIF de empresa (antiguo CIF): letra + 7 dígitos + control (número o letra).
  const cifOk = (s) => {
    const m = s.replace(/[ -]/g, "").toUpperCase().match(/^([ABCDEFGHJNPQRSUVW])(\d{7})([0-9A-J])$/);
    if (!m) return false;
    let sum = 0;
    for (let i = 0; i < 7; i++) {
      let n = Number(m[2][i]);
      if (i % 2 === 0) n = Math.floor((n * 2) / 10) + ((n * 2) % 10);
      sum += n;
    }
    const c = (10 - (sum % 10)) % 10;
    return m[3] === String(c) || m[3] === "JABCDEFGHI"[c];
  };
  // IPv6: 8 grupos, o menos si lleva "::". Con algún número, para no confundir "ab::cd" del código.
  const ipv6Ok = (s) => {
    const parts = s.split("::");
    if (parts.length > 2) return false;
    const g = parts.flatMap((p) => (p ? p.split(":") : []));
    if (!g.every((x) => /^[0-9a-f]{1,4}$/i.test(x)) || !/\d/.test(s)) return false;
    return parts.length === 2 ? g.length >= 2 && g.length <= 7 : g.length === 8;
  };
  const mixed = (s, minDigits = 3, minLetters = 3) =>
    (s.match(/\d/g) ?? []).length >= minDigits && (s.match(/[A-Za-z]/g) ?? []).length >= minLetters;

  // Claves y secretos de código. Con grupo "v" solo se tapa el valor (password=…, api_key: "…").
  const SECRET_RULES = [
    { type: "secret", re: /-----BEGIN [A-Z ]*PRIVATE KEY(?: BLOCK)?-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY(?: BLOCK)?-----/g },
    { type: "secret", re: /\bhttps?:\/\/(?:hooks\.slack\.com\/(?:services|workflows|triggers)\/[\w/-]+|(?:discord|discordapp)\.com\/api\/webhooks\/\d+\/[\w-]+|[\w-]+\.webhook\.office\.com\/[^\s"'<>]+|api\.telegram\.org\/bot[^\s"'<>]+)/gi }, // webhooks
    { type: "secret", re: /\b(?:ssh-(?:rsa|ed25519|dss)|ecdsa-sha2-nistp\d{3})\s+AAAA[0-9A-Za-z+/]{20,}={0,3}(?:[ \t]+[^\s@]+@\S+)?/g }, // clave SSH pública
    { type: "secret", re: /^[ \t]*(?:Set-)?Cookie:[ \t]*(?<v>[^\r\n]+)/gimd },
    { type: "secret", re: /\$2[aby]?\$\d{2}\$[./A-Za-z0-9]{53}|\$argon2(?:id|i|d)\$[^\s"']+|\$[56]\$(?:rounds=\d+\$)?[./\w]{1,16}\$[./\w]{43,86}/g }, // contraseñas cifradas
    // Archivo .env: NOMBRE_CON_KEY/SECRET/TOKEN/PASS…=valor
    { type: "secret", re: /(?<![\w$-])(?:export[ \t]+)?(?=[A-Z0-9_]*(?:KEY|SECRET|TOKEN|PASS|PWD|CREDENTIAL|PRIVATE|DSN|DATABASE_URL|CONN))[A-Z][A-Z0-9_]*[ \t]*=[ \t]*["']?(?<v>[^\s"'#]{4,})/gmd },
    { type: "secret", re: /\b(?:AccountKey|SharedAccessKey|SharedAccessSignature)=(?<v>[^;\s"']+)/gid }, // cadenas de conexión de Azure
    { type: "secret", re: /[?&](?:sig|signature|token|access_token|api_key|apikey|key)=(?<v>[^&\s#"']{8,})/gid }, // token en un enlace
    { type: "secret", re: /\b(?:SG\.[\w-]{22}\.[\w-]{43}|key-[0-9a-zA-Z]{32}|SK[0-9a-fA-F]{32}|shp(?:at|ca|pa|ss)_[a-fA-F0-9]{32}|sq0(?:atp|csp)-[\w-]{22,43}|ya29\.[\w-]{20,}|GOCSPX-[\w-]{20,}|do[opr]_v1_[a-f0-9]{64}|xapp-[\w-]{20,}|ATATT[\w=-]{20,}|lin_api_[A-Za-z0-9]{40}|ntn_[A-Za-z0-9]{40,}|secret_[A-Za-z0-9]{43}|gsk_[A-Za-z0-9]{40,}|r8_[A-Za-z0-9]{30,}|pypi-[\w-]{50,}|dckr_pat_[\w-]{20,})\b/g },
    { type: "secret", re: /\b[MNO][\w-]{23,25}\.[\w-]{6}\.[\w-]{27,38}\b/g }, // bot de Discord
    { type: "secret", re: /\b\d{8,10}:AA[\w-]{33}\b/g }, // bot de Telegram
    { type: "secret", re: /\b[a-z][a-z0-9+.-]*:\/\/[^\s:/@]+:[^\s@/]+@[^\s/]+\S*/gi }, // URL con usuario:contraseña@
    { type: "secret", re: /\beyJ[\w-]{8,}\.eyJ[\w-]{8,}\.[\w-]{8,}\b/g }, // JWT
    { type: "secret", re: /\b(?:sk-ant-[\w-]{20,}|sk-(?:proj-)?[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{30,}|glpat-[\w-]{20,}|AKIA[0-9A-Z]{16}|AIza[\w-]{35}|xox[baprs]-[\w-]{10,}|(?:sk|pk|rk)_(?:live|test)_[A-Za-z0-9]{16,}|hf_[A-Za-z0-9]{30,}|npm_[A-Za-z0-9]{30,})\b/g },
    { type: "secret", re: /\b(?:[A-Za-z0-9]+[_-])*(?:password|passwd|pwd|pass|contraseña|clave|secret|secreto|token|api[_-]?key|apikey|access[_-]?key|private[_-]?key|client[_-]?secret|auth(?:orization)?|bearer)\b["']?\s*[:=]\s*["']?(?!(?:Bearer|Basic)\b)(?<v>[^\s"',;]{6,})/gid },
    { type: "secret", re: /\bBearer\s+(?<v>[\w.~+/-]{16,}=*)/gd },
  ];
  const URL_RULES = [{ type: "url", re: /\b(?:https?:\/\/|www\.)[^\s<>"'()]+[^\s<>"'().,;:!?]/gi }];
  const PATH_RULES = [
    { type: "path", re: /\b[A-Za-z]:\\(?:[^\\\s:*?"<>|]+\\)*[^\\\s:*?"<>|]*/g }, // C:\Users\ana\…
    { type: "path", re: /(?<![\w/.])(?:~|\.{1,2})?\/(?:[\w.@-]+\/)+[\w.@-]+/g }, // /home/ana/…, ~/proyecto/…, ./src/…
  ];

  // Datos de equipos y redes (opcional): MAC, identificadores UUID, servidores internos, cuentas de la nube.
  const DEVICE_RULES = [
    { type: "device", re: /\b[0-9A-Fa-f]{2}([:-])[0-9A-Fa-f]{2}(?:\1[0-9A-Fa-f]{2}){4}\b/g },
    { type: "device", re: /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi },
    { type: "device", re: /\b(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+(?:local|internal|corp|lan|intranet|localdomain|home\.arpa)\b/gi },
    { type: "device", re: /\b(?:aws[_ -]?account[_ -]?id|account[_ -]?id|cuenta de aws|id de cuenta)\b["']?\s*[:=]?\s*["']?(?<v>\d{12})\b/gid },
  ];
  const USER_RULES = [{ type: "user", re: /(?<![\p{L}\p{N}._%+@/-])@[A-Za-z0-9_][A-Za-z0-9_.]{0,28}[A-Za-z0-9_](?![\p{L}\p{N}_@/-])/gu }];

  const EMAIL = { type: "email", re: /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.[\p{L}]{2,}/gu };
  // Ubicación: coordenadas y enlaces a mapas (antes que los enlaces normales, que son opcionales).
  const GPS_RULES = [
    { type: "gps", re: /\b(?:https?:\/\/)?(?:www\.)?(?:google\.[a-z.]{2,6}\/maps|maps\.google\.[a-z.]{2,6}|maps\.app\.goo\.gl|goo\.gl\/maps|maps\.apple\.com|(?:www\.)?openstreetmap\.org)[^\s<>"'()]*[^\s<>"'().,;:!?]/gi },
    { type: "gps", re: /(?<![\d.])[-+]?(?:[1-8]?\d|90)\.\d{4,}\s*,\s*[-+]?(?:1[0-7]\d|[1-9]?\d|180)\.\d{4,}(?![\d.])/g },
    { type: "gps", re: /\b\d{1,3}°\s?\d{1,2}['′]\s?\d{1,2}(?:[.,]\d+)?(?:["″]|'')?\s?[NS],?\s*\d{1,3}°\s?\d{1,2}['′]\s?\d{1,2}(?:[.,]\d+)?(?:["″]|'')?\s?[EWO]\b/g },
    { type: "gps", re: /\b[23456789CFGHJMPQRVWX]{4,8}\+[23456789CFGHJMPQRVWX]{2,3}\b/g }, // plus code
  ];

  // Orden importante: lo más específico primero; lo que se solapa con algo ya encontrado se ignora.
  const RULES = [
    { type: "iban", re: /\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){2,7}(?: ?[A-Z0-9]{1,4})?\b/g, ok: ibanOk },
    { type: "account", re: /\b\d{4}[ -]?\d{4}[ -]?\d{2}[ -]?\d{10}\b/g, ok: cccOk },
    { type: "card", re: /\b(?:\d[ -]?){12,18}\d\b/g, ok: luhnOk },
    { type: "card", re: /\b(?:CVV2?|CVC2?|CSC|c[óo]digo de seguridad)\b\s*[:=]?\s*(?<v>\d{3,4})\b/gid },
    { type: "card", re: /\b(?:caducidad|caduca|vencimiento|vence|v[áa]lida hasta|expiry|expires|expiration|exp)\.?(?![a-záéíóúñ])\s*(?:el|en|:)?\s*(?<v>(?:0[1-9]|1[0-2])\s?\/\s?(?:\d{4}|\d{2}))\b/gid },
    { type: "nuss", re: /\b\d{2}[ /-]?\d{8}[ /-]?\d{2}\b/g, ok: nussOk },
    { type: "cif", re: /\b[ABCDEFGHJNPQRSUVW][ -]?\d{7}[ -]?[0-9A-J]\b/g, ok: cifOk },
    { type: "id", re: /\b[XYZxyz]?\d{7,8}[ -]?[A-Za-z]\b/g, ok: (s) => dniOk(s.replace(/[ -]/g, "")) },
    { type: "passport", re: /\b(?:pasaporte|passport)(?:\s+(?:n(?:º|o|úm(?:ero)?)\.?|number))?\s*[:#]?\s*(?<v>[A-Z0-9]{6,9})\b/gid, ok: (s) => /\d/.test(s) },
    { type: "birth", re: /\b(?:nacid[oa]|nac(?:i[óo]|í)|nacimiento|f\.\s?nac\.?|fecha\s+de\s+nac\.?|born|dob|date\s+of\s+birth)(?!\p{L})[^\n\d]{0,25}?(?<v>\d{1,2}[/.-]\d{1,2}[/.-](?:\d{4}|\d{2})|\d{1,2}\s+de\s+\p{L}+\s+(?:de|del)\s+\d{4})/giud },
    { type: "ip", re: /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g },
    { type: "ip", re: /(?<![\w:.])(?:[0-9A-Fa-f]{0,4}:){2,7}[0-9A-Fa-f]{0,4}(?![\w:])/g, ok: ipv6Ok },
    { type: "crypto", re: /\b0x[a-fA-F0-9]{40}\b/g },
    { type: "crypto", re: /\bbc1[ac-hj-np-z02-9]{25,59}\b/g },
    { type: "crypto", re: /\b[13][a-km-zA-HJ-NP-Z1-9]{25,34}\b/g, ok: (s) => /[a-z]/.test(s) && /[A-Z]/.test(s) && /\d.*\d/.test(s) },
    { type: "cadastre", re: /\b(?:\d{7}[A-Z]{2}\d{4}[A-Z]|\d{5}[A-Z]\d{8})\d{4}[A-Z]{2}\b/g },
    { type: "vin", re: /\b[A-HJ-NPR-Z0-9]{17}\b/g, ok: (s) => mixed(s) },
    { type: "plate", re: /\b\d{4}[ -]?[BCDFGHJKLMNPRSTVWXYZ]{3}\b/g },
    { type: "plate", re: /\b(?:A|AB|AL|AV|B|BA|BI|BU|C|CA|CC|CE|CO|CR|CS|CU|GC|GE|GI|GR|GU|H|HU|IB|J|L|LE|LO|LU|M|MA|ML|MU|NA|O|OR|OU|P|PM|PO|S|SA|SE|SG|SO|SS|T|TE|TF|TO|V|VA|VI|Z|ZA)-\d{4}-[A-Z]{1,2}\b/g },
    { type: "postal", re: /\b(?:C\.\s?P\.|CP|c[óo]digo postal|cod\. postal)\s*:?\s*(?<v>\d{5})\b/gid },
    { type: "postal", re: /\b(?<v>(?:0[1-9]|[1-4]\d|5[0-2])\d{3})(?=,?\s+\(?\p{Lu}\p{Ll}{2,})/gud }, // "47001 Valladolid"
    { type: "phone", re: /(?:\+|00)\d{1,3}[ .-]?\(?\d{1,4}\)?(?:[ .-]?\d{2,4}){2,4}\b|\b[6789]\d{2}(?:[ .-]?\d{2,3}){2,3}\b/g, ok: (s) => digits(s).length >= 9 && digits(s).length <= 15 },
  ];

  /**
   * Datos que encuentran las reglas fijas: [{ type, value }].
   * also: { secrets, urls, paths, users, devices } para tapar también claves, enlaces, rutas,
   * usuarios de redes (@…) o datos de equipos y redes.
   */
  function rules(text, also = {}) {
    const list = [
      ...(also.secrets ? SECRET_RULES : []), // antes que los correos: "usuario:clave@servidor" no es un correo
      EMAIL,
      ...GPS_RULES,
      ...(also.urls ? URL_RULES : []),
      ...(also.paths ? PATH_RULES : []),
      ...(also.devices ? DEVICE_RULES : []), // antes que IPv6: una MAC se parece
      ...RULES.slice(0, -1),
      ...(also.users ? USER_RULES : []),
      ...RULES.slice(-1),
    ];
    const taken = [];
    const found = [];
    for (const { type, re, ok } of list) {
      for (const m of text.matchAll(re)) {
        const v = m.groups?.v;
        const value = v ?? m[0];
        const start = v ? m.indices.groups.v[0] : m.index;
        const end = start + value.length;
        if (ok && !ok(value)) continue;
        if (taken.some(([a, b]) => start < b && end > a)) continue;
        taken.push([start, end]);
        found.push({ type, value: value.trim() });
      }
    }
    return found;
  }

  const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  /**
   * Sustituye los datos por etiquetas. El mismo dato siempre recibe la misma etiqueta.
   * entities: [{ type, value }]. skip: valores que la persona prefiere no tapar.
   * Devuelve { masked, items: [{ label, type, value, count }] }.
   */
  function mask(text, entities, skip = new Set()) {
    const byValue = new Map();
    const counters = {};
    for (const e of entities) {
      const value = e.value.trim();
      if (value.length < 2 || byValue.has(value) || !text.includes(value)) continue;
      counters[e.type] = (counters[e.type] ?? 0) + 1;
      byValue.set(value, { type: e.type, value, label: `{{${LABEL[e.type]} ${counters[e.type]}}}`, count: 0 });
    }
    const active = [...byValue.values()].filter((i) => !skip.has(i.value));
    if (!active.length) return { masked: text, items: [...byValue.values()] };
    // Los valores más largos primero ("Ana García" antes que "Ana"); sin cortar palabras por la mitad.
    const alternation = active.map((i) => i.value).sort((a, b) => b.length - a.length).map(escapeRe).join("|");
    const re = new RegExp(`(?<![\\p{L}\\p{N}])(?:${alternation})(?![\\p{L}\\p{N}])`, "gu");
    const masked = text.replace(re, (m) => {
      const item = byValue.get(m);
      item.count++;
      return item.label;
    });
    return { masked, items: [...byValue.values()] };
  }

  /** Vuelve a poner los datos reales en un texto que contiene las etiquetas. */
  function restore(text, items) {
    const sorted = [...items].sort((a, b) => b.label.length - a.label.length);
    let out = text;
    for (const i of sorted) out = out.split(i.label).join(i.value);
    // Por si la otra IA cambió las llaves ({NOMBRE 1}, [NOMBRE 1] o NOMBRE 1 suelto),
    // pero sin confundir "IP 1" con el principio de "IP 192…".
    for (const i of sorted) {
      const inner = escapeRe(i.label.replace(/^\{\{|\}\}$/g, ""));
      const bare = new RegExp(`[\\[{]{0,2}(?<![\\p{L}\\p{N}])${inner}(?![\\p{L}\\p{N}])[\\]}]{0,2}`, "gu");
      out = out.replace(bare, () => i.value);
    }
    return out;
  }

  /** Divide un texto largo en trozos de ~1500 caracteres sin cortar párrafos ni frases. */
  function chunks(text, size = 1500) {
    const parts = [];
    let rest = text;
    while (rest.length > size) {
      let cut = rest.lastIndexOf("\n", size);
      if (cut < size * 0.5) cut = rest.lastIndexOf(". ", size) + 1;
      if (cut < size * 0.5) cut = size;
      parts.push(rest.slice(0, cut));
      rest = rest.slice(cut);
    }
    if (rest.trim()) parts.push(rest);
    return parts;
  }

  // Lo que se pide a la IA: solo listas de textos copiados tal cual del original.
  // Con { special: true } pide también datos delicados (salud, religión, ideología…).
  const STR_LIST = { type: "array", items: { type: "string" }, maxItems: 30 };
  function schemaFor({ special = false } = {}) {
    const properties = { personas: STR_LIST, organizaciones: STR_LIST, lugares: STR_LIST, ...(special ? { delicados: STR_LIST } : {}) };
    return { type: "object", properties, required: Object.keys(properties), additionalProperties: false };
  }
  const SCHEMA = schemaFor();
  const PROMPT = (chunk, { special = false } = {}) =>
    `Extrae del texto SOLO estos datos, copiados exactamente como aparecen escritos:\n` +
    `- personas: nombres y apellidos de personas.\n- organizaciones: empresas, bancos, hospitales, colegios u otras entidades.\n` +
    `- lugares: direcciones, calles, barrios, ciudades o pueblos concretos.\n` +
    (special
      ? `- delicados: palabras o frases cortas sobre salud (enfermedades, medicamentos, tratamientos, discapacidad, embarazo, salud mental), ` +
        `religión, ideas políticas, afiliación sindical, orientación sexual, origen étnico o antecedentes penales.\n`
      : "") +
    `No inventes nada. Si no hay, devuelve listas vacías. Responde solo con JSON.\n\nTEXTO:\n${chunk}`;

  /**
   * Busca nombres, organizaciones y lugares (y, si se pide, datos delicados) con la IA, trozo a trozo.
   * askJSON(prompt, schema) → objeto con { personas, organizaciones, lugares, delicados? }.
   * onProgress(hechos, total). Solo se aceptan textos que aparecen de verdad en el original.
   */
  async function detectWithAI(text, askJSON, onProgress = () => {}, opts = {}) {
    const parts = chunks(text);
    const schema = schemaFor(opts);
    const found = [];
    for (let i = 0; i < parts.length; i++) {
      onProgress(i, parts.length);
      const r = await askJSON(PROMPT(parts[i], opts), schema);
      const add = (list, type) => {
        for (const v of Array.isArray(list) ? list : []) {
          const value = String(v).trim();
          if (value.length >= 2 && text.includes(value)) found.push({ type, value });
        }
      };
      add(r?.personas, "person");
      add(r?.organizaciones, "org");
      add(r?.lugares, "place");
      if (opts.special) add(r?.delicados, "special");
    }
    onProgress(parts.length, parts.length);
    return found;
  }

  return { rules, mask, restore, chunks, detectWithAI, schemaFor, SCHEMA, PROMPT, TYPE_NAME };
})();

if (typeof module !== "undefined") module.exports = Anonymizer; // para probarlo con Node
