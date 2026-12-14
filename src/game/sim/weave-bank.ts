// Star Weave letter wheels, easiest level first. Each wheel names its letters, the words whose
// slots are shown, and every other accepted word (a bonus). Built from public word lists
// (common words for the slots, the ENABLE list for bonus words), with rude words removed and
// no wheel that can spell a word from the staircase, so the game never reveals one early.
type Raw = readonly [letters: string, targets: string, extras: string];
const RAW: readonly (readonly Raw[])[] = [
  [
    ["star", "art rat star", "ars arts ras rats sat tar tars tas tsar"],
    ["time", "met item time", "emit mite tie"],
    ["read", "are red read", "dare dear ear era rad"],
    ["lamp", "map lamp palm", "alp amp lam lap pal pam"],
    ["note", "not one note", "eon net ten toe ton tone"],
    ["team", "eat met team", "ate eta mae mat mate meat meta tae tam tame tea"],
    ["east", "sea set east", "ate ates eat eats eta etas sae sat sate seat seta tae tas tea teas"],
    ["post", "top post stop", "ops opt opts pots sop sot spot tops"],
    ["care", "are car care", "ace acre arc ear era race rec"],
    ["mean", "man mean name", "amen ane mae mane men nae nam nema"],
  ],
  [
    [
      "stone",
      "not note sent stone",
      "ens eon eons nest net nets noes nos nose notes oes one ones ons onset ose sen set seton snot son sone sot steno ten tens toe toes ton tone tones tons",
    ],
    [
      "heart",
      "the rate earth heart",
      "are art ate ear eat eath era eta eth hae haet hare hart hat hate hater hear heat her het rah rat rath rathe ret rhea tae tahr tar tare tea tear thae",
    ],
    [
      "table",
      "let able late table",
      "abet alb alt ate bal bale bat bate beat bel belt bet beta blae blat blate bleat blet eat eta lab lat lea tab tae tael tale tea teal tel tela",
    ],
    [
      "smile",
      "lies mile slim smile",
      "elm elms els ems isle ism lei leis lie lime limes lis mel mels mil miles mils mis mise sei sel semi sim slime",
    ],
    [
      "trade",
      "are date read trade",
      "art ate dare dart dater dear derat drat ear eat era eta rad rat rate rated red ret tad tae tar tare tared tea tear ted trad tread",
    ],
    [
      "learn",
      "are near real learn",
      "ane ear earl earn elan era ern lane lar lea lean lear nae rale ran renal",
    ],
    [
      "bread",
      "are bear read bread",
      "abed arb ardeb bad bade bar bard barde bare bared bead beard bed bra brad brae bred dab darb dare dear deb debar drab ear era rad reb red",
    ],
    [
      "baker",
      "are bear baker break",
      "arb ark bake bar bare bark beak bra brae brake ear era kab kae kbar kea kebar kerb rake reb",
    ],
  ],
  [
    ["cloud", "old cold loud cloud could", "clod cod col cud doc dol duo oud udo"],
    [
      "steam",
      "set east same team steam",
      "ate ates eat eats ems eta etas mae maes mas mast mat mate mates mats meat meats mesa met meta sae sat sate satem sea seam seat seta stem tae tam tame tames tams tas tea teams teas",
    ],
    [
      "dream",
      "are dear made read dream",
      "arm armed dam dame dare derm derma dram ear era mad madre mae mar mare mead med rad ram ream red rem",
    ],
    [
      "crane",
      "are care near race crane",
      "ace acne acre ane arc can cane caner car carn ear earn era ern nacre nae narc ran rance rec",
    ],
    [
      "plate",
      "let late tale tape plate",
      "alp alt ape apt ate eat eta lap lat lea leap leapt lept lepta pal pale palet pat pate pea peal peat pelt pet petal plat plea pleat tae tael tap tea teal tel tela tepa tepal",
    ],
    [
      "shore",
      "her rose shoe horse shore",
      "eros ers hero heros hers hes hoe hoer hoers hoes hose oes ohs ore ores ors ose res resh rho rhos roe roes ser she shoer sore",
    ],
    [
      "angel",
      "age leg lane angle angel",
      "ane egal elan eng gae gaen gal gale gan gane gel gen glean glen lag lang lea lean nae nag",
    ],
    [
      "coast",
      "act cast coat cost coast",
      "acts ascot cat cats coats cos costa cot cots oast oat oats oca ocas sac sat scot sot stoa taco tacos tao taos tas",
    ],
  ],
  [
    [
      "garden",
      "and near read range garden",
      "age aged ager ane anger are dag dang danger dare darn dean dear den drag dreg ear earn egad end eng era erg ern gad gae gaed gaen gan gander gane gar gear ged gen gnar grad grade gran grand nae nag nard nerd rad rag rage raged ran rand rang ranged red redan reg regna rend",
    ],
    [
      "planet",
      "let late plan panel planet",
      "alp alt ane ant ante ape apt ate eat elan eta etna lane lap lat laten lea lean leant leap leapt lent lept lepta nae nap nape neap neat net pal pale palet pan pane pant pat pate paten pea peal pean peat pelt pen penal pent pet petal plane plant plat plate platen plea pleat plena tae tael tale tan tap tape tea teal tel tela ten tepa tepal",
    ],
    [
      "stream",
      "are rate same terms stream",
      "ares arm armet armets arms ars art arts aster ate ates ear ears east eat eats ems era eras ers erst eta etas mae maes mar mare mares mars marse mart marts mas maser mast master mat mate mater maters mates matres mats meat meats mesa met meta ram ramet ramets rams ras rase rat rates rats ream reams rem rems res rest ret rets sae sat sate satem sea seam sear seat ser sera set seta smart smear star stare steam stem tae tam tame tamer tamers tames tams tar tare tares tars tas tea team teams tear tears teas term tram trams tsar",
    ],
    [
      "silver",
      "sir evil live rise silver",
      "els ers ervil ervils evils ire ires isle lei leis lev lie lier liers lies lire lis liver livers lives livre livres rei reis res rev revs riel riels rile riles rive rives sei sel ser sire siver slier sliver sri veil veils vie vier viers vies vile viler vires virl virls vis vise",
    ],
    [
      "friend",
      "end find fine fire friend",
      "defi den din dine diner dire ern fed fen fend fer fern fid fie fiend fin finder fined finer fir fired firn fried infer ire ired neif nerd nide red redfin ref refind rei reif rein rend rid ride rif rife rin rind",
    ],
    [
      "market",
      "are make rate take market",
      "ark arm armet art ate ear eat era eta kae kame kart kat kea mae maker mar mare mark mart mat mate mater meat merk met meta rake ram ramet rat ream rem ret tae taker tam tame tamer tar tare tea teak team tear term tram trek",
    ],
    [
      "travel",
      "are rate real later travel",
      "alert alt alter art artel ate ave aver avert ear earl eat era eta lar lat late lav lave laver lea lear let lev leva rale rat ratel rave ravel ret rev tae tael tale taler tar tare tav tea teal tear tel tela trave vale valet var varlet vat veal vela velar vera vert vet",
    ],
    [
      "castle",
      "set case last sale castle",
      "ace aces act acts alec alecs als alt alts ate ates cast caste cat cate cates cats cel cels celt celts cesta clast cleat cleats east eat eats eclat eclats els eta etas lac lace laces lacs las lase lat late lats lea leas least lest let lets sac sae sal salt sat sate scale sea seal seat sec sect sel seta setal slat slate stale steal stela tace taces tae tael taels talc talcs tale tales tas tea teal teals teas tel tela tels tesla",
    ],
    [
      "forest",
      "for rest sort store forest",
      "efs eft efts eros ers erst fer fet fetor fetors fets foe foes fore fores fort forte fortes forts foster fret frets fro froe froes frost oes oft ofter ore ores ors ort orts ose ref refs reft res ret rets roe roes rose roset rot rote rotes rots ser serf set soft softer sore sot toe toes tor tore tores tors torse tref",
    ],
    [
      "strong",
      "not song sort tons strong",
      "gor got grot grots nog nogs nor nos ons ors ort orts rot rots snog snort snot son sorn sot tog togs ton tong tongs tor torn tors",
    ],
    [
      "priest",
      "its site step tips priest",
      "ers erst esprit ire ires per peri peris pert pes pest pet pets pie pier piers pies pis piste pit pits prest pries prise psi rei reis rep reps res rest ret rets rip ripe ripes ripest rips rise rite rites sei sept ser set sip sipe sir sire sit speir spier spire spirt spit spite sprit sprite sri stipe stir stirp strep stripe tie tier tiers ties tip tire tires tis tries trip tripe tripes trips",
    ],
  ],
  [
    [
      "teacher",
      "the care each here there teacher",
      "ace ache acre act aether arc arch are arete art ate car caret cart carte cat cate cater cee cerate cere cete char chare chart chat cheat cheater cheer chert crate create ear earth eat eater eath ecarte eche era ere erect eta etch etcher eth ether hae haet hare hart hat hate hater hear heart heat heater hectare her hereat het race rachet rah rat ratch rate rath rathe reach react rec recheat recta ree reheat ret retch rete reteach rhea tace tach tache tae tahr tar tare tea teach tear tee terce thae theca thecae thee three trace tree",
    ],
    [
      "reading",
      "and near read range garden reading",
      "age aged ager agin aid aide aider ain air aired airn ane anger ani are arid dag dang danger dare daring darn deair dean dear deign den deraign dig din dinar dine diner ding dinge dinger dire dirge drag drain dreg ear earing earn egad end eng engird era erg ern gad gadi gae gaed gaen gain gained gainer gan gander gane gar garni gear ged gen gid gie gied gien gird girn girned gnar grad grade gradin gradine grain grained gran grand grid gride grin grind idea irade ire ired nadir nae nag nard nerd nide rad rag rage raged ragi raid rain rained ran rand rang ranged rani ranid reagin red redan redia reding reg regain regina regna rei reign rein rend renig ria rid ride ridge rig rin rind ring ringed",
    ],
    [
      "strange",
      "are east rate great range strange",
      "age agent agents ager agers ages ane anes anger angers angst ant ante antes antre antres ants ares argent argents ars art arts aster astern ate ates ear earn earns ears eat eats eng engs ens era eras erg ergs ern erns ers erst eta etas etna etnas gae gaen gaes gan gane gar garnet garnets gars gas gast gaster gat gate gates gats gear gears gen gens gent gents gest get geta getas gets gnar gnars gnat gnats gran grans grant grants grat grate grates greats nae nag nags nares nates near nears neat neats nerts nest net nets rag rage rages rags ran rang ranges rant rants ras rase rat rates rats reg regna regs rent rents res rest ret retag retags rets sae sag sage sager sane saner sang sanger sarge sat sate sea sear seat seg sen sent ser sera set seta snag snare stag stage stager stane stang star stare stern sterna strang tae tag tags tan tang tangs tans tar tare tares targe targes tarn tarns tars tas tea tear tears teas teg tegs ten tens terga tern terns trans tsar",
    ],
    [
      "mineral",
      "are line mail name real mineral",
      "ail aim aimer ain air airmen airn alien aline aliner alme almner amen ami amie amin amine amir ane ani anil anile anime ariel aril arm ear earl earn elain elan elm emir era ern ilea inarm ire lain lair lam lame lamer lane lar lari larine lea lean lear learn lei leman liane liar lie lien lier lima liman lime limen limn limner lin linear liner lira lire mae maile mailer main mair male maline man mane manlier mar mare marine marl marlin marline meal mean mel men menial merl merlin mien mil mile miler mina minae mine miner mir mire nae nail nailer nam namer near nema nil nim rail rain rale ram rami ramie ran rani realm ream rei rein rem remail remain reman renail renal ria rial riel rile rim rime rin",
    ],
    [
      "painter",
      "are near part rate print painter",
      "ain air airn airt ait ane ani ant ante anti antre ape aper apt apter arpen arpent art ate atrip ear earn eat enrapt entia entrap era ern eta etna inapt inept inert inter irate ire nae nap nape neap neat net nip nipa nit nite niter nitre pain paint pair pan pane panier pant pantie par pare parent pat pate paten pater patin patine pea pean pear peart peat pein pen pent per peri pert pertain pet pia pian pie pier pieta pin pina pine pineta pint pinta pirate pirn pit pita prate pterin rain ran rani rant rap rapine rapt rat ratine reap rei rein rent rep repaint repin ret retain retia retina ria riant rin rip ripe ripen rite tae tain tan tap tape taper tapir tar tare tarn tarp tea tear ten tenia tepa terai tern tie tier tin tine tinea tip tire train trap trepan trine trip tripe",
    ],
    [
      "mistake",
      "its make site time items mistake",
      "aim aims ais ait aits ami amie amies amis ask ate ates east eat eats emit emits ems eta etas ikat ikats ism item kae kaes kame kames kami kas kat kats kea keas kismat kismet kist kit kite kites kits mae maes maist makes mas mask mast mat mate mates mats meat meats mesa met meta metis mike mikes mis misate mise miseat mist mite mites sae sake saki same samek samite sat sate satem sati sea seam seat sei semi set seta sike sim sima sit ska skat skate ski skim skit skite smit smite stake steak steam stem stime tae take takes tam tame tames tamis tams tas task tea teak teaks team teams teas tie ties tike tikes times tis tsk",
    ],
    [
      "plaster",
      "are last part rate real plaster",
      "alert alerts alp alps als alt alter alters alts ape aper apers apes apres apse apt apter ares arles ars art artel artels arts asp asper aster ate ates ear earl earls ears east eat eats els era eras ers erst estral eta etas lap laps lapse lapser lar lares lars las lase laser laster lat late later lats lea leap leaps leapt lear lears leas least lept lepta lest let lets pal pale paler pales palest palet palets pals palter palters par pare pares parle parles pars parse parts pas pase past paste pastel paster pat pate pater paters pates pats pea peal peals pear pearl pearls pears peart peas peat peats pelt pelts per persalt pert pes pest pet petal petals pets plat plate plater platers plates plats plea pleas pleat pleats prase prate prates prats presa prest psalter rale rales rap raps rapt ras rase rasp rat ratel ratels rates rats reals reap reaps rep repast reps res rest ret rets sae sal sale salep salp salt salter sap sat sate sea seal sear seat sel sepal sept septa septal ser sera seral set seta setal slap slat slate slater slept spa spae spale spar spare spat spate spear spelt splat sprat stale staler staple stapler star stare steal stela stelar step strap strep tae tael taels tale taler talers tales tap tape taper tapers tapes taps tar tare tares tarp tarps tars tas tea teal teals tear tears teas tel tela tels tepa tepal tepals tepas tesla trap trapes traps tsar",
    ],
    [
      "hamster",
      "the rate same them terms hamster",
      "ahem are ares arm armet armets arms ars art arts ash aster ate ates ear ears earth earths east eat eath eats ems era eras ers erst eta etas eth eths hae haem haems haes haet haets ham hame hames hams hare harem harems hares harm harms hart harts has hast haste hat hate hater haters hates hats hear hears heart hearts heat heats hem hems her herm herma herms hers hes hest het hets mae maes mar mare mares mars marse marsh mart marts mas maser mash masher mast master mat mate mater maters mates math maths matres mats meat meats mesa mesh met meta meths rah ram ramet ramets rams ras rase rash rat rates rath rathe rats ream reams rem rems res resh rest ret rets rhea rheas sae sat sate satem sea seam sear seat ser sera set seta sha sham shame share shat she shea shear shmear smart smear star stare steam stem stream tae tahr tahrs tam tame tamer tamers tames tams tar tare tares tars tas tea team teams tear tears teas term thae tharm tharms therm therms tram trams trash tsar",
    ],
    [
      "nearest",
      "are east rate star teen nearest",
      "ane anes ant ante antes antre antres ants ares arete aretes ars art arts aster astern ate ates ear earn earnest earns ears ease easter eastern eat eaten eater eaters eats enate enates ens enter entera enters era eras erase ere ern erne ernes erns ers erst ester eta etas etna etnas nae nares nates near nears neat neater neats nee nerts nest nester net nets ran ranee ranees rant rants ras rase rat rates rats ree rees reest renest rent rente rentes rents res reseat resent reset rest ret rete rets sae sane saner saree sat sate sateen sea sear seat seater see seen seer sen senate sene sent sente ser sera sere set seta setae snare sneer stane stare steer stere stern sterna tae tan tans tar tare tares tarn tarns tars tas tea tear tears teas tease teaser tee teens tees ten tens tense tenser tern terne ternes terns terse trans tree treen treens trees tsar",
    ],
    [
      "seating",
      "get east sent sign site seating",
      "aegis age ageist agent agents ages agin agist ain ains ais ait aits ane anes angst ani anis anise ant ante antes anti antis ants ate ates easing easting eat eating eatings eats egis eng engs ens entia eta etas etna etnas gae gaen gaes gain gains gainst gait gaits gan gane gas gast gat gate gates gats gen gens gent gents gest geta getas gets giant giants gie gien gies gins gist git gits gnat gnats ingate ingates ingest ingesta ins inset its nae nag nags nates neat neats neist nest net nets nit nite nites nits sae sag sage sain saint sane sang sat sate sati satin sating sea seat seg segni sei sen sengi senti set seta signet sine sing singe sit snag snit stag stage staig stain stane stang stein sting tae tag tags tain tains tan tang tangs tans tas tea teas teasing teg tegs ten tenia tenias tens tie ties tin tine tinea tineas tines ting tinge tinges tings tins tis tisane",
    ],
  ],
];
export type Wheel = { letters: string; targets: readonly string[]; extras: readonly string[] };
export const WHEELS: readonly (readonly Wheel[])[] = RAW.map((level) =>
  level.map(([letters, targets, extras]) => ({
    letters,
    targets: targets.split(" "),
    extras: extras.split(" "),
  })),
);
