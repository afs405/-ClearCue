// In-browser counterpart to engine.py. No uploads, model calls or persistent state.
(function () {
  'use strict';
  const date = new RegExp("\\b(?:(?<![£$€])(?:0?[1-9]|[12]\\d|3[01])(?:st|nd|rd|th)?\\s+(?:of\\s+)?(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\\.?(?:,?\\s+(?:19|20)\\d\\d)?|(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\\.?\\s+(?:(?:19|20)\\d\\d|(?:0?[1-9]|[12]\\d|3[01])(?:st|nd|rd|th)?(?:,?\\s+(?:19|20)\\d\\d)?)|(?:19|20)\\d\\d[-/]\\d{1,2}[-/]\\d{1,2}|\\d{1,2}[./-]\\d{1,2}[./-]\\d{2,4}|(?:within\\s+)?(?:\\d+|one|two|three|four|five|six|seven|eight|nine|ten|fourteen|fifteen|twenty|thirty|sixty|ninety)(?:\\s*\\(\\d+\\))?[- ](?:(?:working|business|calendar)[- ])?(?:hours?|days?|weeks?|months?|years?)|(?:next |this )?(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)|today|tomorrow|(?:[01]?\\d|2[0-3]):[0-5]\\d(?:\\s?[ap]m)?|(?:1[0-2]|0?[1-9])\\s?[ap]m)\\b", 'i');
  const money = new RegExp("(?:(?:[£$€]|\\b(?:GBP|USD|EUR))\\s*\\d+(?:,\\d{3})*(?:\\.\\d+)?|\\b\\d+(?:,\\d{3})*(?:\\.\\d+)?\\s*(?:(?:GBP|USD|EUR)|pounds?|pence|euros?|dollars?))\\b", 'i');
  const action = new RegExp("\\b(?:please|you (?:must|need to|should|shall|are required to|are requested to)|we (?:ask|need) you to|(?:payment|balance|rent|amount) (?:is )?(?:now )?due|must be (?:paid|sent|received|returned|submitted)|(?:respond|reply|pay|apply|submit|return|send|contact|confirm|provide|register|book|complete|renew|attend|upload|sign|call) (?:by|within|before|the|your|our|us|this|online|to|a|at)|do not (?:send|share|pay|ignore))\\b|^(?:remit payment|pay|respond|reply|apply|sign|return|send|contact|confirm|provide|visit|register|call|submit|book|bring|upload|check|complete|renew|attend|log in|sign in)\\b", 'i');
  const caution = new RegExp("\\b(?:unless|fail(?:s|ed|ure)? to|overdue|miss(?:ed)? (?:a|the|your)|if (?:you|we) (?:do not|don['’]t|fail)|penalt(?:y|ies)|late (?:payment|fees?|charges?)|additional (?:costs?|fees?|charges?)|fine[sd]?|interest (?:will|may|accrues)|suspend\\w*|suspension|evict\\w*|terminat\\w*|cancel\\w*|risk|warning|breach|indemn\\w*|liabilit\\w*|arbitration|irrevocable|legal (?:action|proceedings)|not (?:eligible|entitled)|non[- ]refundable|auto(?:matic(?:ally)?)? renew\\w*|disconnected|withdrawn|stopped|rejected|fraud|scam|do not share)\\b", 'i');
  const boilerplate = new RegExp("^(?:dear\\b|hello\\b|hi\\b|kind regards|yours (?:sincerely|faithfully)|best wishes|page \\d+|(?:our |your )?ref(?:erence)?\\s*[:#]|https?://|www\\.)", 'i');
  const terms = {
    "arrears": "Money you owe because a payment is late.",
    "outstanding balance": "The amount still unpaid.",
    "remittance": "A payment or money sent.",
    "instalment": "One of several smaller payments.",
    "direct debit": "Permission for an organisation to collect payments from your bank account.",
    "working days": "Usually Monday to Friday, excluding public holidays. Check the document’s definition.",
    "calendar days": "All days, including weekends and public holidays.",
    "proof of address": "A document showing where you live.",
    "eligibility": "Whether you meet the rules to qualify.",
    "evidence": "Information or documents that help prove something.",
    "appeal": "A request to review a decision.",
    "entitlement": "Something you have a right to receive.",
    "exemption": "A rule or payment that does not apply to you.",
    "renewal": "Continuing an agreement for another period.",
    "notice period": "The time between giving notice and the change taking effect.",
    "termination": "Ending an agreement.",
    "breach": "Breaking a rule or agreement.",
    "indemnify": "Cover someone else’s losses or costs in the stated circumstances.",
    "liability": "Legal or financial responsibility.",
    "arbitration": "An independent person decides a dispute outside court.",
    "intellectual property": "Rights over creations such as written work, software or designs.",
    "confidential": "Private information with limits on who can see it.",
    "prior to": "Before.",
    "upon receipt": "When you receive it.",
    "no later than": "On or before the stated deadline.",
    "statutory": "Set by law.",
    "pursuant to": "Under a rule or agreement.",
    "mandatory": "Required.",
    "VAT": "Value Added Tax, a tax on many goods and services."
  };
  const replacements = {
    "remit payment of": "pay",
    "you are required to": "you must",
    "you are requested to": "please",
    "we would like to inform you that": "",
    "we are writing to inform you that": "",
    "please be advised that": "",
    "prior to": "before",
    "in order to": "to",
    "no later than": "by",
    "in the event that": "if",
    "at this point in time": "now",
    "outstanding balance": "unpaid balance",
    "remit payment": "pay",
    "additional charges": "extra costs",
    "commence": "start",
    "utilise": "use",
    "assistance": "help"
  };
  const stop = new Set('a about an are as at be by can could did do document does for from have how i in is it letter me must my need of on or please should tell that the this to was what when where which who why will would you your'.split(' '));
  const phrases = new RegExp('\\b(?:' + Object.keys(replacements).join('|') + ')\\b', 'gi');
  const capitalise = s => s.charAt(0).toUpperCase() + s.slice(1);
  const hasTerm = (text, term) => new RegExp('\\b' + term + '\\b', 'i').test(text);
  function plain(line) {
    const changed = line.replace(phrases, m => replacements[m.toLowerCase()]).trim();
    return capitalise(changed || line);
  }

  function sentences(text) {
    const lines = text.replace(/\r\n?/g, '\n')
      .replace(/(?<![.!?\n])\n(?=[ \t]*[a-z])/g, ' ')
      .replace(/\b(by|before|within|on|of|after|until|from|pay)\n(?=\d|[£$€])/gi, '$1 ')
      .split(/\n+|[•●▪\uf0b7]|(?<=[!?])\s+|(?<=\.)\s+(?=[A-Z0-9£$€])/)
      .map(s => s.replace(/\s+/g, ' ').replace(/^[- ]+/, '').trim());
    return [...new Set(lines.filter(Boolean))];
  }

  function matches(text, pattern) {
    const found = text.match(new RegExp(pattern.source, 'gi')) || [];
    return [...new Set(found)].slice(0, 24);
  }

  function analyze(text) {
    const lines = sentences(text);
    const body = lines.filter(s => !boilerplate.test(s) && s.split(' ').length >= 4);
    const ranked = (body.length ? body : lines).map((s, i) => ({
      s, i,
      score: 3 * action.test(s) + 4 * date.test(s) + 2 * money.test(s) + caution.test(s)
        + 3 * /\b(shall own|will pay|you agree to)\b/i.test(s)
        - 4 * /please read|deemed given/i.test(s) + (i === 0)
    }));
    const summary = ranked.sort((a,b) => b.score - a.score).slice(0,3)
      .sort((a,b) => a.i - b.i).map(row => plain(row.s)).join(' ');
    const joined = lines.join(' ');
    return {
      summary,
      actions: lines.filter(s => action.test(s)).slice(0,8).map(plain),
      dates: matches(joined, date),
      money: matches(joined, money),
      cautions: lines.filter(s => caution.test(s)).slice(0,8).map(plain),
      glossary: Object.keys(terms).filter(term => hasTerm(joined,term)).slice(0,12)
        .map(term => ({term, meaning: terms[term]}))
    };
  }

  function answer(text, question) {
    const q = question.toLowerCase();
    if (/\b(mean|means|meaning|define|explain)\b/.test(q)) {
      const term = Object.keys(terms).find(t => hasTerm(q,t) && hasTerm(text,t));
      if (term) return capitalise(term) + ' — ' + terms[term];
    }
    const words = new Set((q.match(/\w+/g) || []).filter(w => !stop.has(w)));
    const patterns = [];
    if (/\b(when|dates?|deadline|time|how long|due)\b/.test(q)) patterns.push(date);
    if (/\b(how much|cost|amount|price|money|owe|pay|fees?|charge)\b/.test(q)) patterns.push(money);
    if (/\b(risks?|happens|miss|late|cautions?|warnings?|penalty|penalties|consequences)\b/.test(q)) patterns.push(caution);
    if (/\b(should i|must i|need to|what (?:do i|to) do|actions?|steps?|next)\b/.test(q)) patterns.push(action);
    const ranked = sentences(text).map(s => {
      const tokens = new Set(s.toLowerCase().match(/\w+/g) || []);
      const hits = [...words].filter(w => tokens.has(w) || (w.length > 3 && tokens.has(w+'s')));
      const bonus = patterns.includes(date) && date.test(s) && action.test(s) && !hits.length;
      return {s, score: hits.length*3 + 2*patterns.filter(r => r.test(s)).length + bonus};
    }).sort((a,b) => b.score - a.score);
    if (!ranked[0]?.score) return 'I couldn’t find a matching passage. Try a word from the document.';
    return 'Relevant text from the document\n\n' + ranked.slice(0,2)
      .filter(r => r.score * 3 >= ranked[0].score * 2).map(r => '“'+r.s+'”').join('\n\n');
  }

  const api = Object.freeze({analyze, answer});
  if (typeof window !== 'undefined') window.ClearCueOffline = api;
  else if (typeof module !== 'undefined') module.exports = api;
})();
