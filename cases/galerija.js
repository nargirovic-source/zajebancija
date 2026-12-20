// SADRŽAJ SLUČAJA — SPOJLERI! Ako igraš, ne otvaraj ovaj fajl.
//
// Struktura:
//  - CASE.intro: zajednički uvod koji vide svi.
//  - CASE.variants[krivac]: paket dokaza za svakog igrača (dzoni, argir, lazar),
//    tajni ekran za krivca (ako je igrač) i rešenje.
//  - Polje `f` na dokazu je mašinski opis logike (za tools/verify-case.mjs),
//    igra ga ne prikazuje.
//    ['sensor']                    – log senzora (bez njega nema vremenskih prozora)
//    ['after', 'O2']               – roba je sigurno bila tu posle silaska O2
//    ['before', 'O4']              – roba je već bila nestala pre silaska O4
//    ['alibi', [ko...], [O...]]    – tvrd dokaz da je osoba bila negde drugde
//    ['claim', ko]                 – izjava osumnjičenog o sebi
//    ['refute', ko]                – tvrd dokaz koji obara izjavu
//    ['herring']                   – lažni trag

export const PLAYERS = ['dzoni', 'argir', 'lazar'];
export const SUSPECTS = ['lazar', 'bukva', 'dzoni', 'argir', 'mile', 'rasa'];
export const CULPRITS = ['dzoni', 'argir', 'lazar', 'bukva'];

export const OPENINGS = {
  O1: ['22:52:14', '22:55:41'],
  O2: ['23:19:02', '23:20:31'],
  O3: ['23:46:20', '23:50:12'],
  O4: ['00:12:04', '00:16:33'],
};

export const CHARACTERS = {
  kuridja: { name: 'Kuriđa', role: 'Vlasnik Galerije', emoji: '🧔🏻', desc: 'Vlasnik kafića. Ne može u policiju, pa je zvao vas. Nije osumnjičen.' },
  lazar: { name: 'Lazar', role: 'Konobar', emoji: '🧑🏻‍🍳', desc: 'Trči između stolova, menja burad, nosi gajbe. Petkom ne sedne ni sekund.' },
  bukva: { name: 'Bukva', role: 'Šanker', emoji: '🍸', desc: 'Kralj šanka. Priča mnogo, šapuće glasno, snima story-je.' },
  dzoni: { name: 'Džoni', role: 'Stalni gost', emoji: '🎯', desc: 'Sto kod pikada je praktično njegov. Duguje Kuriđi za tri piva.' },
  argir: { name: 'Argir', role: 'Stalni gost', emoji: '🚬', desc: 'Džonijev drug. Igra pikado, puši napolju, zna gde je sve u kafiću.' },
  mile: { name: 'Mile', role: 'Dostavljač pića', emoji: '🚚', desc: 'Uvek žuri. Ima veliku torbu. I neku svoju „robu”.' },
  rasa: { name: 'Čika Raša', role: 'Stalni gost, penzioner', emoji: '👴🏻', desc: 'Ima svoju stolicu za šankom od 1994. Tvrdi da sve vidi.' },
};

export const ROLE_INNOCENT = {
  dzoni: 'Ti si Džoni, stalni gost i neprikosnoveni vladar stola kod pikada. Nisi ti uzeo Kuriđinu „bombonjeru”. Ali neko jeste — možda neko od ove dvojice pored tebe, a možda i neko drugi. Ne sećaš se tačno šta si kad radio (petak je), zato veruj dokazima.',
  argir: 'Ti si Argir, stalni gost, pušač i pikado-filozof. Nisi ti uzeo Kuriđinu „bombonjeru”. Ali neko jeste — možda neko od ove dvojice pored tebe, a možda i neko drugi. Ne sećaš se tačno šta si kad radio (petak je), zato veruj dokazima.',
  lazar: 'Ti si Lazar, konobar u Galeriji. Nisi ti uzeo Kuriđinu „bombonjeru”. Ali neko jeste — možda neko od ove dvojice za stolom, a možda i neko drugi. Ne sećaš se tačno šta si kad radio (petak, gužva), zato veruj dokazima.',
};

export const INTRO = {
  title: 'Slučaj: Bombonjera iz podruma',
  from: 'Kuriđa',
  time: '00:52',
  message: [
    'Ljudi. Hitno. Imam problem.',
    'U podrumu, u ćošku, na gornjoj gajbi piva, držao sam kutiju bombonjere na kojoj piše NE DIRAJ – KURIĐA. U njoj nisu bile bombone. Bilo je kilo… robe. Ne pitajte koje. U policiju ne mogu, valjda vam je jasno zašto.',
    'U 21:30 sam je ostavio dole. U 22:30 sam sišao i proverio – tu je. Ključ sam vratio na kukicu iza šanka. U 22:40 sam otišao kod kuma na derbi i vratio se u 00:30. U 00:45 sišao sam dole – bombonjere nema. Ni kutije, ni robe.',
    'Bili ste tu svi: Lazar i Bukva na smeni, Džoni i Argir za stolom kod pikada, Čika Raša na svojoj stolici za šankom, a Mile je donosio piće.',
    'Nađite ko je. Do jutra. Molim vas. 🙏',
  ],
  rules: [
    'Podrum ima samo jedna vrata, u hodniku kod WC-a. Na njima je senzor koji beleži kad su otvorena. Vrata ne mogu da se zatvore dok je neko dole – dok je neko u podrumu, vrata su otvorena.',
    'Jedno otvaranje na senzoru = jedan silazak jedne osobe. Stepenice su uske, podrum je mali, niko nikog nije sreo dole.',
    'Jedini izlaz napolje je glavni ulaz, a iznad njega je kamera. Zadnja vrata su zaključana, a ključ je celo veče bio kod Kuriđe.',
    'Od vrata podruma do ćoška sa gajbama ima 12 strmih stepenica i 15 koraka. Tamo i nazad – najmanje pola minuta. Slike koje su ljudi slali Kuriđi slikane su sa vrata podruma.',
    'Svi satovi su tačni: kasa, kamera, telefoni, pikado aparat, senzor.',
    'Ljudi umeju da lažu. Fotografije, kasa, kamere i aparati ne lažu.',
    'Niko nema sve dokaze. Pričajte, poredite, svađajte se.',
  ],
};

// ---------------------------------------------------------------------------
// Zajednički dokazi (isti tekst u svim varijantama)
// ---------------------------------------------------------------------------

const SENZOR = {
  id: 'senzor',
  type: 'log', style: 'senzor',
  title: 'Senzor „Podrum” – istorija',
  subtitle: 'Aplikacija PametnaKuća · Kuriđin telefon · petak',
  rows: [
    ['21:28:10 – 21:31:40', 'Otvoreno · 3 min 30 s'],
    ['22:29:05 – 22:31:20', 'Otvoreno · 2 min 15 s'],
    ['22:52:14 – 22:55:41', 'Otvoreno · 3 min 27 s'],
    ['23:19:02 – 23:20:31', 'Otvoreno · 1 min 29 s'],
    ['23:46:20 – 23:50:12', 'Otvoreno · 3 min 52 s'],
    ['00:12:04 – 00:16:33', 'Otvoreno · 4 min 29 s'],
    ['00:45:00 – 00:52:10', 'Otvoreno · 7 min 10 s'],
  ],
  note: 'Kuriđa, olovkom preko odštampanog: „Prvo, drugo i poslednje otvaranje – to sam ja. Ostalo nemam pojma.”',
  f: [['sensor']],
};

const PLAN = {
  id: 'plan',
  type: 'plan',
  title: 'Plan kafića i podruma',
  subtitle: 'Nacrtao Kuriđa, na poleđini menija',
  notes: [
    'Ključ od podruma visi na kukici iza šanka.',
    'Vrata podruma su u hodniku, pored WC-a. Sa šanka se hodnik ne vidi.',
    'Kamera je iznad glavnog ulaza i snima svakog ko izađe ili uđe.',
    'Pikado je kod ulaza. Kasa je na šanku.',
    'Podrum: bez prozora. Gajbe piva u desnom ćošku, zamrzivač za led levo, burad kod stepenica.',
  ],
};

const MILE_VIBER = {
  id: 'mile-viber',
  type: 'viber',
  title: 'Viber: Mile → Kuriđa',
  subtitle: 'Screenshot sa Kuriđinog telefona',
  owner: 'Kuriđa',
  contact: 'Mile Dostava 🚚',
  msgs: [
    { from: 'Mile', t: '21:40', text: 'Šefe imam onaj kilo robe što si tražio 😉 da ti ostavim večeras kad donesem pivo?' },
    { from: 'Kuriđa', t: '21:41', text: 'NE SAD. I ne piši mi to ovde!!' },
    { from: 'Mile', t: '21:41', text: 'Ok ok 🤐 doneću sutra' },
  ],
  f: [['herring']],
};

const KURIDJA_BUKVA = {
  id: 'kuridja-bukva',
  type: 'viber',
  title: 'Viber: Kuriđa → ekipa',
  subtitle: 'Grupa „GALERIJA 🍺”, posle ponoći',
  owner: 'Ti',
  contact: 'GALERIJA 🍺',
  msgs: [
    { from: 'Kuriđa', t: '01:03', text: 'I da znate. Jedino sam Bukvi rekao da ne dira bombonjeru. Šapnuo sam mu, oko devet.' },
    { from: 'Kuriđa', t: '01:03', text: 'Ali Bukva šapuće ko sirena za maglu. Mogao je da čuje bilo ko za šankom ili kod pikada.' },
    { from: 'Kuriđa', t: '01:04', text: 'Bukva se ne javlja na telefon. Samo kažem.' },
  ],
  f: [['herring']],
};

const RACUN = {
  id: 'racun',
  type: 'racun',
  title: 'Račun – sto 3',
  subtitle: 'Nađen ispod pepeljare',
  header: 'KAFIĆ GALERIJA',
  rows: [
    ['Nikšićko 0,5 ×4', '1.200'],
    ['Vinjak ×2', '440'],
    ['Tost sa šunkom', '350'],
    ['Kisela voda', '150'],
    ['Čips „za sto”', '0'],
  ],
  total: '2.140',
  footer: 'Sto 3 (kod pikada) · Konobar: Lazar · 22:20 · NEPLAĆENO – „piši Džoniju”',
};

const KURIDJA_SPISAK = {
  id: 'kuridja-spisak',
  type: 'beleska',
  title: 'Kuriđina beleška',
  subtitle: 'Iscepljeno iz bloka za porudžbine',
  text: [
    'SUMNJIVI (po meni):',
    'Lazar – previše je fin. Fini ljudi kriju nešto.',
    'Bukva – previše priča. Ko mnogo priča, mnogo i zna.',
    'Džoni – duguje mi za tri piva. Dužnici su očajni ljudi.',
    'Argir – zna gde je sve u kafiću. Čak i ono što ja ne znam.',
    'Mile – uvek žuri. Gde žuriš, Mile?',
    'Čika Raša – nema snage da podigne ni čašu. Ali ipak je podigne. Hmm.',
  ],
};

const GRUPA = {
  id: 'grupa',
  type: 'viber',
  title: 'Viber: grupa „GALERIJA 🍺”',
  subtitle: 'Od istog popodneva',
  owner: 'Ti',
  contact: 'GALERIJA 🍺',
  msgs: [
    { from: 'Argir', t: '16:02', text: 'Večeras Galerija? Petak je, braćo.' },
    { from: 'Džoni', t: '16:05', text: 'U 9. Ko izgubi pikado, časti.' },
    { from: 'Lazar', t: '16:11', text: 'Ja radim do kraja 😩 čuvam vam sto 3 kod pikada' },
    { from: 'Argir', t: '16:12', text: 'Lazare ti si legenda' },
    { from: 'Džoni', t: '16:20', text: 'Čika Raša je već tamo? 😂' },
    { from: 'Lazar', t: '16:21', text: 'Čika Raša je tamo od 1994.' },
  ],
};

const MENI = {
  id: 'meni',
  type: 'racun',
  title: 'Cenovnik – Galerija',
  subtitle: 'Visi na zidu pored šanka',
  header: 'GALERIJA · CENOVNIK',
  rows: [
    ['Espresso', '150'],
    ['Domaća kafa', '120'],
    ['Nikšićko 0,5', '300'],
    ['Rakija (Kuriđina, ne pitaj odakle)', '200'],
    ['Špricer', '220'],
    ['Negroni (samo kad je Bukva raspoložen)', '650'],
    ['Pikado – jedna partija', '0'],
  ],
  total: '—',
  footer: 'NE DIRAJ STVARI KOJE NISU TVOJE. — uprava',
};

const CEDULJA = {
  id: 'cedulja',
  type: 'beleska',
  title: 'Ceduljica sa šanka',
  subtitle: 'Bukvin rukopis, zalepljena za kasu',
  text: [
    'NABAVKA ZA SUBOTU:',
    '– LED!!! (uvek fali)',
    '– koka-kola 2 gajbe',
    '– limun, pomorandža',
    '– čačkalice',
    '– reći Miletu da ne piše šefu gluposti na Viber',
  ],
};

// ---------------------------------------------------------------------------
// Varijanta: DŽONI
// ---------------------------------------------------------------------------

const V_DZONI = {
  culprit: 'dzoni',
  theft: 'O3',
  packets: {
    dzoni: [
      { round: 1, ...PLAN },
      {
        round: 1, id: 'd-rasa', type: 'izjava', who: 'rasa', title: 'Izjava – Čika Raša',
        text: [
          'Ja sedim na svojoj stolici od osam, meni ništa ne promiče.',
          'Oko ponoći video sam Lazara kako ide ka hodniku sa nekom kesom. Kesa! Ko ide u WC sa kesom?',
          'A onaj Mile je imao torbu ko kofer. Ja bih tu dvojicu prvo pretresao.',
          'Ja? Ja sam samo jednom izašao na vazduh, sa Argirom, pred ponoć, da mu pričam o Mundijalu ’74.',
        ],
        f: [['herring']],
      },
      { round: 2, ...MILE_VIBER },
      {
        round: 2, id: 'd-mile-app', type: 'log', style: 'app',
        title: 'Aplikacija „BrzaTura” – Mile',
        subtitle: 'Istorija isporuka · GPS praćenje uključeno celu smenu',
        rows: [
          ['22:42', 'Dolazak: kafić Galerija (4 gajbe piva, 2 gajbe soka)'],
          ['22:57', 'Isporuka potvrđena – primio: Lazar'],
          ['23:12', 'Dolazak: Kafana „Kod Žike”, drugi kraj grada'],
          ['23:12 – 00:05', 'Istovar, popis, čekanje potpisa (Žika „traži naočare”)'],
          ['00:05', 'Isporuka potvrđena – primio: Žika'],
        ],
        f: [['alibi', ['mile'], ['O2', 'O3']]],
      },
      {
        round: 3, id: 'd-bukva-insta', type: 'insta',
        title: 'Instagram story – Bukva',
        user: 'bukva.galerija', time: '23:47',
        photo: 'Bukva za šankom, u ruci šejker, pravi Negroni. Iza njega polica sa flašama i zidni sat koji pokazuje 23:47.',
        caption: 'Petak u Galeriji 🍸 majstor na delu',
        f: [['alibi', ['bukva'], ['O3']]],
      },
      { round: 3, ...RACUN },
    ],
    argir: [
      { round: 1, ...SENZOR },
      {
        round: 1, id: 'd-dzoni-izjava', type: 'izjava', who: 'dzoni', title: 'Izjava – Džoni',
        text: [
          'Celo veče sam bio za stolom kod pikada.',
          'Od 23:15 do ponoći igrao sam pikado sa Argirom, bez prekida. Ni u WC nisam išao. Pikado je sveta stvar.',
          'U podrum nikad nisam kročio, ne znam ni gde su vrata. Ključ? Koji ključ?',
        ],
        f: [['claim', 'dzoni']],
      },
      {
        round: 2, id: 'd-kasa', type: 'kasa',
        title: 'Izvod iz kase', subtitle: 'Presek 23:30 – 00:00',
        rows: [
          ['23:33:10', 'Bukva', 'Sto 1 – 2 kafe'],
          ['23:41:52', 'Bukva', 'Šank – 3 rakije'],
          ['23:48:15', 'Lazar', 'Sto 4 – naplata 4.350 din'],
          ['23:55:40', 'Bukva', 'Šank – 2 piva'],
        ],
        note: 'Kasa stoji na šanku. Svako se prijavljuje svojom karticom, lično, na samoj kasi.',
        f: [['alibi', ['lazar'], ['O3']]],
      },
      {
        round: 2, id: 'd-lazar-izjava', type: 'izjava', who: 'lazar', title: 'Izjava – Lazar',
        text: [
          'Oko 22:52 smo Mile i ja sneli gajbe u podrum, potpisao sam mu u 22:57.',
          'U 23:48 sam naplaćivao sto 4, četiri hiljade i kusur, bez bakšiša, da se zna.',
          'Malo posle ponoći sišao sam da promenim bure i šefu poslao sliku.',
          'Inače sam trčao između stolova. Petak je.',
        ],
      },
      {
        round: 3, id: 'd-lazar-viber', type: 'viber',
        title: 'Viber: Lazar → Kuriđa', subtitle: 'Screenshot sa Kuriđinog telefona',
        owner: 'Kuriđa', contact: 'Lazar Konobar',
        msgs: [
          { from: 'Lazar', t: '00:12:09', text: 'Šefe krećem da menjam bure, slikam ti da vidiš da je ostalo još samo jedno 🍺', photo: 'Pogled sa vrata podruma niz stepenice. Dole burad, a u desnom ćošku gajbe piva – gornja gajba je prazna, na njoj nema ničega.' },
          { from: 'Lazar', t: '00:16:50', text: 'Gotovo. Btw gde ti je ona bombonjera NE DIRAJ? Nema je na gajbi. Jesi je ti pojeo? 😄' },
          { from: 'Kuriđa', t: '00:47', text: 'ŠTA' },
        ],
        f: [['before', 'O4']],
      },
      {
        round: 3, id: 'd-pikado', type: 'log', style: 'pikado',
        title: 'Pikado aparat – istorija partija', subtitle: 'Odštampano sa aparata',
        rows: [
          ['23:15 – 23:43', 'Džoni vs Argir (501) – pobednik: Argir'],
          ['23:56 – 00:20', 'Argir vs Čika Raša (Cricket) – pobednik: Čika Raša 😮'],
        ],
        note: 'Aparat beleži svako bacanje i ime igrača na potezu. Partija ne može da teče bez oba igrača.',
        f: [['alibi', ['dzoni', 'argir'], ['O2']], ['alibi', ['argir', 'rasa'], ['O4']], ['refute', 'dzoni']],
      },
    ],
    lazar: [
      {
        round: 1, id: 'd-bukva-izjava', type: 'izjava', who: 'bukva', title: 'Izjava – Bukva',
        text: [
          'Celo veče sam bio za šankom. Jednom sam sišao u podrum, oko 23:19, po gajbu koka-kole, i šefu poslao sliku da pitam koliko da naručim.',
          'Ključ uvek vratim na kukicu.',
          'Pred ponoć sam pravio koktele, snimio sam i story.',
          'Bombonjera? Šef mi je rekao da je ne diram. Pa je nisam dirao. Uglavnom.',
        ],
      },
      { round: 1, ...KURIDJA_BUKVA },
      {
        round: 2, id: 'd-argir-izjava', type: 'izjava', who: 'argir', title: 'Izjava – Argir',
        text: [
          'Igrao sam pikado sa Džonijem od četvrt do dvanaest.',
          'Pred ponoć sam izašao da zapalim. Čika Raša je krenuo sa mnom da mi priča o Mundijalu ’74. Opet.',
          'Posle sam igrao pikado sa Rašom i izgubio. Ne pričajmo o tome.',
        ],
      },
      {
        round: 2, id: 'd-bukva-viber', type: 'viber',
        title: 'Viber: Bukva → Kuriđa', subtitle: 'Screenshot sa Kuriđinog telefona',
        owner: 'Kuriđa', contact: 'Bukva 🍸',
        msgs: [
          { from: 'Bukva', t: '23:20:27', text: 'Šefe ovo je poslednja gajba koka-kole, koliko da naručim?', photo: 'Slikano sa vrata podruma, u izlasku: gajba koka-kole u ruci u prvom planu. U desnom ćošku, na gornjoj gajbi piva – kutija bombonjere sa natpisom NE DIRAJ – KURIĐA.' },
          { from: 'Kuriđa', t: '00:31', text: 'Dve. I NE DIRAJ BOMBONJERU.' },
        ],
        f: [['after', 'O2']],
      },
      {
        round: 3, id: 'd-kamera', type: 'log', style: 'kamera',
        title: 'Kamera – glavni ulaz', subtitle: 'Snimak 22:30 – 00:45 · svi izlasci i ulasci',
        rows: [
          ['22:40', 'Kuriđa izlazi'],
          ['22:42', 'Mile ulazi (nosi gajbe)'],
          ['22:58', 'Mile izlazi'],
          ['23:05', 'Džoni izlazi (zapalio cigaretu)'],
          ['23:11', 'Džoni ulazi'],
          ['23:43', 'Argir i Čika Raša izlaze'],
          ['23:55', 'Argir i Čika Raša ulaze'],
          ['00:30', 'Kuriđa ulazi'],
        ],
        note: 'Niko drugi nije izlazio ni ulazio.',
        f: [['alibi', ['mile'], ['O2', 'O3', 'O4']], ['alibi', ['argir', 'rasa'], ['O3']], ['refute', 'dzoni']],
      },
      { round: 3, ...GRUPA },
    ],
  },
  culpritScreen: {
    what: [
      'Čuo si kad je Kuriđa oko devet „šapnuo” Bukvi da ne dira bombonjeru u podrumu. Ceo kafić je čuo. Ali samo si ti skapirao da tu nisu bombone.',
      'Oko 23:44, kad je Argir izašao da puši sa Čika Rašom, a Bukva se zaneo snimanjem story-ja, skinuo si ključ sa kukice iza šanka.',
      'U 23:46 si sišao, zgrabio bombonjeru, robu strpao u unutrašnji džep jakne, a kutiju zgužvao u drugi džep. U 23:50 si se vratio, ključ okačio na kukicu i seo kao da ništa nije bilo.',
      'Roba je sada u tvom gepeku.',
    ],
    tips: [
      'Tvoja zvanična priča (to si rekao Kuriđi): „Od 23:15 do ponoći igrao sam pikado sa Argirom, bez prekida.” To je laž i neko verovatno ima dokaz protiv nje. Ako te pritisnu, „seti se” da si bio u WC-u — ali u podrum nikako.',
      'Gurni sumnju na Lazara: Čika Raša ga je video kako ide ka hodniku sa kesom. Gurni je i na Mileta: on je Kuriđi pisao o „kilu robe”.',
      'Najopasniji po tebe su istorija pikado aparata i kamera na ulazu. Ti ih nemaš. Ne pominji ih.',
      'Svoje dokaze možeš da prećutiš ili da ih „malo drugačije pročitaš”. Ali ako te uhvate u laži, gotov si.',
      'Pobeđuješ ako na glasanju većina NE izabere tebe.',
    ],
  },
  solution: [
    'Senzor pokazuje četiri silaska u podrum dok Kuriđe nije bilo.',
    'Bukvina slika u 23:20:27 (slikana sa vrata, u izlasku) pokazuje da je bombonjera još tu. Lazareva slika u 00:12:09, pet sekundi posle otvaranja vrata, pokazuje da je više nema. Znači krađa je bila u silasku 23:46–23:50.',
    'U tom trenutku: Argir i Čika Raša su napolju (kamera), Lazar naplaćuje sto 4 na kasi (23:48), Bukva snima story za šankom (23:47), a Mile je kod Žike na drugom kraju grada (aplikacija). Ostaje Džoni.',
    'Džonijeva priča da je bez prekida igrao pikado sa Argirom pada: aparat pokazuje pauzu od 23:43 do 23:56, a kamera pokazuje da je Argir tada bio napolju.',
    'Lažni tragovi: Lazar sa kesom (išao je da menja bure, posle krađe) i Miletov „kilo robe” (kilo pržene kafe iz Trsta, koju Kuriđa krije od ženinog brata).',
  ],
};

// ---------------------------------------------------------------------------
// Varijanta: ARGIR
// ---------------------------------------------------------------------------

const V_ARGIR = {
  culprit: 'argir',
  theft: 'O2',
  packets: {
    argir: [
      { round: 1, ...PLAN },
      {
        round: 1, id: 'a-rasa', type: 'izjava', who: 'rasa', title: 'Izjava – Čika Raša',
        text: [
          'Igrao sam pikado sa Džonijem, oko pola dvanaest. Dobio sam ga, nek’ kaže on šta hoće.',
          'Posle je Džoni stalno išao ka hodniku. Stalno! Ko zna gde.',
          'A i Lazar je trčkarao dole-gore ko lift.',
          'Ja da sam Kuriđa, pretresao bih Džonija. Pa Lazara. Pa opet Džonija.',
        ],
        f: [['herring']],
      },
      {
        round: 2, id: 'a-kasa', type: 'kasa',
        title: 'Izvod iz kase', subtitle: 'Presek 23:00 – 23:30',
        rows: [
          ['23:08:31', 'Bukva', 'Šank – 2 piva'],
          ['23:14:02', 'Lazar', 'Sto 5 – 3 kafe'],
          ['23:19:45', 'Lazar', 'Sto 2 – naplata 2.900 din'],
          ['23:20:05', 'Bukva', 'STORNO – pogrešno otkucan špricer'],
          ['23:27:18', 'Bukva', 'Šank – rakija'],
        ],
        note: 'Kasa stoji na šanku. Svako se prijavljuje svojom karticom, lično, na samoj kasi.',
        f: [['alibi', ['lazar', 'bukva'], ['O2']]],
      },
      { round: 2, ...MILE_VIBER },
      {
        round: 3, id: 'a-bukva-izjava', type: 'izjava', who: 'bukva', title: 'Izjava – Bukva',
        text: [
          'Celo veče sam bio za šankom. Jednom sam sišao u podrum, oko 23:46, po led iz zamrzivača, i šefu poslao sliku.',
          'Storno u 23:20? Pa da, otkucao sam špricer umesto šprica. Dobro, isto je.',
          'Bombonjera? Šef mi je rekao da je ne diram. Nisam je ni gledao. Mnogo.',
        ],
      },
      { round: 3, ...KURIDJA_BUKVA },
    ],
    dzoni: [
      { round: 1, ...SENZOR },
      {
        round: 1, id: 'a-lazar-izjava', type: 'izjava', who: 'lazar', title: 'Izjava – Lazar',
        text: [
          'U 22:52 smo Mile i ja sneli gajbe u podrum. Mile je slikao za svoju aplikaciju, kao i uvek.',
          'U 23:19 sam naplaćivao sto 2.',
          'Oko ponoći sam menjao bure.',
          'Džoni je igrao pikado sa Čika Rašom – to se čulo do Zemuna.',
        ],
      },
      {
        round: 2, id: 'a-mile-app', type: 'log', style: 'app',
        title: 'Aplikacija „BrzaTura” – Mile',
        subtitle: 'Istorija isporuka · GPS praćenje uključeno celu smenu',
        rows: [
          ['22:42', 'Dolazak: kafić Galerija (4 gajbe piva, 2 gajbe soka)'],
          ['22:55:37', 'Foto-potvrda isporuke (slikano sa vrata podruma)'],
          ['22:57', 'Isporuka potvrđena – primio: Lazar'],
          ['23:12', 'Dolazak: Kafana „Kod Žike”, drugi kraj grada'],
          ['23:58', 'Isporuka potvrđena – primio: Žika'],
        ],
        photo: 'Foto-potvrda 22:55:37: nove gajbe složene uz zid podruma. U desnom ćošku, na gornjoj gajbi piva – kutija bombonjere, NE DIRAJ – KURIĐA.',
        f: [['after', 'O1'], ['alibi', ['mile'], ['O2', 'O3']]],
      },
      { round: 2, ...GRUPA },
      {
        round: 3, id: 'a-kamera', type: 'log', style: 'kamera',
        title: 'Kamera – glavni ulaz', subtitle: 'Snimak 22:30 – 00:45 · svi izlasci i ulasci',
        rows: [
          ['22:40', 'Kuriđa izlazi'],
          ['22:42', 'Mile ulazi (nosi gajbe)'],
          ['22:58', 'Mile izlazi'],
          ['23:24', 'Argir izlazi – jakna prebačena preko ruke, iako je napolju −2 °C'],
          ['23:31', 'Argir ulazi – bez jakne'],
          ['00:09', 'Džoni i Čika Raša izlaze'],
          ['00:19', 'Džoni i Čika Raša ulaze'],
          ['00:30', 'Kuriđa ulazi'],
        ],
        note: 'Niko drugi nije izlazio ni ulazio.',
        f: [['alibi', ['mile'], ['O2', 'O3', 'O4']], ['alibi', ['dzoni', 'rasa'], ['O4']], ['refute', 'argir']],
      },
      { round: 3, ...RACUN },
    ],
    lazar: [
      {
        round: 1, id: 'a-argir-izjava', type: 'izjava', who: 'argir', title: 'Izjava – Argir',
        text: [
          'Igrao sam malo pikado, pa sam oko 23:15 izašao napolje da zapalim i bio napolju do pola dvanaest. Pitajte koga hoćete.',
          'U podrum nisam silazio, ne znam ni kako izgleda.',
          'Posle sam sedeo za stolom. Ništa nisam video, ništa nisam čuo.',
        ],
        f: [['claim', 'argir']],
      },
      { round: 1, ...KURIDJA_SPISAK },
      {
        round: 2, id: 'a-pikado', type: 'log', style: 'pikado',
        title: 'Pikado aparat – istorija partija', subtitle: 'Odštampano sa aparata',
        rows: [
          ['23:10 – 23:40', 'Džoni vs Čika Raša (501) – pobednik: Čika Raša'],
          ['23:52 – 00:05', 'Argir vs Džoni (Cricket) – pobednik: Džoni'],
        ],
        note: 'Aparat beleži svako bacanje i ime igrača na potezu. Partija ne može da teče bez oba igrača.',
        f: [['alibi', ['dzoni', 'rasa'], ['O2']]],
      },
      { round: 2, ...MENI },
      {
        round: 3, id: 'a-bukva-viber', type: 'viber',
        title: 'Viber: Bukva → Kuriđa', subtitle: 'Screenshot sa Kuriđinog telefona',
        owner: 'Kuriđa', contact: 'Bukva 🍸',
        msgs: [
          { from: 'Bukva', t: '23:46:26', text: 'Šefe silazim po led, nestalo gore. Ima li još dole u zamrzivaču? 🧊', photo: 'Slikano sa vrata podruma, čim su se otvorila: levo zamrzivač, dole burad, a u desnom ćošku gajbe piva – gornja gajba je prazna, na njoj nema ničega.' },
          { from: 'Bukva', t: '23:50:01', text: 'Našao, poslednja kesa' },
          { from: 'Kuriđa', t: '00:33', text: 'Naruči.' },
        ],
        f: [['before', 'O3']],
      },
      { round: 3, ...CEDULJA },
    ],
  },
  culpritScreen: {
    what: [
      'Čuo si kad je Kuriđa „šapnuo” Bukvi da ne dira bombonjeru u podrumu. Pola kafića je čulo, ali ti tačno znaš šta Kuriđa krije.',
      'U 23:18, dok je Bukva stornirao špricer, a Lazar naplaćivao sto 2, skinuo si ključ sa kukice. Za minut i po si sišao, zgrabio bombonjeru, gurnuo je pod jaknu i vratio se.',
      'U 23:24 izašao si „da zapališ” sa jaknom preko ruke, ostavio jaknu sa robom u kolima i vratio se bez nje.',
    ],
    tips: [
      'Tvoja zvanična priča (to si rekao Kuriđi): „Oko 23:15 izašao sam napolje da zapalim i bio napolju do pola dvanaest.” To je laž. Ako te pritisnu: „Ko gleda na sat, možda sam izašao malo kasnije, bio sam u WC-u pre toga.”',
      'Gurni sumnju na Džonija (Čika Raša kaže da je stalno išao ka hodniku) i na Mileta (pisao je Kuriđi o „kilu robe”).',
      'Najopasniji po tebe su kamera na ulazu, Miletova foto-potvrda iz aplikacije i Bukvina slika podruma. Ti ih nemaš. Ne pominji ih.',
      'Svoje dokaze možeš da prećutiš ili da ih „malo drugačije pročitaš”. Ali ako te uhvate u laži, gotov si.',
      'Pobeđuješ ako na glasanju većina NE izabere tebe.',
    ],
  },
  solution: [
    'Senzor pokazuje četiri silaska u podrum dok Kuriđe nije bilo.',
    'Miletova foto-potvrda u 22:55:37 (sa vrata, četiri sekunde pre nego što su se zatvorila) pokazuje bombonjeru na mestu. Bukvina slika u 23:46:26, šest sekundi posle otvaranja vrata, pokazuje da je više nema. Znači krađa je bila u kratkom silasku 23:19–23:20.',
    'U tom trenutku: Lazar naplaćuje sto 2 na kasi (23:19:45), Bukva stornira špricer (23:20:05), Džoni i Čika Raša igraju pikado (23:10–23:40), a Mile je već kod Žike (aplikacija, kamera). Ostaje Argir.',
    'Argirova priča da je od 23:15 bio napolju pada: kamera ga beleži kako izlazi tek u 23:24, sa jaknom preko ruke na −2 °C, i vraća se bez jakne.',
    'Lažni tragovi: Džoni „stalno ka hodniku” (išao je u WC, Čika Raša broji pogrešno) i Miletov „kilo robe” (kilo pržene kafe iz Trsta, koju Kuriđa krije od ženinog brata).',
  ],
};

// ---------------------------------------------------------------------------
// Varijanta: LAZAR
// ---------------------------------------------------------------------------

const V_LAZAR = {
  culprit: 'lazar',
  theft: 'O4',
  packets: {
    lazar: [
      { round: 1, ...PLAN },
      { round: 1, ...KURIDJA_BUKVA },
      {
        round: 2, id: 'l-kasa', type: 'kasa',
        title: 'Izvod iz kase', subtitle: 'Presek 00:00 – 00:30',
        rows: [
          ['00:03:12', 'Bukva', 'Šank – 2 rakije'],
          ['00:09:40', 'Bukva', 'Sto 1 – naplata'],
          ['00:14:10', 'Bukva', 'Šank – 3 piva'],
          ['00:21:33', 'Bukva', 'Sto 6 – kafa'],
          ['00:25:02', 'Lazar', 'Sto 5 – naplata 5.100 din'],
        ],
        note: 'Kasa stoji na šanku. Svako se prijavljuje svojom karticom, lično, na samoj kasi.',
        f: [['alibi', ['bukva'], ['O4']]],
      },
      { round: 2, ...MILE_VIBER },
      {
        round: 3, id: 'l-kamera', type: 'log', style: 'kamera',
        title: 'Kamera – glavni ulaz', subtitle: 'Snimak 22:30 – 00:45 · svi izlasci i ulasci',
        rows: [
          ['22:40', 'Kuriđa izlazi'],
          ['22:42', 'Mile ulazi (nosi gajbe)'],
          ['22:58', 'Mile izlazi'],
          ['23:30', 'Argir i Čika Raša izlaze'],
          ['23:38', 'Argir i Čika Raša ulaze'],
          ['00:08', 'Džoni izlazi (priča telefonom, nešto drži pod jaknom)'],
          ['00:20', 'Džoni ulazi'],
          ['00:30', 'Kuriđa ulazi'],
        ],
        note: 'Niko drugi nije izlazio ni ulazio.',
        f: [['alibi', ['mile'], ['O2', 'O3', 'O4']], ['alibi', ['dzoni'], ['O4']]],
      },
      { round: 3, ...RACUN },
    ],
    dzoni: [
      { round: 1, ...SENZOR },
      {
        round: 1, id: 'l-rasa', type: 'izjava', who: 'rasa', title: 'Izjava – Čika Raša',
        text: [
          'Oko ponoći video sam Džonija kako se šunja ka vratima sa nečim pod jaknom! Ja ništa ne tvrdim. Ali ja bih ga pretresao.',
          'Posle ponoći igrao sam pikado sa Argirom i razbio ga. Kao Jugoslavija Brazil ’74. Dobro, tad smo igrali nerešeno, ali ovo sam ga razbio.',
        ],
        f: [['herring']],
      },
      {
        round: 2, id: 'l-bukva-viber', type: 'viber',
        title: 'Viber: Bukva → Kuriđa', subtitle: 'Screenshot sa Kuriđinog telefona',
        owner: 'Kuriđa', contact: 'Bukva 🍸',
        msgs: [
          { from: 'Bukva', t: '23:50:08', text: 'Šefe nestalo leda, uzeo sam poslednju kesu iz zamrzivača 🧊 da naručim?', photo: 'Slikano sa vrata podruma, u izlasku: kesa leda u ruci. U desnom ćošku, na gornjoj gajbi piva – kutija bombonjere sa natpisom NE DIRAJ – KURIĐA.' },
          { from: 'Kuriđa', t: '00:33', text: 'Naruči.' },
        ],
        f: [['after', 'O3']],
      },
      { round: 2, ...GRUPA },
      {
        round: 3, id: 'l-tocionik', type: 'log', style: 'tocionik',
        title: 'Točionik – servisni log', subtitle: 'Sistem za točenje piva · slavina 1',
        rows: [
          ['20:02:15', 'Novo bure priključeno, protok OK'],
          ['23:58:40', 'UPOZORENJE: bure pri kraju (8%)'],
          ['00:12:31', 'Protok prekinut – zamena bureta'],
          ['00:16:02', 'Novo bure priključeno, protok OK'],
        ],
        note: 'Burad stoje u podrumu i menjaju se isključivo dole, kod stepenica.',
        f: [['refute', 'lazar']],
      },
      { round: 3, ...KURIDJA_SPISAK },
    ],
    argir: [
      {
        round: 1, id: 'l-lazar-izjava', type: 'izjava', who: 'lazar', title: 'Izjava – Lazar',
        text: [
          'Bure sam promenio oko 23:47. To mi je bio jedini silazak u podrum celo veče, ako ne računamo gajbe sa Miletom u 22:52.',
          'Posle ponoći bio sam za šankom i brojao bakšiš. Pitajte Bukvu.',
          'A Mile? Mile je sumnjiv. Stalno priča o nekoj „robi”.',
        ],
        f: [['claim', 'lazar']],
      },
      {
        round: 1, id: 'l-bukva-izjava', type: 'izjava', who: 'bukva', title: 'Izjava – Bukva',
        text: [
          'U 23:46 sišao sam po led i šefu poslao sliku.',
          'Posle ponoći kucao sam za šankom kao lud. Lazara nisam video neko vreme, mislio sam da je u WC-u.',
          'Bombonjera? Ne znam ništa. Znam samo da je ne diram.',
        ],
      },
      {
        round: 2, id: 'l-pikado', type: 'log', style: 'pikado',
        title: 'Pikado aparat – istorija partija', subtitle: 'Odštampano sa aparata',
        rows: [
          ['23:05 – 23:25', 'Džoni vs Argir (501) – pobednik: Džoni'],
          ['00:02 – 00:24', 'Argir vs Čika Raša (Cricket) – pobednik: Čika Raša'],
        ],
        note: 'Aparat beleži svako bacanje i ime igrača na potezu. Partija ne može da teče bez oba igrača.',
        f: [['alibi', ['dzoni', 'argir'], ['O2']], ['alibi', ['argir', 'rasa'], ['O4']]],
      },
      {
        round: 2, id: 'l-mile-app', type: 'log', style: 'app',
        title: 'Aplikacija „BrzaTura” – Mile',
        subtitle: 'Istorija isporuka · GPS praćenje uključeno celu smenu',
        rows: [
          ['22:42', 'Dolazak: kafić Galerija (4 gajbe piva, 2 gajbe soka)'],
          ['22:57', 'Isporuka potvrđena – primio: Lazar'],
          ['23:12', 'Dolazak: Kafana „Kod Žike”, drugi kraj grada'],
          ['23:58', 'Isporuka potvrđena – primio: Žika'],
        ],
        f: [['alibi', ['mile'], ['O2', 'O3']]],
      },
      { round: 3, ...MENI },
      { round: 3, ...CEDULJA },
    ],
  },
  culpritScreen: {
    what: [
      'Radiš ovde. Čuo si kad je Kuriđa „šapnuo” Bukvi da ne dira bombonjeru u podrumu. I ti znaš da Kuriđa ne jede bombone.',
      'Posle ponoći pivo je krenulo da štuca. U 00:12 si sišao da promeniš bure – i stvarno si ga promenio. Ali usput si iz ćoška uzeo bombonjeru i strpao robu u kesu za smeće.',
      'Kesu si ostavio u kanti iza šanka. Niko ne kopa po smeću. Sem tebe, posle smene.',
    ],
    tips: [
      'Tvoja zvanična priča (to si rekao Kuriđi): „Bure sam promenio oko 23:47, to mi je bio jedini silazak. Posle ponoći sam bio za šankom.” To je laž. Ako te pritisnu: „Možda sam pobrkao sate, bila je gužva.”',
      'Gurni sumnju na Džonija (Čika Raša ga je video kako izlazi „sa nečim pod jaknom”) i na Mileta (pisao je Kuriđi o „kilu robe”).',
      'Najopasniji po tebe su log točionika i Bukvina slika podruma. Ti ih nemaš. Ne pominji ih.',
      'Svoje dokaze možeš da prećutiš ili da ih „malo drugačije pročitaš”. Ali ako te uhvate u laži, gotov si.',
      'Pobeđuješ ako na glasanju većina NE izabere tebe.',
    ],
  },
  solution: [
    'Senzor pokazuje četiri silaska u podrum dok Kuriđe nije bilo.',
    'Bukvina slika u 23:50:08 (sa vrata, u izlasku, četiri sekunde pre zatvaranja) pokazuje bombonjeru na mestu. Posle toga je bio samo jedan silazak pre Kuriđe: 00:12–00:16. Tada je nestala.',
    'U tom trenutku: Bukva kuca na kasi (00:14:10), Džoni je napolju (kamera 00:08–00:20), Argir i Čika Raša igraju pikado (00:02–00:24), a Mile je otišao u 22:58 i nije se vraćao (kamera). Ostaje Lazar.',
    'Lazareva priča da je bure menjao u 23:47 pada: točionik beleži zamenu bureta tek u 00:12–00:16, a u 23:47 je dole bio Bukva (njegova slika). Bure se menja samo u podrumu.',
    'Lažni tragovi: Džoni „sa nečim pod jaknom” (telefon i cigarete; bio je napolju tačno u vreme krađe) i Miletov „kilo robe” (kilo pržene kafe iz Trsta, koju Kuriđa krije od ženinog brata).',
  ],
};

// ---------------------------------------------------------------------------
// Varijanta: BUKVA (svi igrači su nevini)
// ---------------------------------------------------------------------------

const V_BUKVA = {
  culprit: 'bukva',
  theft: 'O1',
  packets: {
    dzoni: [
      { round: 1, ...SENZOR },
      { round: 1, ...GRUPA },
      {
        round: 2, id: 'b-pikado', type: 'log', style: 'pikado',
        title: 'Pikado aparat – istorija partija', subtitle: 'Odštampano sa aparata',
        rows: [
          ['22:45 – 23:05', 'Argir vs Čika Raša (501) – pobednik: Argir'],
          ['23:40 – 00:10', 'Džoni vs Argir (Cricket) – pobednik: Džoni'],
        ],
        note: 'Aparat beleži svako bacanje i ime igrača na potezu. Partija ne može da teče bez oba igrača.',
        f: [['alibi', ['argir', 'rasa'], ['O1']], ['alibi', ['dzoni', 'argir'], ['O3']]],
      },
      {
        round: 2, id: 'b-kasa', type: 'kasa',
        title: 'Izvod iz kase', subtitle: 'Presek 22:40 – 23:05',
        rows: [
          ['22:44:20', 'Bukva', 'Šank – 2 piva'],
          ['22:47:05', 'Bukva', 'Šank – 2 koka-kole'],
          ['22:58:51', 'Bukva', 'Sto 3 – 2 vinjaka'],
          ['23:02:13', 'Lazar', 'Sto 5 – naplata 1.850 din'],
        ],
        note: 'Kasa stoji na šanku. Svako se prijavljuje svojom karticom, lično, na samoj kasi.',
      },
      {
        round: 3, id: 'b-lazar-viber', type: 'viber',
        title: 'Viber: Lazar → Kuriđa', subtitle: 'Screenshot sa Kuriđinog telefona',
        owner: 'Kuriđa', contact: 'Lazar Konobar',
        msgs: [
          { from: 'Lazar', t: '23:19:07', text: 'Šefe nosim dole Miletove gajbe, gde da ih složim? Slikam ti', photo: 'Slikano sa vrata podruma, čim su se otvorila: dole burad, levo zamrzivač, a u desnom ćošku gajbe piva – gornja gajba je prazna, na njoj nema ničega.' },
          { from: 'Kuriđa', t: '00:32', text: 'Bilo gde sine. Bravo.' },
        ],
        f: [['before', 'O2']],
      },
      { round: 3, ...MILE_VIBER },
    ],
    argir: [
      { round: 1, ...PLAN },
      {
        round: 1, id: 'b-bukva-izjava', type: 'izjava', who: 'bukva', title: 'Izjava – Bukva',
        text: [
          'Ja od šanka nisam mrdnuo celo veče. Ni u podrum, ni nigde. Šank je moja tvrđava.',
          'Gajbe od Mileta je nosio Lazar. Ja ne nosim gajbe, imam leđa.',
          'Bombonjera? Kakva bombonjera? Prvi put čujem.',
        ],
        f: [['claim', 'bukva']],
      },
      {
        round: 2, id: 'b-rasa', type: 'izjava', who: 'rasa', title: 'Izjava – Čika Raša',
        text: [
          'Oko 22:50 video sam Džonija kako ide ka hodniku. Ka podrumu! Crna majica, siguran sam ko u Mundijal ’74.',
          'Ja sam tad igrao pikado sa Argirom. Pustio sam ga da pobedi, mlad je.',
          'Ali ja sve vidim. Imam oči ko soko.',
        ],
        f: [['herring']],
      },
      { round: 2, ...RACUN },
      {
        round: 3, id: 'b-kamera', type: 'log', style: 'kamera',
        title: 'Kamera – glavni ulaz', subtitle: 'Snimak 22:30 – 00:45 · svi izlasci i ulasci',
        rows: [
          ['22:40', 'Kuriđa izlazi'],
          ['22:42', 'Mile ulazi (nosi gajbe)'],
          ['22:48', 'Džoni izlazi (zapalio cigaretu)'],
          ['22:58', 'Mile izlazi'],
          ['23:00', 'Džoni ulazi'],
          ['23:35', 'Argir i Čika Raša izlaze'],
          ['23:41', 'Argir i Čika Raša ulaze'],
          ['00:30', 'Kuriđa ulazi'],
        ],
        note: 'Niko drugi nije izlazio ni ulazio.',
        f: [['alibi', ['dzoni'], ['O1']], ['alibi', ['mile'], ['O2', 'O3', 'O4']]],
      },
      { round: 3, ...KURIDJA_BUKVA },
    ],
    lazar: [
      {
        round: 1, id: 'b-lazar-izjava', type: 'izjava', who: 'lazar', title: 'Izjava – Lazar',
        text: [
          'Mile je ostavio gajbe ispred šanka, potpisao sam mu u 22:54.',
          'Sneo sam ih tek u 23:19, kad je malo popustila gužva, i šefu poslao sliku.',
          'Posle ponoći sam menjao bure. Inače sam trčao između stolova.',
        ],
      },
      { round: 1, ...KURIDJA_SPISAK },
      {
        round: 2, id: 'b-mile-app', type: 'log', style: 'app',
        title: 'Aplikacija „BrzaTura” – Mile',
        subtitle: 'Istorija isporuka · GPS praćenje uključeno celu smenu',
        rows: [
          ['22:42', 'Dolazak: kafić Galerija (4 gajbe piva, 2 gajbe soka)'],
          ['22:54:10', 'Foto-potvrda: gajbe ostavljene ispred šanka'],
          ['22:54:30', 'Potpis primaoca na ekranu Miletovog telefona: Lazar'],
          ['23:12', 'Dolazak: Kafana „Kod Žike”, drugi kraj grada'],
          ['23:58', 'Isporuka potvrđena – primio: Žika'],
        ],
        photo: 'Foto-potvrda 22:54:10: gajbe naslagane ispred šanka. U kadru Lazar, potpisuje se prstom na Miletovom telefonu.',
        f: [['alibi', ['mile', 'lazar'], ['O1']], ['alibi', ['mile'], ['O2', 'O3']]],
      },
      { round: 2, ...MENI },
      {
        round: 3, id: 'b-bukva-insta', type: 'insta',
        title: 'Instagram story – Bukva',
        user: 'bukva.galerija', time: '22:53',
        photo: 'Selfi u podrumu: Bukva u crnoj majici između gajbi piva, palac gore. Iza njega ugao sa gajbama, pomalo mutno.',
        caption: 'radni petak 💪 #podrum #galerija',
        f: [['refute', 'bukva']],
      },
      { round: 3, ...CEDULJA },
    ],
  },
  culpritScreen: null,
  solution: [
    'Senzor pokazuje četiri silaska u podrum dok Kuriđe nije bilo. Kuriđa je bombonjeru video u 22:30.',
    'Lazareva slika u 23:19:07, pet sekundi posle otvaranja vrata, pokazuje da bombonjere više nema. Znači krađa je bila u prvom silasku, 22:52–22:55.',
    'U tom trenutku: Džoni je napolju (kamera 22:48–23:00), Argir i Čika Raša igraju pikado (22:45–23:05), a Lazar se potpisuje na Miletovom telefonu ispred šanka (22:54). Ostaje Bukva.',
    'Bukvina priča da „nije mrdnuo od šanka” pada: u 22:53 objavio je story – selfi iz podruma. A „prvi put čuje” za bombonjeru, iako mu je Kuriđa baš njemu šapnuo.',
    'Lažni tragovi: Čika Raša koji je „video Džonija” (video je nekog u crnoj majici – Bukvu), i Miletov „kilo robe” (kilo pržene kafe iz Trsta, koju Kuriđa krije od ženinog brata).',
    'Svi vi ste bili nevini. Bukva je u međuvremenu „otišao na more”. U decembru.',
  ],
};

export const VARIANTS = {
  dzoni: V_DZONI,
  argir: V_ARGIR,
  lazar: V_LAZAR,
  bukva: V_BUKVA,
};
