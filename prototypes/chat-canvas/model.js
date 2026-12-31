// The model behind the chat. One answer runs in a session of its own, the agent caller over a replay of the person's script, so the kernel's
// policy judges each act as an agent's (D211): an edit is applied there, a large one or a screen removal becomes a proposal. The answer's part of
// that session's script (`# by agent`, its ids, its lines and proposals) is then replayed into the person's session, which keeps who applied what.
// The live model is reached through POST /api/model on `npm run serve` (scripts/model-route.mjs), which holds the key; with no route or no key the
// page says so and answers with a stand-in that knows a few requests.
import { TOOLS, render } from '../../compose/session.js';
import { early } from './turns.js';
import { agentSession, node, nameOf, descendants, parentOf, topmost, isInside, mint, KIND, SCREEN } from './doc.js';

/** The four tools, as the Messages API takes them. */
const tools = TOOLS.map((t) => ({ name: t.name, description: t.description, input_schema: t.inputSchema }));
const MAX_TURNS = 10;

export class NoRoute extends Error {}
/** The model gave no answer. Its message is the sentence the chat says. */
export class ModelError extends Error {}

const SYSTEM = `You edit one screen of a design document through the Compose command kernel of Affine UI, a kit of light-DOM web components.
Your tools: describe (the commands and the kit), read (lines that only read, such as "tree" or "show @${SCREEN}"), plan (what lines would do) and edit (lines applied as one transaction with one reason).
Rules:
- Make all of an answer's changes in ONE edit call, with why set to the person's request in a few words: one Undo then takes the whole answer back.
- Refer to elements by their @id. Give a new element an @id of plain words (add ui-field @promo-field in @form label="Promo code").
- The person points at elements; their ids come with the message. Change what they point at, or near it, unless they ask otherwise.
- If the kit refuses an edit, read its message and teach line, fix the lines and try once more.
- An edit that touches over 40 elements, or removes a screen, becomes a proposal the person accepts or rejects; say so if it happens.
- After the edit, answer in one or two plain sentences: what you changed and where. No markdown.`;

/** The person's words with what they attached, as the model reads them. */
function userText(s, text, ctx) {
  const lines = [text];
  if (ctx.sel.length) lines.push('', `Pointed at: ${ctx.sel.map((id) => `@${id} (${nameOf(s, id)}, ${node(s, id)?.tag})`).join(', ')}`);
  for (const x of ctx.extras) lines.push(x.kind === 'component' ? `Attached component: ${x.value}` : `Attached token constant: --${x.value}`);
  return lines.join('\n');
}

/** POST one request to the route. */
async function call(body, signal) {
  let res;
  try { res = await fetch('/api/model', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal }); }
  catch (e) {
    if (!signal?.aborted) await new Promise((done) => { setTimeout(done, 500); }); // a page being left drops its request first and says so after: let it go before this is called a failure
    if (signal?.aborted) throw e;
    throw new ModelError('The model could not be reached: check that npm run serve is still running and that you are online.'); // the route was there when the page opened
  }
  const json = await res.json().catch(() => ({ error: { message: `the route answered ${res.status} with no JSON` } }));
  if (res.status === 404 || res.status === 405) throw new NoRoute('this server has no model route: open the page from npm run serve');
  if (res.status === 503) throw new NoRoute(json.error?.message ?? 'the route has no key');
  if (!res.ok) throw new ModelError(`The model could not answer: ${json.error?.message ?? `it answered ${res.status}`}`);
  return json;
}

/**
 * One answer. Returns { say, tail, steps, source, cut, left }: `cut` says why it ended before its time, else ''; `left` whether it said or changed anything; `tail` is the agent session's new script, to replay into the person's session; `steps` what
 * the model did, for the chat (each tool call and its result, or the stand-in's lines).
 * @param {{ world: any, s: any, text: string, ctx: { sel: string[], extras: any[] }, model: string, thinking: string, history: any[], signal?: AbortSignal, live: boolean }} a
 */
export async function answer({ world, s, text, ctx, model, thinking, history, signal, live }) {
  const shadow = agentSession(world, s), start = shadow.script().length;
  const steps = [];
  const tail = () => shadow.script().slice(start);
  if (!live) return { ...standIn(shadow, s, text, ctx, steps), tail: tail(), steps, source: 'stand-in', cut: '', left: true };
  const messages = [...history, { role: 'user', content: userText(s, text, ctx) }];
  let say = '', cut = `The answer was stopped after ${MAX_TURNS} requests without finishing.`;
  for (let turn = 0; turn < MAX_TURNS; turn++) {
    const r = await call({ model, thinking, system: SYSTEM, messages, tools }, signal);
    messages.push({ role: 'assistant', content: r.content });
    say = r.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim() || say;
    if (r.stop_reason === 'refusal') throw new ModelError('The model declined this request. Say it another way.');
    const uses = r.content.filter((b) => b.type === 'tool_use');
    if (r.stop_reason !== 'tool_use' || !uses.length) { cut = early(r.stop_reason); break; }
    const results = [];
    for (const b of uses) {
      const out = shadow.dispatch(b.name, b.input ?? {});
      steps.push({ tool: b.name, input: b.input, ok: out.ok, kind: out.kind, text: render(out), error: out.error });
      results.push({ type: 'tool_result', tool_use_id: b.id, content: render(out), ...(out.ok ? {} : { is_error: true }) });
    }
    messages.push({ role: 'user', content: results });
  }
  const left = !cut || Boolean(say) || steps.some((x) => x.tool === 'edit' && x.ok);
  // an answer cut before it said or did anything is no exchange: its message goes back to the box
  if (left) history.push({ role: 'user', content: userText(s, text, ctx) }, { role: 'assistant', content: say || cut || '(no words)' });
  return { say: say || (cut ? '' : 'Done.'), tail: tail(), steps, source: model, cut, left };
}

/** The stand-in: reads the words and the context, answers in words and lines, and sends the lines through the same agent session. */
function standIn(shadow, s, text, ctx, steps) {
  const r = agent(s, text, ctx);
  if (r.lines) {
    const out = shadow.dispatch('edit', { lines: r.lines, why: r.why });
    steps.push({ tool: 'edit', input: { lines: r.lines, why: r.why }, ok: out.ok, kind: out.kind, text: render(out), error: out.error });
  }
  return { say: r.say };
}

function agent(s, text, ctx) {
  const t = text.toLowerCase();
  const sel = ctx.sel.filter((id) => node(s, id));
  const comp = ctx.extras.find((x) => x.kind === 'component');
  const token = ctx.extras.find((x) => x.kind === 'token');
  const seen = sel.length ? `You pointed at ${sel.length === 1 ? nameOf(s, sel[0]) : `${sel.length} elements (${sel.map((id) => nameOf(s, id)).join(', ')})`}` : 'Nothing was pointed at';
  const fields = [...sel, ...sel.flatMap((id) => descendants(s, id)), ...sel.map((id) => parentOf(s, id))].filter((id) => node(s, id)?.tag === 'ui-field');
  if (/promo|coupon|discount/.test(t)) {
    const like = fields[0] ?? 'email-field';
    const id = mint(s, 'promo-field');
    return {
      why: 'a promo code field above Pay',
      say: `${seen}. ${fields[0] ? `I matched ${nameOf(s, like)}` : 'So I matched the fields already in the form'} and added a Promo code field at the end of the form, just above Pay.`,
      lines: [`add ui-field @${id} in @form label="Promo code"`, `add ui-input @${id}-input in @${id} name=promo`],
    };
  }
  if (/quiet|less|tone down|secondary/.test(t)) {
    const btns = [...sel, ...sel.flatMap((id) => descendants(s, id))].filter((id) => node(s, id)?.tag === 'ui-button');
    if (!btns.length) return { say: `${seen}, and there is no button in it. Point at the button to make quieter.` };
    return { why: 'make it quieter', say: `${seen}. Made ${btns.map((id) => nameOf(s, id)).join(' and ')} quiet.`, lines: [`set ${btns.map((i) => `@${i}`).join(' + ')} variant=quiet`] };
  }
  if (/remove|delete/.test(t)) {
    if (/screen/.test(t)) return { why: 'remove the screen', say: 'I asked to remove the Checkout screen. That is a proposal: nothing changes until you accept it.', lines: [`screen remove @${SCREEN}`] };
    const top = topmost(s, sel);
    if (!top.length) return { say: 'Nothing was pointed at, so I removed nothing. Point at what to remove.' };
    return { why: 'remove what was pointed at', say: `${seen}. Removed it; undo brings it back.`, lines: [`remove ${top.map((i) => `@${i}`).join(' + ')}`] };
  }
  if (/round|corner/.test(t)) {
    const name = token?.value === 'radius-surface-factor' || !token ? 'radius-surface-factor' : token.value;
    return { why: 'rounder corners', say: `${token ? `You attached ${token.name}, so I changed that constant` : 'No token was attached, so I guessed the one that rounds a surface'}: every card's corner follows it, not only this one.`, lines: [`token set ${name} 1`] };
  }
  if (/tight|dense|compact|space|room/.test(t)) {
    const v = /tight|dense|compact|less/.test(t) ? '0.25' : '1';
    return { why: 'the space between groups', say: `${token ? `You attached ${token.name}` : 'No token was attached, so I picked the space between groups'}; it changes every screen's groups.`, lines: [`token set levels-group-gap-factor ${v}`] };
  }
  if (/switch|gift|note|add/.test(t)) {
    const tag = comp?.value ?? (/note/.test(t) ? 'ui-text' : 'ui-switch');
    const id = mint(s, tag === 'ui-switch' ? 'gift-wrap' : 'note');
    const words = tag === 'ui-switch' ? 'Gift wrap this order' : 'Free returns within 30 days';
    const anchor = topmost(s, sel).find((i) => i !== 'order' && i !== 'form' && isInside(s, i, 'form')) ?? null;
    const where = anchor ? `after @${anchor}` : 'in @form';
    return { why: `add a ${KIND[tag]}`, say: `${seen}. ${comp ? `You attached ${comp.name}, so I used it` : `No component was attached, so I chose a ${KIND[tag]}`} and put it ${anchor ? `after ${nameOf(s, anchor)}` : 'at the end of the form'}.`, lines: [`add ${tag} @${id} "${words}" ${where}${tag === 'ui-text' ? ' variant=caption' : ''}`] };
  }
  return { say: 'The stand-in knows a few requests: a promo code field, make something quieter, add a switch or a note, rounder corners, tighter space, remove. The live model takes any (npm run serve, with AFFINE_ANTHROPIC_API_KEY set).' };
}
