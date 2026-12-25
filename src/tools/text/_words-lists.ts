/** Word lists for the analysis tools. */
import { WORDS } from '../security/_words';

const EXTRA = `
act add ago aid aim air ale and ant any ape apt arc are arm art ash ask ate awe axe bad bag ban bar bat bay bed bee beg bet bid big bin bit boa bow box boy bud bug bun bus but buy cab can cap car cat cod cog cop cot cow cry cub cup cut dab dad dam day den dew did die dig dim dip dog don dot dry dub due dug ear eat eel egg ego elf elm end eon era eve eye fan far fat fed fee fen few fig fin fir fit fix fly fog for fox fun fur gap gas gel gem get gig gin god got gum gun gut guy gym had ham has hat hay hen her hid him hip his hit hog hop hot how hub hue hug hum hut ice ill ink inn ion its ivy jam jar jaw jet job jog joy jug key kid kin kit lab lad lag lap law lay led leg let lid lie lip lit log lot low mad man map mat may men met mix mob mom mop mud mug nap net new nil nip nod nor not now nun nut oak oar oat odd off oil old one opt orb ore our out owe owl own pad pal pan pat paw pay pea peg pen pet pie pig pin pit pod pop pot pro pub pun pup put rag ram ran rap rat raw ray red rib rid rig rim rip rob rod rot row rub rug run rye sad sag sat saw say sea see set sew shy sin sip sir sit six ski sky sly sob son sow soy spa spy sub sum sun tab tag tan tap tar tax tea ten the tie tin tip toe ton too top toy try tub tug two urn use van vat vet via vow wag war was wax way web wed wet who why wig win wit won wow yak yes yet you zip zoo
arts rats star tars tsar seat east eats teas acre care race aces case mean mane name amen meat mate team tame meal male lame pale leap plea peal lead deal dale lade read dear dare lean lane near earn live evil vile veil item time mite emit tide diet edit tied note tone rose sore ores eros save vase post stop spot pots tops opts spin pins snip nips lamp palm bare bear cape pace cafe face felt left file life flow wolf from form gnat tang gear rage heat hate keen knee keep peek lamb balm last salt slat lisp slip lips loop pool polo mood doom moor room nail lain pain paint inept part trap tarp rapt pear reap rape ripe pier road ride dire ring grin rite tier tire sale seal leas ales same seam mesa shoe hose sink skin skis silt list slit site ties snow owns sown wons step pets pest swap wasp paws stew west wets team tins nits snit tale late teal thin hint tooth hoot tool loot weird wired wider words sword world
angel angle glean alert alter later argon organ groan arise raise aster stare tears rates being begin binge below elbow bowel brush shrub break brake baker bread beard bared debar canoe ocean caret cater trace react crate carte chain china cheat teach cheap peach peach cloud could coral carol crane dance caned canid cares races scare acres dealer leader earth heart hater rathe elbow enlist entire evils exist exits exact feast fates fired fried flies files flier rifle flow finger fringe forest foster softer fluster gander garden danger ranged gallery largely grade raged great grate greta groan heros horse shore honest hornet throne horde hours idea inlets tinsel silent listen enlist inlet intel large lager regal glare lemon melon lapse pleas sepal leaps license silence limes slime smile miles lives lodge march charm mental lament mantle marital martial master stream tamers mines miens monday dynamo nailed denial night thing noted toned notes stone tones onset nerve never ocean onion orchestra carthorse paint panel penal parse spare spear pears pares reaps parties pirates pastel plates staple petal plate pleat leapt pedal plead petals players replays parsley sparely poster presto priest stripe sprite ripest quiet quite ranges ransom random range anger raven reset steer trees terse rescue secure rested desert retain retina rites tiers tries rivets strive roast rotas rustic citrus salted slated deltas lasted sainted satin stain saint santa scared cedars sacred cadres serve verse sever veers seven evens shape phase heaps signal aligns silver sliver slate least tales steal stale teals stealth skate stake steak takes teaks sketch slept spelt smart trams marts snail nails slain snake sneak solemn sonic coins icons south shout space paces capes spine pines spoon snoop sport ports strop staler alerts alters state taste teats stead dates sated steam teams meats mates tames store stoic study dusty strap traps parts sprat straw warts swarm warms swear wears wares table bleat tablet battle teacher cheater the there three ether timer merit remit mitre tired tried tires tutor trout town want wont word would write years yeast yellow
abode adobe admirer married algorithm logarithm astronomer altering integral triangle relating alerting antler rental learnt asleep please aspired despair diapers praised auctioned education cautioned bedroom boredom brainy binary canter nectar trance recant carbon corban caution auction creative reactive cruelty cutlery custom deductions discounted december decimal claimed declaim medical deposit posited design signed singed dictionary indicatory dilate detail tailed discern rescind earning grained reading eleven elvis enraged enter treen excitation intoxicate fiber brief funeral gainly laying game mega gather hardest threads hatred iceman cinema impression permission infection introduce reduction kitchen thicken kiln link lacquer claquer legislator logician maiden median manager melodrama misled smiled mobile mineral modern normal nameless salesmen nuclear unclear observe verbose organist oriental relation painter pertain repaint partial patrial peanut percussion supersonic persist present serpent repents procedures reproduces rail liar lair recital article reserve reverse resistance ancestries respect sceptre rhythm rearranged salvages section notices selfish shelfish senator treason sheared adheres shower whores snared sanders sister resist solution southern spectre spread spared drapes strange stressed desserts student stunted sweat waste tangle thorn north tornado testing setting themes tones traveled treason trail trial wander warden warned weather whereat weaning
apples bananas letters numbers puzzle player winter summer spring garden school market mother father brother sister friend family animal flower orange purple yellow silver golden bright simple number people person street window doctor police nurse driver singer dancer writer reader teacher student morning evening tonight tomorrow holiday weekend birthday kitchen bedroom bathroom picture camera phone message letter answer question problem history science music language country capital village station airport travel journey ticket hotel restaurant coffee breakfast dinner
`;
export const ANAGRAM_WORDS: string[] = [...new Set([...EXTRA.split(/\s+/), ...WORDS])].filter((w) => /^[a-z]{3,}$/.test(w) && !/^(?:rape|whores|greta|elvis|canid|corban|patrial|spre|shelfish|treen|rathe|wons|heros|tamers|dynamo|nameless)$/.test(w));

export const IRREGULAR = new Set(
  'arisen awoken borne born beaten become begun bent beset bet bid bidden bitten bled blown bought bound bred broken brought broadcast built burnt burst caught cast chosen cut dealt done drawn driven drunk dug eaten fallen fed felt fled flown forbidden forecast foreseen forgiven forgotten fought found frozen given gone ground grown heard held hidden hit hung hurt kept known laid led left lent let lit lost made meant met misled mistaken mown outdone overcome overdone overseen overtaken overthrown paid proven put quit read rebuilt redone rewritten rid ridden rung said sawn seen sent set sewn shaken shed shone shot shown shrunk shut slain slept slit smitten sold sought sown sped spelt spent spilt split spoken spread sprung spun stolen struck strung stuck stung sung sunk swept sworn swung taken taught thought thrown told torn trodden undergone understood undertaken undone upheld upset withdrawn withheld withstood woken won worn wound woven written wrung'.split(' '),
);
/** Words ending in -ed that are normally adjectives, nouns or verbs in the base form. */
export const NOT_PARTICIPLES = new Set('need indeed speed seed feed breed deed weed reed greed creed exceed proceed succeed bleed hundred sacred naked wicked rugged ragged red shed bed wed sled agreed embed'.split(' '));

export const POWER_WORDS = new Set(
  'free new now easy easily simple simply quick quickly fast proven best better essential complete ultimate secret secrets surprising mistake mistakes avoid stop save boost improve master smart smarter effective powerful practical honest real truth guide guaranteed instantly today step tips hacks tricks ways reasons ideas lessons checklist beginner beginners expert experts cheap affordable beautiful amazing incredible brilliant perfect healthy safe risk danger warning urgent little-known hidden unexpected bold clear better stronger win winning grow growth double worst myths facts explained'.split(' '),
);

const C = (list: string): [RegExp, string][] =>
  list
    .trim()
    .split('\n')
    .map((l) => {
      const [p, tip] = l.split(' = ');
      const src = p
        .trim()
        .replace(/'/g, "['’]")
        .replace(/ \?/g, '\\s*')
        .replace(/ /g, '\\s+')
        .replace(/-/g, '[-\\s]');
      return [new RegExp(`(?<![\\p{L}\\p{N}])${src}(?![\\p{L}\\p{N}])`, 'giu'), tip.trim()] as [RegExp, string];
    });

/** pattern = suggestion. Patterns may use (a|b) and ?. */
export const CLICHES = C(`
at the end of the day = finally, in the end, or cut it
think(ing)? outside (of )?the box = think creatively, try a new approach
(give|giving|gave) (it )?(110|a hundred and ten) ?(%|percent)? = work hard
low-hanging fruit = easy wins, quick tasks
touch(ing)? base = talk, check in
(take|taking|took) (it|this|things|your \\p{L}+) to the next level = improve, say exactly how
move(d)? the needle = make a difference, raise (name the number)
moving the needle = making a difference
hit(ting)? the ground running = start quickly
circle back = reply later, follow up
circling back = following up
win-win( situation)? = good for both sides
game-changer = say what changes
game-changing = say what changes
paradigm shift = major change
cutting-edge = new, latest, or name the feature
state-of-the-art = latest, modern
best of breed = best, leading
best-in-class = leading (with proof)
world-class = excellent (with proof)
synerg(y|ies|istic) = cooperation, combined effect
leverag(e|es|ing) = use
deep dive = detailed look
drill(ing)? down = look closely
boil(ing)? the ocean = try to do too much
on the same page = agreed
in the loop = informed
bring(ing)? (something |it |this )?to the table = offer, contribute
back to the drawing board = start again
back to square one = start again
the ball is in your court = it is your decision
push(ing)? the envelope = go further, test the limits
raise the bar = improve the standard
raising the bar = improving the standard
going forward = from now on, or cut it
moving forward = from now on, or cut it
in this day and age = today, now
in today's (fast-paced )?(world|society|digital age) = today, or cut it
fast-paced (world|environment) = busy, or cut it
needless to say = cut it
it goes without saying( that)? = cut it
last but not least = finally
first and foremost = first
few and far between = rare
each and every = each, or every
tried and true = proven, reliable
tried and tested = proven, reliable
when all is said and done = in the end
for all intents and purposes = in effect
in the nick of time = just in time
time is of the essence = this is urgent
only time will tell = we do not know yet
time will tell = we do not know yet
better late than never = cut it
better safe than sorry = be careful
a blessing in disguise = turned out well
the tip of the iceberg = a small part
tip of the iceberg = a small part
perfect storm = several problems at once
a drop in the (ocean|bucket) = a tiny amount
the elephant in the room = the problem nobody mentions
elephant in the room = the problem nobody mentions
the big picture = the overall aim
bite the bullet = accept it, do it anyway
bit(ing)? off more than \\p{L}+ (can|could) chew = took on too much
beat(ing)? around the bush = avoid the point
break the ice = start the conversation
burn(ing)? the midnight oil = work late
call it a day = stop
cost an arm and a leg = was expensive
cut(ting)? corners = do it badly to save time or money
cut to the chase = get to the point
don't judge a book by its cover = look closer
every cloud has a silver lining = something good may come of it
silver lining = good side
avoid(ed|ing)? (it )?like the plague = avoid completely
easy as pie = very easy
piece of cake = easy
face the music = accept the result
get the ball rolling = start
hit the nail on the head = exactly right
in a nutshell = in short
in the heat of the moment = in anger
it's not rocket science = it is simple
not rocket science = simple
jump on the bandwagon = follow the trend
kill two birds with one stone = do both at once
leave no stone unturned = search everywhere
left no stone unturned = searched everywhere
let the cat out of the bag = reveal it
light at the end of the tunnel = an end in sight
like a kid in a candy store = delighted
many moons ago = long ago
once in a blue moon = rarely
crystal clear = clear
plain and simple = plain, or simple
play(ing)? it by ear = decide as we go
read between the lines = look for the hidden meaning
sick and tired = tired
smooth sailing = easy
steal (his|her|their|your|my|the) thunder = take the credit
the best of both worlds = both advantages
best of both worlds = both advantages
the calm before the storm = the quiet before
the last straw = the final problem
the rest is history = cut it
the writing on the wall = the warning signs
thick as thieves = close friends
think tank session = meeting
through thick and thin = always
throw in the towel = give up
turn(ed|ing)? over a new leaf = change
under the weather = ill
up in the air = undecided
weather the storm = get through it
what goes around comes around = cut it
when push comes to shove = if it becomes necessary
wreak(ed|ing)? havoc = damage, disrupt
actions speak louder than words = show it
all walks of life = many backgrounds
ahead of the curve = early, advanced
against all odds = despite the difficulty
as luck would have it = by chance
at your earliest convenience = by (give a date)
please do not hesitate to = please
do not hesitate to = please
don't hesitate to = please
i hope this (email|message) finds you well = cut it and start with your point
as per my (last|previous) email = as I wrote on (date)
per my last email = as I wrote on (date)
just wanted to = I want to, or start with the request
due to the fact that = because
in order to = to
at this (point|moment) in time = now
in the event that = if
a wide (range|variety) of = many, or list them
a (myriad|plethora) of = many
the fact of the matter is = cut it
the bottom line is = in short
bottom line = result, profit
take a step back = reconsider
think big = set a larger aim
unlock (the|your|its) (full )?(potential|power) = say what the reader can do
unleash (the|your) = use, release
seamless(ly)? = easy, without extra steps
robust = strong, reliable (say how)
holistic( approach)? = complete, whole
revolutioni[sz](e|es|ed|ing) = change (say how)
passionate about = show it with an example
hard-working team player = give an example
team player = works well with others (give an example)
detail-oriented = careful (give an example)
results-driven = give a result
results-oriented = give a result
go-getter = give an example
wear(ing|s)? many hats = do several jobs
bandwidth to = time to
reach out = contact, write, call
reaching out = writing, contacting
ping me = message me
peel(ing)? (back )?the onion = look deeper
open(ed|ing)? (a|the) can of worms = create new problems
herding cats = hard to organise
apples to apples = a fair comparison
apples to oranges = an unfair comparison
hindsight is 20\\/20 = it is easier to see now
it is what it is = we cannot change it
par for the course = normal
rule of thumb = rough guide
the powers that be = name them
the whole nine yards = everything
you can't make an omelette without breaking (some )?eggs = there will be a cost
`);
