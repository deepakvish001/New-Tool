/** Searchable copy pickers: Unicode symbols and kaomoji. */
import { tools } from '../../lib/factories';
import { h, stack, panel, row, input, button, tabs, setChildren, copyText, toast, persisted, copyButton, debounce } from '../../lib/ui';
import type { ToolMount } from '../types';

interface Item { s: string; name: string; group: string }

const SYMBOLS: Record<string, string> = {
  Popular: '✓ check mark|✔ heavy check mark|✗ cross mark ballot x|✘ heavy cross ballot x|★ black star filled|☆ white star outline|♥ heart filled|♡ heart outline|→ right arrow|← left arrow|• bullet dot|· middle dot|© copyright|® registered|™ trademark|° degree|₹ indian rupee|€ euro|£ pound|¥ yen yuan|± plus minus|× multiplication times|÷ division|≈ almost equal|≠ not equal|≤ less than or equal|≥ greater than or equal|∞ infinity|… ellipsis dots|— em dash|– en dash|½ one half',
  Arrows: '← left arrow|→ right arrow|↑ up arrow|↓ down arrow|↔ left right arrow|↕ up down arrow|↖ north west arrow|↗ north east arrow|↘ south east arrow|↙ south west arrow|⇐ double left arrow|⇒ double right arrow implies|⇑ double up arrow|⇓ double down arrow|⇔ double left right iff|↩ return left hook|↪ right hook|↵ enter return key|↺ anticlockwise undo|↻ clockwise redo refresh|⟵ long left arrow|⟶ long right arrow|⟹ long double right arrow|➔ heavy right arrow|➜ round right arrow|➤ arrowhead right|➥ curved arrow|⤴ arrow curving up|⤵ arrow curving down|⇄ right over left swap|⇅ up down arrows sort|⇧ shift key|⇪ caps lock|⇥ tab key|⌃ control key|» right angle quotes|« left angle quotes|‹ single left angle|› single right angle|▶ play triangle right|◀ triangle left|▲ triangle up|▼ triangle down',
  Maths: '+ plus|− minus sign|× times multiply|÷ divide|= equals|≠ not equal|≈ approximately equal|≡ identical congruent|≅ congruent|≤ less or equal|≥ greater or equal|≪ much less|≫ much greater|± plus minus|∓ minus plus|√ square root|∛ cube root|∜ fourth root|∞ infinity|∑ sum sigma|∏ product|∫ integral|∬ double integral|∮ contour integral|∂ partial derivative|∇ nabla gradient del|∆ increment delta|∈ element of|∉ not element of|∋ contains|⊂ subset|⊃ superset|⊆ subset or equal|⊇ superset or equal|∪ union|∩ intersection|∅ empty set|∀ for all|∃ there exists|∄ does not exist|∴ therefore|∵ because|∝ proportional|∠ angle|⊥ perpendicular|∥ parallel|¬ not|∧ and|∨ or|⊕ xor circled plus|⊗ circled times tensor|ℕ natural numbers|ℤ integers|ℚ rational numbers|ℝ real numbers|ℂ complex numbers|ℓ script l|‰ per mille|° degree|′ prime minutes feet|″ double prime seconds inches',
  Fractions: '½ one half|⅓ one third|⅔ two thirds|¼ one quarter|¾ three quarters|⅕ one fifth|⅖ two fifths|⅗ three fifths|⅘ four fifths|⅙ one sixth|⅚ five sixths|⅐ one seventh|⅛ one eighth|⅜ three eighths|⅝ five eighths|⅞ seven eighths|⅑ one ninth|⅒ one tenth|⁄ fraction slash|⁰ superscript zero|¹ superscript one|² superscript two squared|³ superscript three cubed|⁴ superscript four|⁵ superscript five|⁶ superscript six|⁷ superscript seven|⁸ superscript eight|⁹ superscript nine|ⁿ superscript n|₀ subscript zero|₁ subscript one|₂ subscript two|₃ subscript three|₄ subscript four|₅ subscript five|₆ subscript six|₇ subscript seven|₈ subscript eight|₉ subscript nine',
  Currency: '₹ indian rupee|$ dollar|€ euro|£ pound sterling|¥ yen yuan|¢ cent|₩ korean won|₽ russian ruble|₺ turkish lira|₿ bitcoin|₫ vietnamese dong|₱ philippine peso|฿ thai baht|₪ israeli shekel|₦ nigerian naira|₴ ukrainian hryvnia|₸ kazakh tenge|₡ costa rican colon|₲ guarani|₵ ghana cedi|₭ lao kip|₮ mongolian tugrik|₾ georgian lari|৳ bangladeshi taka|₨ rupee sign|ƒ florin guilder|¤ generic currency',
  Punctuation: '… ellipsis|— em dash|– en dash|‐ hyphen|“ left double quote|” right double quote|‘ left single quote|’ right single quote apostrophe|„ low double quote|‚ low single quote|« left guillemet|» right guillemet|¡ inverted exclamation|¿ inverted question|‽ interrobang|§ section|¶ paragraph pilcrow|† dagger|‡ double dagger|• bullet|‣ triangle bullet|⁃ hyphen bullet|◦ white bullet|※ reference mark|№ numero number|ª feminine ordinal|º masculine ordinal|¦ broken bar|‖ double vertical line|⁂ asterism|⁎ low asterisk|। danda hindi full stop|॥ double danda|ॐ om|﹏ wavy low line|‿ undertie|「 corner bracket left|」 corner bracket right|【 lenticular bracket left|】 lenticular bracket right|《 double angle bracket left|》 double angle bracket right',
  Greek: 'α alpha|β beta|γ gamma|δ delta|ε epsilon|ζ zeta|η eta|θ theta|ι iota|κ kappa|λ lambda|μ mu micro|ν nu|ξ xi|π pi|ρ rho|σ sigma|ς final sigma|τ tau|υ upsilon|φ phi|χ chi|ψ psi|ω omega|Γ capital gamma|Δ capital delta|Θ capital theta|Λ capital lambda|Ξ capital xi|Π capital pi|Σ capital sigma|Φ capital phi|Ψ capital psi|Ω capital omega ohm',
  'Stars & hearts': '★ black star|☆ white star|✦ black four pointed star|✧ white four pointed star|✩ stress outlined star|✪ circled white star|✫ open centre star|✬ black centre star|✭ outlined black star|✮ heavy outlined star|✯ pinwheel star|✰ shadowed star|⭑ small black star|⭒ small white star|✶ six pointed star|✷ eight pointed star|✸ heavy eight star|✹ twelve pointed star|✺ sixteen pointed asterisk|❂ circled open centre star|⋆ star operator small|✡ star of david|❄ snowflake|❅ tight snowflake|❆ heavy snowflake|♥ black heart|♡ white heart|❤ heavy black heart|❥ rotated heart bullet|❣ heart exclamation|❦ floral heart|❧ rotated floral heart|ღ georgian heart|✿ black florette flower|❀ white florette flower|❁ outlined flower|✾ six petalled florette|❃ teardrop asterisk flower|✽ heavy teardrop asterisk',
  'Checks & marks': '✓ check mark|✔ heavy check mark|✗ ballot x|✘ heavy ballot x|☐ empty box checkbox|☑ checked box|☒ crossed box|✕ multiplication x close|✖ heavy multiplication x|❌ red cross|✅ green check button|⚠ warning|⛔ no entry|☠ skull danger|☢ radioactive|☣ biohazard|⚡ lightning voltage|ℹ information|♻ recycling|⚙ gear settings|✂ scissors|✏ pencil|✒ pen nib|✉ envelope mail|☎ telephone|⌛ hourglass|⌚ watch|⏰ alarm clock|☁ cloud|☀ sun|☂ umbrella|☃ snowman|☕ hot drink coffee|⚑ black flag|⚐ white flag|⚓ anchor|⚔ crossed swords|⚖ scales justice|☮ peace|☯ yin yang|☸ wheel of dharma|☪ star and crescent|✝ latin cross|☥ ankh|☺ smiling face|☹ frowning face',
  Shapes: '■ black square|□ white square|▪ small black square|▫ small white square|● black circle|○ white circle|◉ fisheye|◎ bullseye|◌ dotted circle|◐ circle left half black|◑ circle right half black|◒ circle lower half|◓ circle upper half|◆ black diamond|◇ white diamond|◈ diamond in diamond|❖ four diamonds|▲ black up triangle|△ white up triangle|▼ black down triangle|▽ white down triangle|▶ black right triangle|▷ white right triangle|◀ black left triangle|◁ white left triangle|◢ lower right triangle|◣ lower left triangle|◤ upper left triangle|◥ upper right triangle|⬟ pentagon|⬢ hexagon|⬣ horizontal hexagon|⬤ large circle|◯ large white circle|▬ black rectangle|▭ white rectangle|▮ vertical rectangle|▰ parallelogram|█ full block|▓ dark shade|▒ medium shade|░ light shade|▀ upper half block|▄ lower half block|▌ left half block|▐ right half block',
  'Box drawing': '─ light horizontal|│ light vertical|┌ light top left corner|┐ light top right corner|└ light bottom left corner|┘ light bottom right corner|├ light left tee|┤ light right tee|┬ light top tee|┴ light bottom tee|┼ light cross|━ heavy horizontal|┃ heavy vertical|═ double horizontal|║ double vertical|╔ double top left|╗ double top right|╚ double bottom left|╝ double bottom right|╠ double left tee|╣ double right tee|╦ double top tee|╩ double bottom tee|╬ double cross|╭ rounded top left|╮ rounded top right|╰ rounded bottom left|╯ rounded bottom right|╱ diagonal|╲ diagonal|╳ diagonal cross',
  'Keyboard & tech': '⌘ command key mac|⌥ option key mac|⌃ control key|⇧ shift key|⎋ escape key|⏎ return key|⌫ backspace delete|⌦ forward delete|⇥ tab|␣ open box space|⏏ eject|⏻ power|⏼ power on off|⏩ fast forward|⏪ rewind|⏯ play pause|⏸ pause|⏹ stop|⏺ record|⏭ next track|⏮ previous track|⌨ keyboard|⌂ house home|⌕ search recorder|☰ hamburger menu trigram|⋮ vertical ellipsis kebab menu|⋯ horizontal ellipsis|⠿ drag handle|⁝ tricolon|�  replacement character',
  Music: '♩ quarter note|♪ eighth note|♫ beamed eighth notes|♬ beamed sixteenth notes|♭ flat|♮ natural|♯ sharp|𝄞 treble clef|𝄢 bass clef|𝄡 alto clef|𝄐 fermata|𝄆 repeat start|𝄇 repeat end|𝄪 double sharp|𝄫 double flat',
  'Games & zodiac': '♔ white king chess|♕ white queen chess|♖ white rook chess|♗ white bishop chess|♘ white knight chess|♙ white pawn chess|♚ black king chess|♛ black queen chess|♜ black rook chess|♝ black bishop chess|♞ black knight chess|♟ black pawn chess|♠ spade card|♣ club card|♥ heart card|♦ diamond card|♤ white spade|♧ white club|♢ white diamond|⚀ die one dice|⚁ die two dice|⚂ die three dice|⚃ die four dice|⚄ die five dice|⚅ die six dice|♈ aries zodiac|♉ taurus zodiac|♊ gemini zodiac|♋ cancer zodiac|♌ leo zodiac|♍ virgo zodiac|♎ libra zodiac|♏ scorpio zodiac|♐ sagittarius zodiac|♑ capricorn zodiac|♒ aquarius zodiac|♓ pisces zodiac|♀ female|♂ male|⚥ male and female|☽ first quarter moon|☾ last quarter moon|☿ mercury|♃ jupiter|♄ saturn',
  Numbers: '① circled one|② circled two|③ circled three|④ circled four|⑤ circled five|⑥ circled six|⑦ circled seven|⑧ circled eight|⑨ circled nine|⑩ circled ten|❶ filled circled one|❷ filled circled two|❸ filled circled three|❹ filled circled four|❺ filled circled five|❻ filled circled six|❼ filled circled seven|❽ filled circled eight|❾ filled circled nine|❿ filled circled ten|Ⅰ roman one|Ⅱ roman two|Ⅲ roman three|Ⅳ roman four|Ⅴ roman five|Ⅵ roman six|Ⅶ roman seven|Ⅷ roman eight|Ⅸ roman nine|Ⅹ roman ten|Ⅼ roman fifty|Ⅽ roman hundred|Ⅾ roman five hundred|Ⅿ roman thousand',
  'Accented letters': 'à a grave|á a acute|â a circumflex|ã a tilde|ä a umlaut|å a ring|æ ae|ç c cedilla|è e grave|é e acute|ê e circumflex|ë e umlaut|ì i grave|í i acute|î i circumflex|ï i umlaut|ñ n tilde|ò o grave|ó o acute|ô o circumflex|õ o tilde|ö o umlaut|ø o slash|œ oe|ß sharp s eszett|ù u grave|ú u acute|û u circumflex|ü u umlaut|ý y acute|ÿ y umlaut|ā a macron|ē e macron|ī i macron|ō o macron|ū u macron|č c caron|ş s cedilla|š s caron|ž z caron|ł l stroke|đ d stroke|ð eth|þ thorn|ı dotless i|ğ g breve',
};

// One entry per line: "name :: kaomoji". Kaomoji may contain any character.
const KAO = String.raw`
#Happy
smile :: (◕‿◕)
joy :: (≧▽≦)
cheerful :: (＾▽＾)
excited arms up :: ヽ(・∀・)ﾉ
yay :: \(^o^)/
sparkle eyes :: (✧ω✧)
content :: (´｡• ᵕ •｡${'`'})
grin :: (¬‿¬)
flower smile :: (◠‿◠✿)
bliss :: (*￣▽￣)b
cute smile :: (｡◕‿◕｡)
hooray :: ٩(◕‿◕｡)۶
celebrate :: ＼(＾▽＾)／
#Love
heart :: (♡°▽°♡)
love eyes :: (♥ω♥*)
kiss :: (づ￣ ³￣)づ
blow a kiss :: ( ˘ ³˘)♥
in love :: (´♡‿♡${'`'})
send love :: (ﾉ◕ヮ◕)ﾉ*:･ﾟ✧ ♡
shy love :: (⁄ ⁄•⁄ω⁄•⁄ ⁄)♡
two in love :: (´∀${'`'})♡(´ε${'`'})
heart hands :: (っ˘з(˘⌣˘ )
#Hug
hug :: (づ｡◕‿‿◕｡)づ
give hug :: (っ◕‿◕)っ
warm hug :: ⊂(・﹏・⊂)
hug me :: ⊂(◉‿◉)つ
friends hug :: (つ≧▽≦)つ
#Sad
cry :: (T_T)
tears :: (ಥ﹏ಥ)
sad :: (╥﹏╥)
sobbing :: (つ﹏⊂)
disappointed :: (◞‸◟)
crying loudly :: (╯︵╰,)
gloomy :: (｡•́︿•̀｡)
hurt :: (っ˘̩╭╮˘̩)っ
sorry tears :: (;_;)
#Angry
angry :: (╬ Ò﹏Ó)
annoyed :: (¬_¬")
mad :: ٩(ఠ益ఠ)۶
rage :: (ノಠ益ಠ)ノ
grumpy :: (｀ε´)
glare :: (눈_눈)
disapproval :: ಠ_ಠ
furious :: (＃ﾟДﾟ)
#Tables
table flip :: (╯°□°)╯︵ ┻━┻
angry table flip :: (ノಠ益ಠ)ノ彡┻━┻
double table flip :: ┻━┻ ︵ヽ(°□°)ﾉ︵ ┻━┻
put table back :: ┬─┬ノ( º _ ºノ)
calm table :: ┬──┬ ¯\_(ツ)
#Shrug & confused
shrug :: ¯\_(ツ)_/¯
shrug shoulders :: ┐(￣ヘ￣)┌
i do not know :: ╮(︶▽︶)╭
confused :: (⊙_☉)
question :: (・・ )?
thinking :: (￢_￢)
huh :: (o_O)
dizzy :: (@_@)
hmm :: (－‸ლ)
facepalm :: (－‸ლ)
#Surprised & scared
shocked :: (⊙_⊙)
surprised :: Σ(°△°|||)︴
omg :: w(°ｏ°)w
scared :: (;⌣̀_⌣́)
nervous :: (・_・;)
panic :: (((( ;°Д°))))
hiding :: |･ω･)
peek :: ┬┴┬┴┤(･_├┬┴┬┴
#Shy & sorry
blush :: (⁄ ⁄>⁄ ▽ ⁄<⁄ ⁄)
embarrassed :: (〃▽〃)
shy :: („• ᴗ •„)
sorry bow :: m(_ _)m
apology :: (シ_ _)シ
please :: (人◕‿◕)
namaste thanks :: (‿ˠ‿)🙏
#Greetings
hello wave :: ( ´ ▽ ${'`'} )ﾉ
hi :: (・ω・)ノ
hey there :: (^-^*)/
bye bye :: (＾▽＾)/~~
salute :: (￣^￣)ゞ
good night :: (_ _*) Z z z
sleeping :: (－_－) zzZ
#Cool & action
sunglasses on :: (⌐■_■)
deal with it :: (•_•) ( •_•)>⌐■-■ (⌐■_■)
magic :: (ﾉ◕ヮ◕)ﾉ*:･ﾟ✧
wizard :: (∩${'`'}-´)⊃━☆ﾟ.*･｡ﾟ
flex strong :: ᕙ(⇀‸↼‶)ᕗ
muscles :: ᕦ(ò_óˇ)ᕤ
fight :: (ง'̀-'́)ง
running away :: ε=ε=ε=┌(;*´Д${'`'})ﾉ
dance :: ♪┏(・o･)┛♪
dancing :: ヾ(´〇${'`'})ﾉ♪♪♪
thumbs up :: (b ᵔ▽ᵔ)b
ok :: (^_-)≡☆
pointing :: (☞ﾟヮﾟ)☞
finger guns :: (☞⌐■_■)☞
eating :: (っ˘ڡ˘ς)
tea :: ( ˘▽˘)っ♨
cheers :: (＾＾)ｂ
writing :: φ(．．)
#Animals
cat :: (=^･ω･^=)
kitty :: (=①ω①=)
cat paws :: ฅ^•ﻌ•^ฅ
bear :: ʕ•ᴥ•ʔ
bear hug :: ʕっ•ᴥ•ʔっ
bear shrug :: ¯\_ʕ•ᴥ•ʔ_/¯
dog :: ∪･ω･∪
puppy :: ▼・ᴥ・▼
rabbit bunny :: (\_/)(•ᴥ•)
bunny :: ⁽⁽◝( ˙ ꒳ ˙ )◜⁾⁾
pig :: ( ´(00)ˋ)
fish :: >゜))))彡
spider :: /╲/\╭( ͡° ͡° ͜ʖ ͡° ͡°)╮/\╱\
koala :: ʕ •ᴥ•ʔ
owl :: (°v°)
#Classic
lenny face :: ( ͡° ͜ʖ ͡°)
cheer arms up :: ヽ༼ຈل͜ຈ༽ﾉ
smirk :: (ಠ‿ಠ)
stare :: (ʘ_ʘ)
whatever :: (￣ー￣)
zoidberg :: (V) (°,,,,°) (V)
gimme :: ༼ つ ◕_◕ ༽つ
wink :: (^_~)
`;

const symbolItems: Item[] = Object.entries(SYMBOLS).flatMap(([group, list]) =>
  list.split('|').map((x) => {
    const i = x.indexOf(' ');
    return { s: x.slice(0, i), name: x.slice(i + 1).trim(), group };
  }),
);
const kaoItems: Item[] = (() => {
  const out: Item[] = [];
  let group = '';
  for (const l of KAO.split('\n')) {
    if (!l.trim()) continue;
    if (l[0] === '#' && !l.includes(' :: ')) group = l.slice(1);
    else {
      const i = l.indexOf(' :: ');
      out.push({ name: l.slice(0, i), s: l.slice(i + 4), group });
    }
  }
  return out;
})();

const codeOf = (s: string) => [...s].map((c) => 'U+' + c.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')).join(' ');

function picker(cfg: { items: Item[]; id: string; wide?: boolean; placeholder: string; codes?: boolean }): ToolMount {
  return (root) => {
    const recent = persisted<string[]>(cfg.id + ':recent', []);
    const groups = [...new Set(cfg.items.map((i) => i.group))];
    let group = 'All';
    const list = h('div', { class: 'tk-col' });
    const recentBox = h('div');
    const info = h('div', { class: 'tk-hint', style: 'min-height:20px' }, 'Click to copy. Turn on "Collect" to build a longer text first.');
    const tray = input({ placeholder: 'Collected characters', mono: false });
    let collect = false;
    const collectBtn = button('Collect', { size: 'sm', icon: 'plus', attrs: { 'aria-pressed': 'false' }, onClick: () => { collect = !collect; collectBtn.classList.toggle('primary', collect); collectBtn.setAttribute('aria-pressed', String(collect)); trayRow.hidden = !collect; } });
    const trayRow = row(tray, copyButton(() => tray.value), button('', { icon: 'x', size: 'sm', title: 'Clear', onClick: () => (tray.value = '') }));
    trayRow.hidden = true;
    tray.style.flex = '1';
    const use = async (it: Item) => {
      if (collect) tray.value += it.s;
      else {
        await copyText(it.s);
        toast(cfg.wide ? 'Copied to clipboard' : `Copied ${it.s}`);
      }
      const prev = Array.isArray(recent.get()) ? recent.get() : [];
      recent.set([it.s, ...prev.filter((x) => x !== it.s)].slice(0, cfg.wide ? 8 : 24));
      drawRecent();
    };
    const cell = (it: Item) => {
      const tip = cfg.codes ? `${it.name} · ${codeOf(it.s)}` : it.name;
      const show = () => (info.textContent = cfg.codes ? `${it.s}  ${it.name}  ·  ${codeOf(it.s)}  ·  HTML: ${[...it.s].map((c) => `&#${c.codePointAt(0)};`).join('')}` : it.name);
      return h(
        'button',
        {
          type: 'button',
          title: tip,
          'aria-label': `Copy ${it.name}`,
          style: `min-height:46px;padding:${cfg.wide ? '10px 12px' : '4px'};font-size:${cfg.wide ? 16 : 22}px;line-height:1.3;color:var(--text);background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-sm);cursor:pointer;overflow:hidden;${cfg.wide ? 'white-space:pre-wrap;overflow-wrap:anywhere' : ''}`,
          onClick: () => void use(it),
          onMouseenter: show,
          onFocus: show,
        },
        it.s,
      );
    };
    const gridOf = (items: Item[]) => h('div', { style: `display:grid;grid-template-columns:repeat(auto-fill,minmax(${cfg.wide ? 190 : 50}px,1fr));gap:8px` }, items.map(cell));
    const drawRecent = () => {
      const r = Array.isArray(recent.get()) ? recent.get() : [];
      const items = r.map((s) => cfg.items.find((i) => i.s === s)).filter(Boolean) as Item[];
      setChildren(recentBox, items.length ? panel('Recently used', gridOf(items)) : null);
    };
    const search = input({ type: 'search', placeholder: cfg.placeholder, onInput: debounce(() => draw(), 80) });
    const draw = () => {
      const q = search.value.trim().toLowerCase();
      let items = cfg.items;
      if (q) {
        const terms = q.split(/\s+/);
        const cp = /^(?:u\+|0x)([0-9a-f]{2,6})$/.exec(q)?.[1];
        items = items.filter((i) => i.s === search.value.trim() || (cp && cfg.codes && i.s.codePointAt(0) === parseInt(cp, 16)) || terms.every((t) => (i.name + ' ' + i.group).toLowerCase().includes(t)));
        const seen = new Set<string>();
        items = items.filter((i) => (seen.has(i.s) ? false : (seen.add(i.s), true)));
        setChildren(list, items.length ? gridOf(items) : h('div', { class: 'tk-hint' }, 'Nothing matches. Try a simpler word, such as "arrow" or "heart".'));
        return;
      }
      const gs = group === 'All' ? groups : [group];
      setChildren(list, gs.map((g) => h('div', { class: 'tk-col', style: 'gap:8px' }, h('h3', { style: 'margin:6px 0 0;font-size:14px;color:var(--text-2)' }, g), gridOf(cfg.items.filter((i) => i.group === g)))));
    };
    const t = tabs(['All', ...groups].map((g) => ({ id: g, label: g })), { value: 'All', onChange: (id) => { group = id; search.value = ''; draw(); } });
    t.style.flexWrap = 'wrap';
    root.append(stack(panel(null, h('div', { style: 'display:flex;gap:10px;align-items:center' }, search, collectBtn), trayRow, t, info), recentBox, panel(null, list)));
    drawRecent();
    draw();
  };
}

export default tools({
  'unicode-symbols': picker({ items: symbolItems, id: 'unicode-symbols', codes: true, placeholder: 'Search: arrow, check, rupee, U+2713…' }),
  'kaomoji-picker': picker({ items: kaoItems, id: 'kaomoji-picker', wide: true, placeholder: 'Search: happy, shrug, cat, table flip…' }),
});
