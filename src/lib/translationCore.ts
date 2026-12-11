import type { TranslationMode } from '../types';

export type DetectedLanguage =
  | 'devanagari'
  | 'mixed_dev_latin'
  | 'english'
  | 'hinglish'
  | 'mixed_hinglish_english';

const DEVANAGARI_RE = /[\u0900-\u097F]/;
const DEVANAGARI_GLOBAL_RE = /[\u0900-\u097F]/g;
const LATIN_GLOBAL_RE = /[a-zA-Z]/g;
const HAS_LETTER_RE = /[a-zA-Z\u0900-\u097F]/;

const SPECIAL_SPAN_RE =
  /(https?:\/\/[^\s]+|www\.[^\s]+|[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}|@[a-zA-Z0-9_.-]+)/g;

// Unambiguously Roman Hindi / Hinglish words & Indian texting shorthand.
// Deliberately EXCLUDES common English words like: to, me, do, so, no, is, in, ha, ho,
// par, din, sun, log, hum, mat, man, sir, bad, bus, bar, gun, pan, pat, pal, bin, hi, are, per.
const STRONG_HINGLISH_WORDS = new Set([
  // Pronouns & possessives
  'aap', 'aapka', 'aapki', 'aapke', 'aapko', 'aapse', 'aapne', 'apka', 'apki', 'apke', 'apko',
  'apna', 'apni', 'apne', 'hamara', 'hamari', 'hamare', 'humara', 'humari', 'humare', 'humko', 'hamko',
  'humne', 'hamne', 'humse', 'hamse', 'humein', 'hume', 'hmein', 'hme', 'inka', 'inki', 'inke', 'inko',
  'inhone', 'iska', 'iski', 'iske', 'isko', 'isne', 'isse', 'jinka', 'jinki', 'jinke', 'jiska', 'jiski',
  'jiske', 'jisko', 'jisne', 'khud', 'kisi', 'kisika', 'kisiki', 'kisiko', 'kisine', 'kiska', 'kiski',
  'kiske', 'kisko', 'kisne', 'koi', 'mai', 'mein', 'maine', 'mera', 'meri', 'mere', 'mujhe', 'mujhko',
  'mujhse', 'mjhe', 'mje', 'tera', 'teri', 'tere', 'tujhe', 'tujhko', 'tujhse', 'tune', 'tum', 'tumhara',
  'tumhari', 'tumhare', 'tumhe', 'tumhein', 'tumko', 'tumne', 'tumse', 'tm', 'tmhe', 'tmhara', 'tmhari',
  'unka', 'unki', 'unke', 'unko', 'unhone', 'unse', 'uska', 'uski', 'uske', 'usko', 'usne', 'usse',
  'woh', 'wo', 'yeh', 'ye', 'yahi', 'wahi', 'vahi',

  // Question & connector words
  'kya', 'kyon', 'kyu', 'kyun', 'kyunki', 'kyuki', 'kuki', 'qki', 'kaise', 'kaisa', 'kaisi', 'kese',
  'kesa', 'kesi', 'kahan', 'kaha', 'kahaa', 'kidhar', 'kab', 'kb', 'kabhi', 'kbhi', 'kabtak', 'kaun',
  'kon', 'koun', 'kitna', 'kitni', 'kitne', 'kitni', 'jitna', 'jitni', 'jitne', 'konsa', 'konsi', 'konse',
  'kaunsa', 'kaunsi', 'kaunse', 'agar', 'agr', 'aur', 'lekin', 'lkin', 'magar', 'mgr', 'parantu',
  'isliye', 'isiliye', 'islie', 'islye', 'warna', 'varna', 'taki', 'taaki', 'toh', 'bhi', 'fir', 'phir',
  'phr', 'firbhi', 'jab', 'jb', 'tab', 'tb', 'jabki', 'jahan', 'jaha', 'yahan', 'yaha', 'yahaa', 'wahan',
  'waha', 'wahaa', 'vahan', 'vaha', 'idhar', 'udhar', 'aisa', 'aisi', 'aise', 'esa', 'esi', 'ese',
  'waisa', 'waisi', 'waise', 'vaisa', 'vaisi', 'vaise', 'jaisa', 'jaisi', 'jaise', 'jese', 'kahin', 'kahi',
  'bilkul', 'blkul', 'zaroor', 'jaroor', 'zarur', 'jarur', 'zaruri', 'zaroori', 'jaruri', 'jaroori',
  'shayad', 'sayad', 'shyd', 'pakka', 'paka', 'sirf', 'bas', 'bss', 'ekdum', 'ekdam', 'hamesha', 'hmesha',
  'aksar', 'waise', 'matlab', 'mtlb', 'yani', 'yaani', 'jaiseki', 'kyaki',

  // Core verbs, auxiliaries & SMS contractions
  'hai', 'hain', 'hoon', 'hu', 'hun', 'hua', 'hui', 'hue', 'huwa', 'huwi', 'huwe', 'hoga', 'hogi',
  'honge', 'hote', 'hota', 'hoti', 'hona', 'hone', 'hoke', 'tha', 'thi', 'the', 'thee', 'raha', 'rahi',
  'rahe', 'rha', 'rhi', 'rhe', 'rahna', 'rehna', 'raho', 'reho', 'rahta', 'rahti', 'rahte', 'rehta',
  'rehti', 'rehte', 'nahi', 'nahin', 'nhi', 'nai', 'naa', 'haan', 'haa', 'hn', 'hanji', 'haanji',
  'aajao', 'aaja', 'aana', 'aao', 'aata', 'aati', 'aate', 'aaya', 'aayi', 'aaye', 'aayege', 'aayenge',
  'aayega', 'aayegi', 'aaunga', 'aaungi', 'aaoge', 'jaana', 'jana', 'jao', 'jaao', 'jaa', 'jaata', 'jaati',
  'jaate', 'jata', 'jati', 'jate', 'jaunga', 'jaungi', 'jaoge', 'jaega', 'jayega', 'jayegi', 'jayenge',
  'gaya', 'gayi', 'gaye', 'gya', 'gyi', 'gye', 'gai', 'gae', 'karna', 'krna', 'karo', 'kro', 'kare',
  'karein', 'karenge', 'karega', 'karegi', 'karunga', 'karungi', 'karoge', 'karta', 'karti', 'karte',
  'krta', 'krti', 'krte', 'karwa', 'karwana', 'karlo', 'krlo', 'karle', 'krle', 'karke', 'krke',
  'karne', 'krne', 'kardiya', 'krdiya', 'krdia', 'kiya', 'kiye', 'ki', 'kkrh', 'kkh',
  'dena', 'deta', 'deti', 'dete', 'dunga', 'dungi', 'dega', 'degi', 'denge', 'diya', 'diye', 'diyi', 'dedo',
  'dedena', 'deke', 'lena', 'leta', 'leti', 'lete', 'lunga', 'lungi', 'lega', 'legi', 'lenge', 'liya',
  'liye', 'lie', 'lelo', 'lelena', 'leke', 'laana', 'lana', 'laao', 'lao', 'laya', 'layi', 'laye',
  'bata', 'bta', 'batao', 'btao', 'batana', 'btana', 'bataya', 'btaya', 'batayi', 'bataye', 'bataiye',
  'bataunga', 'bataungi', 'batado', 'btado', 'batau', 'bataun',
  'bol', 'bolo', 'bolna', 'bolta', 'bolti', 'bolte', 'bola', 'boli', 'bole', 'bolunga', 'bolungi', 'boliye',
  'bhej', 'bhejo', 'bhejna', 'bheja', 'bheji', 'bheje', 'bhejdo', 'bhejdena', 'bhejunga', 'bhejungi',
  'dekh', 'dekho', 'dekhna', 'dekhta', 'dekhti', 'dekhte', 'dekha', 'dekhi', 'dekhe', 'dekhlo', 'dekhna',
  'suno', 'sunna', 'sunta', 'sunti', 'sunte', 'suna', 'suni', 'sune', 'sunao', 'sunaya', 'sunlo',
  'likh', 'likho', 'likhna', 'likhta', 'likha', 'likhi', 'likhe', 'padh', 'padho', 'padhna', 'padha',
  'padhi', 'padhe', 'padhai', 'seekh', 'seekho', 'seekhna', 'sikha', 'sikhana',
  'samajh', 'samjho', 'samajhna', 'samjhana', 'samjha', 'samjhi', 'samjhe', 'samaj', 'smjh', 'smjha',
  'smjhi', 'smjhe', 'smjho', 'soch', 'socho', 'sochna', 'sochta', 'sochti', 'sochte', 'socha', 'sochi',
  'pata', 'pta', 'ptaa', 'maloom', 'malum', 'jaanta', 'jaanti', 'jaante', 'janta', 'janti', 'jante',
  'pehle', 'pahle', 'pehla', 'pehli', 'baad', 'baadme', 'puch', 'pooch', 'pucho', 'poocho', 'puchna',
  'poochna', 'pucha', 'poocha', 'puchi', 'poochi', 'puchte',
  'khana', 'khaana', 'khao', 'khaao', 'khata', 'khati', 'khate', 'khaya', 'khayi', 'khaye', 'khalia',
  'khaliya', 'khale', 'peena', 'pina', 'piyo', 'piya', 'piye', 'pile',
  'sona', 'sone', 'soja', 'sojao', 'sota', 'soti', 'sote', 'soya', 'soyi', 'soye', 'uth', 'utho', 'uthna',
  'utha', 'uthi', 'uthe', 'jaag', 'jaago', 'jaga', 'jagi', 'jage',
  'chal', 'chalo', 'chlo', 'chale', 'chalein', 'chalna', 'chalta', 'chalti', 'chalte', 'chalega', 'chala',
  'chali', 'nikal', 'niklo', 'nikalna', 'nikla', 'nikli', 'nikle', 'pahunch', 'pohoch', 'pauch', 'pahocha',
  'pahuncha', 'pahunchi', 'pahunche', 'ruk', 'ruko', 'rukna', 'ruka', 'ruki', 'ruke', 'thehar', 'thahar',
  'baith', 'baitho', 'baithna', 'baitha', 'baithi', 'baithe', 'beth', 'betho', 'khada', 'khadi', 'khade',
  'mil', 'milo', 'milna', 'milta', 'milti', 'milte', 'mila', 'mili', 'mile', 'milenge', 'milunga',
  'rakh', 'rakho', 'rakhna', 'rakha', 'rakhi', 'rakhe', 'rakhdo', 'rakhlo', 'chhod', 'chhodo', 'chhodna',
  'chhoda', 'chodo', 'chod', 'bhool', 'bhul', 'bhoolna', 'bhulna', 'bhoola', 'bhula', 'bhooli', 'bhule',
  'pakad', 'pakdo', 'pakda', 'bhaag', 'bhag', 'bhago', 'daud', 'gir', 'gira', 'giri', 'toot', 'tuta', 'tota',
  'lag', 'laga', 'lagi', 'lage', 'lagta', 'lagti', 'lagte', 'lagna', 'lagega', 'lagegi', 'lgenge', 'lgta',
  'lga', 'lgi', 'chahiye', 'chahie', 'chaiye', 'chahta', 'chahti', 'chahte', 'chaha',
  'sakna', 'sakta', 'sakti', 'sakte', 'skta', 'skti', 'skte', 'saka', 'saki', 'sake', 'chuka', 'chuki',
  'chuke', 'pada', 'padi', 'pade', 'padta', 'padti', 'padte', 'padega', 'padegi', 'pda', 'pdega',
  'hasna', 'haso', 'hasi', 'hansa', 'rona', 'roraha', 'roya', 'royi', 'khel', 'khelo', 'khelna', 'khela',
  'jeeta', 'jeete', 'haara', 'haare', 'bana', 'banao', 'banana', 'banaya', 'banayi', 'banaye', 'banega',
  'khareed', 'kharid', 'kharida', 'bech', 'becha', 'dhund', 'dhoond', 'dhoondh', 'dhoonda', 'bula', 'bulao',
  'bulaya', 'bulana', 'maan', 'mano', 'maano', 'maana', 'mana', 'manana', 'hat', 'hata', 'hatao', 'hta',
  'dal', 'daal', 'daalo', 'dalo', 'dala', 'daala', 'nikalo', 'nikala', 'khol', 'kholo', 'khola', 'bandh',
  'jalao', 'bujhao', 'dhona', 'nhana', 'nahana', 'nahaya', 'pehen', 'pehno', 'pehna', 'utaro',

  // Common nouns, adjectives, time, feelings, greetings & slang
  'aaj', 'aajkal', 'kal', 'parso', 'abhi', 'abi', 'subah', 'subha', 'savere', 'dopahar', 'dopeher',
  'shaam', 'sham', 'raat', 'raatko', 'waqt', 'wakt', 'samay', 'der', 'deri', 'jaldi', 'jldi', 'turant',
  'dheere', 'dhire', 'roz', 'roj', 'rozana', 'hafta', 'hafte', 'mahina', 'mahine', 'saal',
  'accha', 'achha', 'acha', 'acchi', 'achhi', 'achi', 'acche', 'achhe', 'ache', 'theek', 'thik', 'thk',
  'badiya', 'badhiya', 'bdhiya', 'bdiya', 'mast', 'mst', 'zabardast', 'jabardast', 'shandar', 'shaandar',
  'kamaal', 'kamal', 'gazab', 'gajab', 'sahi', 'galat', 'glt', 'kharab', 'khraab', 'bekar', 'bekaar',
  'bakwas', 'bakwaas', 'bura', 'buri', 'bure', 'behtar', 'behtareen', 'sundar', 'khoobsurat', 'pyaara',
  'pyara', 'pyari', 'pyaari', 'pyaar', 'pyar', 'ishq', 'mohabbat', 'dil', 'mann', 'dimaag', 'dimag',
  'bahut', 'bohot', 'boht', 'bahot', 'bht', 'zyada', 'jyada', 'jada', 'kam', 'thoda', 'thodi', 'thode',
  'thora', 'thori', 'poora', 'pura', 'puri', 'poori', 'pure', 'aadha', 'aadhi', 'sab', 'sb', 'sabkuch',
  'sabko', 'sabse', 'sabhi', 'kuch', 'kuchh', 'kch', 'kuchbhi', 'saara', 'sara', 'saari', 'sari', 'saare',
  'sare', 'doosra', 'dusra', 'dusri', 'dusre', 'aakhri', 'akhri', 'agla', 'agli', 'agle', 'pichla',
  'pichli', 'pichle', 'naya', 'nayi', 'naye', 'purana', 'purani', 'purane', 'bada', 'badi', 'bade',
  'chhota', 'chota', 'chhoti', 'choti', 'chhote', 'chote', 'lamba', 'lambi', 'lambe', 'mota', 'moti',
  'patla', 'patli', 'ooncha', 'uncha', 'neecha', 'nicha', 'upar', 'oopar', 'neeche', 'niche', 'andar',
  'bahar', 'baahar', 'aage', 'peeche', 'piche', 'paas', 'pas', 'door', 'dur', 'beech', 'bich', 'saamne',
  'samne', 'bagal', 'taraf', 'bina', 'siwa', 'siway', 'alawa', 'saath', 'sath', 'sathme', 'akele', 'akela',
  'akeli', 'mushkil', 'muskil', 'aasan', 'asan', 'mehenga', 'mehnga', 'sasta', 'sasti', 'taaza', 'taza',
  'garam', 'garm', 'thanda', 'thandi', 'meetha', 'mitha', 'teekha', 'tikha', 'namkeen', 'khatta',
  'khush', 'khushi', 'udaas', 'udas', 'dukhi', 'dukh', 'dard', 'gussa', 'gusa', 'naraz', 'naraaz', 'pareshan',
  'pareshaan', 'thak', 'thaka', 'thaki', 'thake', 'thakan', 'neend', 'nind', 'bhook', 'bhookh', 'bhooka',
  'bhukha', 'pyaas', 'pyas', 'pyaasa', 'tabiyat', 'tabiyet', 'bimar', 'beemar', 'bukhar', 'bukhaar',
  'pagal', 'pgal', 'paagal', 'deewana', 'mazak', 'mazaak', 'majak', 'maja', 'maza', 'mja', 'mza', 'mazedar',
  'majedar', 'sach', 'sacch', 'sachi', 'sacchi', 'jhooth', 'jhoot', 'jhuth', 'jhootha', 'jhoota', 'yaad',
  'yad', 'yaadein', 'sapna', 'sapne', 'bharosa', 'vishwas', 'umeed', 'ummeed', 'intezaar', 'intezar',
  'intzaar', 'koshish', 'madad', 'maaf', 'maafi', 'shukriya', 'sukriya', 'dhanyavaad', 'dhanyawad',
  'namaste', 'namaskar', 'pranam', 'alvida', 'swagat', 'badhai', 'mubarak', 'chinta', 'fikar', 'fikr',
  'tension', 'dikkat', 'dikat', 'pareshani', 'samasya', 'fayda', 'nuksan', 'nuksaan', 'kaaran', 'wajah',
  'vajah', 'sawaal', 'sawal', 'jawaab', 'jawab', 'khabar', 'khabrein', 'baat', 'baatein', 'baate', 'bat',
  'naam', 'nam', 'kaam', 'kam', 'dhanda', 'naukri', 'paisa', 'paise', 'rupaye', 'rupaya', 'kharcha',
  'ghar', 'ghr', 'kamra', 'chhat', 'darwaza', 'khidki', 'rasoi', 'dukaan', 'dukan', 'bazaar', 'bazar',
  'shehar', 'shahar', 'gaon', 'gali', 'mohalla', 'sadak', 'raasta', 'rasta', 'gaadi', 'gadi', 'chai',
  'paani', 'pani', 'doodh', 'dudh', 'roti', 'chawal', 'sabzi', 'sabji', 'mithai', 'nashta', 'naashta',
  'kapde', 'kapda', 'joota', 'joote', 'chappal', 'chashma', 'ghadi', 'kitaab', 'kitab', 'gaana', 'gana',
  'gaane', 'tasveer', 'chitti', 'baarish', 'barish', 'dhoop', 'dhup', 'hawa', 'baadal', 'badal', 'garmi',
  'sardi', 'thand', 'mausam', 'mosam', 'duniya', 'zindagi', 'jindagi', 'aankh', 'aankhein', 'haath', 'hath',
  'pair', 'muh', 'chehra', 'baal', 'muskaan', 'aawaz', 'awaz',
  'bhai', 'bhaiya', 'bhayia', 'behen', 'behn', 'bahan', 'didi', 'dost', 'dosto', 'doston', 'yaar', 'yar',
  'yaaro', 'yr', 'mummy', 'mummi', 'maa', 'papa', 'chacha', 'chachi', 'mama', 'mami', 'mausi', 'bua',
  'fufa', 'dada', 'dadi', 'nana', 'nani', 'beta', 'beti', 'baccha', 'bacha', 'bacche', 'bache', 'ladka',
  'ladki', 'ldka', 'ldki', 'aadmi', 'aurat', 'insaan', 'insan', 'logon', 'parivaar', 'parivar', 'rishta',
  'rishte', 'dosti', 'shaadi', 'shadi', 'tyohar',
  'wala', 'wali', 'wale', 'vala', 'vali', 'vale', 'waah', 'wah', 'arre', 'arey', 'arrey', 'oye', 'abe',
  'abey', 'chup', 'chupchap', 'jugaad', 'jugad', 'bawal', 'bawaal', 'bindass', 'bindaas', 'jhakaas',
  'jhakas', 'kadak', 'dhamaka', 'fokat', 'faltu', 'faaltu', 'bewakoof', 'ullu', 'kamina', 'harami',
  'pakao', 'paka', 'ghanta', 'pataka', 'lajawab', 'kamaal', 'shabash', 'shabaash',
]);

// Short 2-letter Hindi particles that are NOT English words
const NON_ENG_HINDI_PARTICLES = new Set([
  'ab', 'ka', 'ke', 'ki', 'ko', 'na', 'ne', 'pe', 'se', 'ja', 'le', 'de', 'ji', 'ek', 'tu', 'wo', 'ye',
  'kr', 'hm', 'hn', 'h', 'u',
]);

// Words that are Hindi particles ONLY inside an already-Hinglish sentence (also valid English words)
const DUAL_HINDI_PARTICLES = new Set([
  'to', 'me', 'do', 'so', 'ho', 'ha', 'par', 'din', 'sun', 'log', 'hum', 'mat', 'kar', 'bar', 'dal',
]);

// High-frequency everyday English words
const COMMON_ENGLISH_WORDS = new Set([
  'a', 'about', 'above', 'actually', 'add', 'added', 'adding', 'after', 'afternoon', 'again', 'against',
  'ago', 'agree', 'agreed', 'ahead', 'aint', 'air', 'all', 'almost', 'alone', 'along', 'already', 'also',
  'always', 'am', 'amazing', 'an', 'and', 'angry', 'another', 'answer', 'any', 'anybody', 'anymore',
  'anyone', 'anything', 'anyway', 'anywhere', 'app', 'are', 'arent', 'around', 'arrive', 'arrived', 'as',
  'asap', 'ask', 'asked', 'asking', 'at', 'ate', 'available', 'awake', 'away', 'awesome', 'awful',
  'babe', 'baby', 'back', 'bad', 'bag', 'bank', 'bar', 'battery', 'be', 'beautiful', 'because', 'become',
  'bed', 'been', 'before', 'begin', 'behind', 'being', 'believe', 'below', 'best', 'bet', 'better',
  'between', 'big', 'bill', 'birthday', 'bit', 'black', 'bless', 'blue', 'body', 'book', 'books', 'bored',
  'boring', 'boss', 'both', 'bother', 'bottle', 'bought', 'box', 'boy', 'boyfriend', 'brb', 'break',
  'breakfast', 'bright', 'bring', 'bringing', 'bro', 'broke', 'broken', 'brother', 'brought', 'brown',
  'btw', 'buddy', 'budget', 'bug', 'build', 'building', 'built', 'bus', 'busy', 'but', 'button', 'buy',
  'buying', 'by', 'bye',
  'cake', 'call', 'called', 'calling', 'calls', 'calm', 'came', 'camera', 'can', 'cancel', 'canceled',
  'cancelled', 'cannot', 'cant', 'car', 'card', 'care', 'careful', 'carry', 'case', 'cat', 'catch',
  'caught', 'cause', 'certain', 'chair', 'chance', 'change', 'changed', 'changing', 'charge', 'charger',
  'chat', 'chatting', 'cheap', 'check', 'checked', 'checking', 'cheers', 'chicken', 'child', 'children',
  'chill', 'chilling', 'choice', 'choose', 'chose', 'city', 'class', 'clean', 'cleaned', 'cleaning',
  'clear', 'clearly', 'click', 'close', 'closed', 'closer', 'clothes', 'cloud', 'cloudy', 'club', 'code',
  'coding', 'coffee', 'cold', 'college', 'color', 'colour', 'come', 'comes', 'comfortable', 'coming',
  'comment', 'common', 'company', 'complete', 'completed', 'computer', 'confirm', 'confirmed', 'confused',
  'congrats', 'congratulations', 'connect', 'connected', 'contact', 'continue', 'control', 'conversation',
  'cook', 'cooked', 'cooking', 'cool', 'copy', 'correct', 'cost', 'could', 'couldnt', 'count', 'country',
  'couple', 'course', 'cover', 'coz', 'crazy', 'create', 'created', 'cry', 'crying', 'cup', 'current',
  'currently', 'custom', 'cut', 'cute', 'cuz',
  'dad', 'daily', 'dance', 'dancing', 'dark', 'data', 'date', 'daughter', 'day', 'days', 'dead', 'deal',
  'dear', 'decide', 'decided', 'deep', 'definitely', 'delay', 'delayed', 'delete', 'deleted', 'deliver',
  'delivered', 'delivery', 'depend', 'depends', 'design', 'desk', 'detail', 'details', 'did', 'didnt',
  'die', 'died', 'different', 'difficult', 'dinner', 'direct', 'directly', 'dirty', 'discuss', 'distance',
  'do', 'doctor', 'document', 'does', 'doesnt', 'dog', 'doing', 'done', 'dont', 'door', 'double', 'doubt',
  'down', 'download', 'downloaded', 'dream', 'dreams', 'dress', 'drink', 'drinking', 'drive', 'driving',
  'drop', 'dropped', 'drove', 'dry', 'dude', 'due', 'during',
  'each', 'earlier', 'early', 'earn', 'earth', 'easier', 'easily', 'easy', 'eat', 'eaten', 'eating',
  'edit', 'edited', 'effort', 'either', 'else', 'email', 'emoji', 'empty', 'end', 'ended', 'ending',
  'energy', 'english', 'enjoy', 'enjoyed', 'enjoying', 'enough', 'enter', 'entire', 'error', 'especially',
  'even', 'evening', 'event', 'ever', 'every', 'everybody', 'everyday', 'everyone', 'everything',
  'everywhere', 'exact', 'exactly', 'exam', 'example', 'exams', 'excellent', 'except', 'excited',
  'exciting', 'excuse', 'exercise', 'expect', 'expected', 'expensive', 'experience', 'explain', 'extra',
  'eye', 'eyes',
  'face', 'fact', 'fail', 'failed', 'fair', 'fall', 'fallen', 'falling', 'false', 'fam', 'family',
  'famous', 'fan', 'fantastic', 'far', 'fast', 'faster', 'fat', 'father', 'fault', 'fav', 'favorite',
  'favourite', 'fear', 'feature', 'feel', 'feeling', 'feelings', 'feels', 'feet', 'fell', 'felt', 'fever',
  'few', 'field', 'fight', 'fighting', 'figure', 'file', 'files', 'fill', 'filled', 'film', 'final',
  'finally', 'find', 'finding', 'fine', 'finger', 'finish', 'finished', 'finishing', 'fire', 'first',
  'fish', 'fit', 'five', 'fix', 'fixed', 'fixing', 'flight', 'floor', 'flower', 'flowers', 'fly', 'flying',
  'focus', 'follow', 'followed', 'following', 'food', 'foot', 'for', 'forever', 'forget', 'forgive',
  'forgot', 'forgotten', 'form', 'forward', 'found', 'four', 'free', 'fresh', 'friday', 'friend',
  'friendly', 'friends', 'from', 'front', 'fruit', 'full', 'fully', 'fun', 'funny', 'future', 'fyi',
  'game', 'games', 'garden', 'gas', 'gate', 'gave', 'general', 'generally', 'get', 'gets', 'getting',
  'gift', 'girl', 'girlfriend', 'girls', 'give', 'given', 'gives', 'giving', 'glad', 'glass', 'glasses',
  'go', 'goal', 'god', 'goes', 'going', 'gold', 'gone', 'gonna', 'good', 'goodbye', 'goodnight', 'google',
  'got', 'gotta', 'gotten', 'grab', 'grade', 'great', 'green', 'greet', 'group', 'grow', 'growing',
  'guess', 'guest', 'guide', 'guilty', 'guy', 'guys', 'gym',
  'habit', 'had', 'hadnt', 'haha', 'hahaha', 'hair', 'half', 'hall', 'hand', 'handle', 'hands',
  'handsome', 'hang', 'happen', 'happened', 'happening', 'happens', 'happy', 'hard', 'hardly', 'has',
  'hasnt', 'hat', 'hate', 'have', 'havent', 'having', 'he', 'head', 'headache', 'health', 'healthy',
  'hear', 'heard', 'hearing', 'heart', 'heat', 'heavy', 'hed', 'hehe', 'hell', 'hello', 'help', 'helped',
  'helpful', 'helping', 'her', 'here', 'heres', 'hers', 'herself', 'hes', 'hey', 'hi', 'hide', 'high',
  'higher', 'highly', 'hill', 'him', 'himself', 'hindi', 'his', 'history', 'hit', 'hobby', 'hold',
  'holding', 'holiday', 'holidays', 'home', 'homework', 'honest', 'honestly', 'honey', 'hope', 'hoping',
  'horrible', 'hospital', 'hot', 'hotel', 'hour', 'hours', 'house', 'how', 'however', 'hows', 'hug',
  'huge', 'human', 'hungry', 'hurry', 'hurt', 'hurting', 'husband',
  'i', 'ice', 'id', 'idea', 'ideas', 'idk', 'if', 'ignore', 'ill', 'image', 'imagine', 'im', 'immediately',
  'imo', 'important', 'impossible', 'improve', 'improved', 'in', 'include', 'including', 'indeed', 'info',
  'information', 'inside', 'instead', 'install', 'installed', 'interest', 'interested', 'interesting',
  'internet', 'interview', 'into', 'invite', 'invited', 'is', 'isnt', 'issue', 'issues', 'it', 'item',
  'items', 'its', 'itself', 'ive',
  'jacket', 'jam', 'job', 'jobs', 'join', 'joined', 'joining', 'joke', 'joking', 'journey', 'joy', 'juice',
  'jump', 'just',
  'keep', 'keeping', 'kept', 'key', 'keyboard', 'keys', 'kick', 'kid', 'kidding', 'kids', 'kill', 'kind',
  'kinda', 'king', 'kiss', 'kitchen', 'knee', 'knew', 'know', 'knowing', 'knowledge', 'known', 'knows',
  'lady', 'lake', 'land', 'language', 'laptop', 'large', 'last', 'late', 'later', 'latest', 'laugh',
  'laughing', 'lazy', 'lead', 'learn', 'learned', 'learning', 'least', 'leave', 'leaving', 'lecture',
  'left', 'leg', 'legs', 'less', 'lesson', 'let', 'lets', 'letter', 'level', 'library', 'lie', 'life',
  'lift', 'light', 'lights', 'like', 'liked', 'likely', 'likes', 'limit', 'line', 'link', 'list', 'listen',
  'listening', 'literally', 'little', 'live', 'lived', 'living', 'lmao', 'load', 'loading', 'local',
  'location', 'lock', 'locked', 'log', 'login', 'lol', 'lonely', 'long', 'longer', 'look', 'looked',
  'looking', 'looks', 'loose', 'lose', 'losing', 'loss', 'lost', 'lot', 'lots', 'loud', 'love', 'loved',
  'lovely', 'loving', 'low', 'lower', 'luck', 'lucky', 'lunch',
  'machine', 'mad', 'made', 'magic', 'mail', 'main', 'mainly', 'make', 'makes', 'making', 'male', 'mall',
  'man', 'manage', 'managed', 'manager', 'many', 'map', 'mark', 'market', 'married', 'marry', 'match',
  'math', 'matter', 'may', 'maybe', 'me', 'meal', 'mean', 'meaning', 'means', 'meant', 'meat', 'media',
  'medicine', 'meet', 'meeting', 'meetings', 'member', 'memory', 'men', 'mention', 'menu', 'mess',
  'message', 'messages', 'messaging', 'met', 'middle', 'midnight', 'might', 'mile', 'milk', 'mind', 'mine',
  'minute', 'minutes', 'mirror', 'miss', 'missed', 'missing', 'mistake', 'mistakes', 'mix', 'mixed',
  'mobile', 'mode', 'model', 'mom', 'moment', 'monday', 'money', 'month', 'months', 'mood', 'moon', 'more',
  'morning', 'most', 'mostly', 'mother', 'mountain', 'mouse', 'mouth', 'move', 'moved', 'movie', 'movies',
  'moving', 'much', 'mum', 'mummy', 'music', 'must', 'my', 'myself',
  'nah', 'name', 'named', 'names', 'nap', 'natural', 'nature', 'near', 'nearby', 'nearly', 'necessary',
  'neck', 'need', 'needed', 'needing', 'needs', 'negative', 'neighbor', 'neither', 'nervous', 'net',
  'network', 'never', 'new', 'news', 'next', 'nice', 'nicely', 'night', 'nine', 'no', 'nobody', 'noise',
  'noisy', 'none', 'noon', 'nope', 'nor', 'normal', 'normally', 'north', 'nose', 'not', 'note', 'notes',
  'nothing', 'notice', 'noticed', 'notification', 'now', 'nowhere', 'np', 'number', 'numbers', 'nurse',
  'obviously', 'occasion', 'of', 'off', 'offer', 'office', 'often', 'oh', 'oil', 'ok', 'okay', 'old',
  'older', 'omg', 'on', 'once', 'one', 'ones', 'online', 'only', 'onto', 'oops', 'open', 'opened',
  'opening', 'opinion', 'option', 'options', 'or', 'orange', 'order', 'ordered', 'ordering', 'ordinary',
  'original', 'other', 'others', 'otherwise', 'ouch', 'our', 'ours', 'ourselves', 'out', 'outside', 'over',
  'overall', 'own', 'owner',
  'pack', 'package', 'packed', 'page', 'pages', 'paid', 'pain', 'paint', 'pair', 'pants', 'paper',
  'parents', 'park', 'parking', 'part', 'partner', 'parts', 'party', 'pass', 'passed', 'password', 'past',
  'pasta', 'path', 'patient', 'pause', 'pay', 'paying', 'payment', 'peace', 'peaceful', 'pen', 'pencil',
  'people', 'per', 'percent', 'perfect', 'perfectly', 'perhaps', 'period', 'permission', 'person',
  'personal', 'pet', 'phone', 'photo', 'photos', 'pic', 'pick', 'picked', 'picking', 'pics', 'picture',
  'pictures', 'piece', 'pink', 'pizza', 'place', 'places', 'plain', 'plan', 'plane', 'planned', 'planning',
  'plans', 'plant', 'plate', 'play', 'played', 'player', 'playing', 'please', 'pleasure', 'plenty', 'pls',
  'plus', 'plz', 'pm', 'pocket', 'point', 'police', 'polite', 'pool', 'poor', 'pop', 'popular', 'position',
  'positive', 'possible', 'possibly', 'post', 'posted', 'pot', 'potato', 'power', 'practice', 'pray',
  'prefer', 'prepare', 'prepared', 'preparing', 'present', 'press', 'pressure', 'pretty', 'previous',
  'price', 'pride', 'print', 'private', 'probably', 'problem', 'problems', 'process', 'product', 'profile',
  'program', 'progress', 'project', 'promise', 'promised', 'proper', 'properly', 'protect', 'proud',
  'prove', 'provide', 'public', 'pull', 'purple', 'purpose', 'push', 'put', 'putting',
  'quality', 'quarter', 'queen', 'question', 'questions', 'quick', 'quickly', 'quiet', 'quit', 'quite',
  'race', 'radio', 'rain', 'rained', 'raining', 'rainy', 'raise', 'ran', 'random', 'range', 'rare',
  'rarely', 'rate', 'rather', 'reach', 'reached', 'reaching', 'read', 'reading', 'ready', 'real',
  'realize', 'realized', 'really', 'reason', 'reasons', 'receive', 'received', 'recent', 'recently',
  'recipe', 'recommend', 'record', 'recover', 'red', 'refresh', 'refuse', 'regard', 'regular', 'reject',
  'related', 'relation', 'relationship', 'relax', 'relaxing', 'release', 'relief', 'remain', 'remember',
  'remind', 'reminder', 'remote', 'remove', 'removed', 'rent', 'repair', 'repeat', 'replace', 'replied',
  'reply', 'replying', 'report', 'request', 'require', 'required', 'research', 'reset', 'respect',
  'respond', 'response', 'rest', 'restaurant', 'resting', 'result', 'results', 'return', 'returned',
  'review', 'rice', 'rich', 'rid', 'ride', 'riding', 'right', 'ring', 'ringing', 'rise', 'risk', 'river',
  'road', 'rock', 'rofl', 'role', 'roll', 'romantic', 'roof', 'room', 'rough', 'round', 'route', 'routine',
  'row', 'rude', 'ruin', 'rule', 'rules', 'run', 'running', 'rush', 'rushing',
  'sad', 'safe', 'safely', 'safety', 'said', 'salad', 'salary', 'sale', 'salt', 'same', 'sample',
  'sandwich', 'sat', 'saturday', 'sauce', 'save', 'saved', 'saving', 'saw', 'say', 'saying', 'says',
  'scared', 'scary', 'scene', 'schedule', 'school', 'science', 'score', 'screen', 'screenshot', 'scroll',
  'sea', 'search', 'season', 'seat', 'second', 'seconds', 'secret', 'section', 'secure', 'see', 'seeing',
  'seem', 'seems', 'seen', 'select', 'self', 'selfie', 'sell', 'selling', 'semester', 'send', 'sending',
  'senior', 'sense', 'sent', 'sentence', 'separate', 'serious', 'seriously', 'serve', 'server', 'service',
  'session', 'set', 'setting', 'settings', 'settle', 'seven', 'several', 'shade', 'shadow', 'shake',
  'shall', 'shame', 'shape', 'share', 'shared', 'sharing', 'sharp', 'she', 'shed', 'sheet', 'shell',
  'shes', 'shift', 'shine', 'ship', 'shirt', 'shock', 'shocked', 'shoe', 'shoes', 'shoot', 'shop',
  'shopping', 'short', 'shot', 'should', 'shouldnt', 'shoulder', 'shout', 'show', 'showed', 'shower',
  'showing', 'shown', 'shows', 'shut', 'shy', 'sick', 'side', 'sigh', 'sight', 'sign', 'signal', 'signed',
  'silent', 'silly', 'silver', 'similar', 'simple', 'simply', 'since', 'sing', 'singing', 'single', 'sir',
  'sister', 'sit', 'site', 'sitting', 'situation', 'six', 'size', 'skill', 'skills', 'skin', 'skip', 'sky',
  'sleep', 'sleeping', 'sleepy', 'slept', 'slice', 'slide', 'slightly', 'slow', 'slowly', 'small', 'smart',
  'smell', 'smile', 'smiling', 'smoke', 'smooth', 'snack', 'snacks', 'snap', 'snow', 'so', 'soap',
  'social', 'socks', 'sofa', 'soft', 'software', 'sold', 'solid', 'solution', 'solve', 'solved', 'some',
  'somebody', 'someday', 'somehow', 'someone', 'something', 'sometimes', 'somewhat', 'somewhere', 'son',
  'song', 'songs', 'soon', 'sooner', 'sorry', 'sort', 'sorta', 'soul', 'sound', 'sounds', 'soup', 'source',
  'south', 'space', 'spare', 'speak', 'speaking', 'special', 'specific', 'speech', 'speed', 'spell',
  'spend', 'spending', 'spent', 'spicy', 'spin', 'spirit', 'split', 'spoke', 'spoken', 'spoon', 'sport',
  'sports', 'spot', 'spread', 'spring', 'square', 'sry', 'staff', 'stage', 'stairs', 'stand', 'standard',
  'standing', 'star', 'stare', 'stars', 'start', 'started', 'starting', 'starts', 'state', 'station',
  'status', 'stay', 'stayed', 'staying', 'steak', 'steal', 'step', 'steps', 'stick', 'still', 'stomach',
  'stone', 'stood', 'stop', 'stopped', 'stopping', 'store', 'storm', 'story', 'straight', 'strange',
  'stranger', 'street', 'strength', 'stress', 'stressed', 'strict', 'strong', 'struggle', 'stuck',
  'student', 'students', 'studio', 'study', 'studying', 'stuff', 'stupid', 'style', 'subject', 'submit',
  'submitted', 'success', 'successful', 'such', 'sudden', 'suddenly', 'suffer', 'sugar', 'suggest',
  'suggestion', 'suit', 'summer', 'sun', 'sunday', 'sunglasses', 'sunny', 'sunrise', 'sunset', 'super',
  'support', 'suppose', 'supposed', 'sure', 'surely', 'surf', 'surface', 'surprise', 'surprised',
  'survive', 'suspect', 'swear', 'sweat', 'sweater', 'sweet', 'swim', 'swimming', 'switch', 'sync',
  'system',
  'table', 'tablet', 'tag', 'tail', 'take', 'taken', 'takes', 'taking', 'talent', 'talk', 'talked',
  'talking', 'talks', 'tall', 'tap', 'tape', 'target', 'task', 'tasks', 'taste', 'tasty', 'taught', 'tax',
  'taxi', 'tbh', 'tea', 'teach', 'teacher', 'teaching', 'team', 'tear', 'tears', 'tech', 'tell', 'telling',
  'tells', 'temperature', 'temporary', 'ten', 'tennis', 'tense', 'term', 'terrible', 'test', 'testing',
  'text', 'texted', 'texting', 'texts', 'than', 'thank', 'thanks', 'thankyou', 'that', 'thats', 'the',
  'theater', 'theatre', 'their', 'theirs', 'them', 'theme', 'themselves', 'then', 'there', 'theres',
  'these', 'they', 'theyd', 'theyll', 'theyre', 'theyve', 'thick', 'thin', 'thing', 'things', 'think',
  'thinking', 'thinks', 'third', 'thirsty', 'this', 'those', 'though', 'thought', 'thoughts', 'thousand',
  'thread', 'three', 'throat', 'through', 'throw', 'thursday', 'thx', 'ticket', 'tickets', 'tie', 'tight',
  'till', 'time', 'times', 'tiny', 'tip', 'tired', 'title', 'to', 'today', 'toe', 'together', 'toilet',
  'told', 'tomorrow', 'ton', 'tone', 'tongue', 'tonight', 'too', 'took', 'tool', 'tools', 'tooth', 'top',
  'topic', 'total', 'totally', 'touch', 'tough', 'tour', 'toward', 'towards', 'towel', 'tower', 'town',
  'toy', 'track', 'trade', 'traffic', 'train', 'training', 'transfer', 'translate', 'translated',
  'translation', 'travel', 'traveling', 'travelling', 'tray', 'treat', 'tree', 'trees', 'trend', 'trial',
  'trick', 'tried', 'trip', 'trouble', 'truck', 'true', 'truly', 'trust', 'truth', 'try', 'trying',
  'tshirt', 'tuesday', 'tune', 'turn', 'turned', 'turning', 'tv', 'twice', 'two', 'ty', 'type', 'typing',
  'ugly', 'umbrella', 'unable', 'uncle', 'under', 'understand', 'understanding', 'understood', 'undo',
  'unfortunately', 'unhappy', 'uniform', 'unique', 'unit', 'university', 'unless', 'unlike', 'unlikely',
  'unlock', 'until', 'unusual', 'up', 'update', 'updated', 'updating', 'upgrade', 'upload', 'uploaded',
  'upon', 'upper', 'upset', 'upstairs', 'urgent', 'us', 'use', 'used', 'useful', 'user', 'users', 'using',
  'usual', 'usually',
  'vacation', 'valid', 'valley', 'value', 'van', 'variety', 'various', 'vegetable', 'vegetables', 'version',
  'very', 'via', 'vibe', 'vibes', 'video', 'videos', 'view', 'village', 'visit', 'visited', 'visiting',
  'voice', 'volume', 'vote',
  'wait', 'waited', 'waiting', 'wake', 'waking', 'walk', 'walked', 'walking', 'wall', 'wallet', 'wanna',
  'want', 'wanted', 'wanting', 'wants', 'war', 'warm', 'warn', 'warning', 'was', 'wash', 'washed',
  'washing', 'wasnt', 'waste', 'watch', 'watched', 'watching', 'water', 'wave', 'way', 'ways', 'we',
  'weak', 'wealth', 'wear', 'wearing', 'weather', 'web', 'website', 'wed', 'wedding', 'wednesday', 'week',
  'weekend', 'weeks', 'weigh', 'weight', 'weird', 'welcome', 'well', 'went', 'were', 'werent', 'west',
  'wet', 'weve', 'what', 'whatever', 'whats', 'wheel', 'when', 'whenever', 'where', 'wherever', 'wheres',
  'whether', 'which', 'while', 'white', 'who', 'whoever', 'whole', 'whom', 'whos', 'whose', 'why', 'wide',
  'wife', 'wifi', 'wild', 'will', 'win', 'wind', 'window', 'windy', 'wine', 'wing', 'winner', 'winning',
  'winter', 'wipe', 'wire', 'wise', 'wish', 'wishing', 'with', 'within', 'without', 'woke', 'woman',
  'women', 'won', 'wonder', 'wonderful', 'wondering', 'wont', 'wood', 'word', 'words', 'wore', 'work',
  'worked', 'worker', 'working', 'works', 'world', 'worn', 'worried', 'worry', 'worrying', 'worse',
  'worst', 'worth', 'would', 'wouldnt', 'wow', 'wrap', 'write', 'writer', 'writing', 'written', 'wrong',
  'wrote',
  'ya', 'yard', 'yay', 'yeah', 'year', 'years', 'yell', 'yellow', 'yep', 'yes', 'yesterday', 'yet', 'yo',
  'yoga', 'you', 'youd', 'youll', 'young', 'younger', 'your', 'youre', 'yours', 'yourself', 'yourselves',
  'youtube', 'youve', 'yummy', 'yw',
  'zero', 'zone', 'zoom',
]);

// Expand casual Indian SMS/WhatsApp shorthand BEFORE transliterating/translating Hinglish
const HINGLISH_SHORTHAND_MAP: Record<string, string> = {
  kkrh: 'kya kar rahe ho',
  kkh: 'kya khaya',
  nhi: 'nahi',
  nai: 'nahi',
  naa: 'na',
  bht: 'bahut',
  boht: 'bahut',
  bohot: 'bahut',
  bahot: 'bahut',
  btao: 'batao',
  bta: 'bata',
  btana: 'batana',
  btaya: 'bataya',
  btado: 'bata do',
  batau: 'bataun',
  smjh: 'samajh',
  smjha: 'samjha',
  smjhi: 'samjhi',
  smjhe: 'samjhe',
  smjho: 'samjho',
  gya: 'gaya',
  gyi: 'gayi',
  gye: 'gaye',
  rha: 'raha',
  rhi: 'rahi',
  rhe: 'rahe',
  kr: 'kar',
  kro: 'karo',
  krna: 'karna',
  krta: 'karta',
  krti: 'karti',
  krte: 'karte',
  krlo: 'kar lo',
  krle: 'kar le',
  krke: 'kar ke',
  krne: 'karne',
  krdia: 'kar diya',
  krdiya: 'kar diya',
  kardiya: 'kar diya',
  thk: 'theek',
  thik: 'theek',
  mja: 'maza',
  mza: 'maza',
  maja: 'maza',
  yr: 'yaar',
  yar: 'yaar',
  pta: 'pata',
  ptaa: 'pata',
  jldi: 'jaldi',
  kbhi: 'kabhi',
  hmesha: 'hamesha',
  islie: 'isliye',
  islye: 'isliye',
  kyuki: 'kyunki',
  kuki: 'kyunki',
  qki: 'kyunki',
  kyu: 'kyon',
  kyun: 'kyon',
  agr: 'agar',
  lkin: 'lekin',
  mgr: 'magar',
  tb: 'tab',
  jb: 'jab',
  kb: 'kab',
  phr: 'phir',
  fir: 'phir',
  hn: 'haan',
  haa: 'haan',
  bs: 'bas',
  bss: 'bas',
  blkul: 'bilkul',
  shyd: 'shayad',
  sayad: 'shayad',
  mtlb: 'matlab',
  abi: 'abhi',
  kch: 'kuch',
  kuchh: 'kuch',
  kuchbhi: 'kuch bhi',
  sb: 'sab',
  sbko: 'sabko',
  sbse: 'sabse',
  mjhe: 'mujhe',
  mje: 'mujhe',
  tm: 'tum',
  tmhe: 'tumhe',
  tmhara: 'tumhara',
  tmhari: 'tumhari',
  apka: 'aapka',
  apki: 'aapki',
  apke: 'aapke',
  apko: 'aapko',
  hme: 'humein',
  hmein: 'humein',
  kaha: 'kahan',
  kahaa: 'kahan',
  yaha: 'yahan',
  yahaa: 'yahan',
  waha: 'wahan',
  wahaa: 'wahan',
  vaha: 'wahan',
  vahan: 'wahan',
  kese: 'kaise',
  kesa: 'kaisa',
  kesi: 'kaisi',
  kon: 'kaun',
  koun: 'kaun',
  konsa: 'kaun sa',
  konsi: 'kaun si',
  konse: 'kaun se',
  bdhiya: 'badhiya',
  bdiya: 'badhiya',
  mst: 'mast',
  glt: 'galat',
  khraab: 'kharab',
  pgal: 'pagal',
  nind: 'neend',
  yad: 'yaad',
  ghr: 'ghar',
  ldka: 'ladka',
  ldki: 'ladki',
  chlo: 'chalo',
  skta: 'sakta',
  skti: 'sakti',
  skte: 'sakte',
  lgta: 'lagta',
  lga: 'laga',
  lgi: 'lagi',
  pda: 'pada',
  pdega: 'padega',
  chaiye: 'chahiye',
  chahie: 'chahiye',
  lie: 'liye',
  baadme: 'baad mein',
  sathme: 'saath mein',
  sojao: 'so jao',
  soja: 'so ja',
  aajao: 'aa jao',
  aaja: 'aa ja',
  dedo: 'de do',
  lelo: 'le lo',
  bhejdo: 'bhej do',
  rakhdo: 'rakh do',
  rakhlo: 'rakh lo',
  dekhlo: 'dekh lo',
  sunlo: 'sun lo',
  hta: 'hata',
  vala: 'wala',
  vali: 'wali',
  vale: 'wale',
  h: 'hai',
  hu: 'hoon',
  hun: 'hoon',
  // Common mixed English SMS shortcuts inside Hinglish
  clg: 'college',
  msg: 'message',
  msgs: 'messages',
  massage: 'message',
  plz: 'please',
  pls: 'please',
  sry: 'sorry',
  thx: 'thanks',
  ty: 'thanks',
  gm: 'good morning',
  gn: 'good night',
  tc: 'take care',
  u: 'you',
  ur: 'your',
  r: 'are',
};

const ENGLISH_ONLY_SMS_MAP: Record<string, string> = {
  plz: 'please',
  pls: 'please',
  sry: 'sorry',
  thx: 'thanks',
  ty: 'thank you',
  yw: 'you are welcome',
  np: 'no problem',
  idk: 'I do not know',
  tbh: 'to be honest',
  brb: 'be right back',
  btw: 'by the way',
  gm: 'good morning',
  gn: 'good night',
  tc: 'take care',
  u: 'you',
  ur: 'your',
  r: 'are',
  msg: 'message',
  msgs: 'messages',
  clg: 'college',
};

export function hasDevanagari(text: string): boolean {
  return DEVANAGARI_RE.test(text);
}

export function isUntranslatableText(text: string): boolean {
  const clean = text.trim();
  if (!clean) return true;
  const stripped = clean.replace(SPECIAL_SPAN_RE, '').trim();
  if (!stripped) return true;
  return !HAS_LETTER_RE.test(stripped);
}

export function classifyTextLanguage(text: string): DetectedLanguage {
  const withoutSpecial = text.replace(SPECIAL_SPAN_RE, ' ');
  const devCount = (withoutSpecial.match(DEVANAGARI_GLOBAL_RE) || []).length;
  const latinCount = (withoutSpecial.match(LATIN_GLOBAL_RE) || []).length;

  if (devCount > 0) {
    return latinCount >= 2 ? 'mixed_dev_latin' : 'devanagari';
  }

  const rawTokens = withoutSpecial.match(/[a-zA-Z]+(?:'[a-zA-Z]+)?/g) || [];
  if (rawTokens.length === 0) return 'english';

  let strongHi = 0;
  let nonEngParticles = 0;
  let strongEng = 0;

  for (const tok of rawTokens) {
    const lower = tok.toLowerCase();
    const hasEngApostrophe = /'(m|re|ve|ll|d|t|s)$/.test(lower);
    const plain = lower.replace(/'/g, '');

    if (hasEngApostrophe) {
      strongEng++;
      continue;
    }
    if (STRONG_HINGLISH_WORDS.has(plain)) {
      strongHi++;
      continue;
    }
    if (NON_ENG_HINDI_PARTICLES.has(plain)) {
      nonEngParticles++;
      continue;
    }
    if (COMMON_ENGLISH_WORDS.has(plain)) {
      strongEng++;
      continue;
    }
  }

  // Zero unmistakable Hindi words/particles => treat as English (prevents "Talk to me" -> "टॉक तो में")
  if (strongHi === 0 && nonEngParticles === 0) {
    return 'english';
  }

  // Only a single ambiguous shortcut like "u" with English words ("how r u") => English
  if (strongHi === 0 && strongEng >= 1 && rawTokens.every((t) => {
    const l = t.toLowerCase().replace(/'/g, '');
    return COMMON_ENGLISH_WORDS.has(l) || l === 'u' || l === 'r' || l === 'ur';
  })) {
    return 'english';
  }

  if (strongEng === 0) {
    return 'hinglish';
  }

  // Note: "to", "me", "do", "so", "in", "no", "is" are in COMMON_ENGLISH_WORDS,
  // but in a sentence packed with Hindi words ("aaj to maza aa gaya", "ghar me hu"),
  // those dual words act as Hindi postpositions rather than true English clauses.
  const nonDualEng = rawTokens.filter((tok) => {
    const lower = tok.toLowerCase();
    if (/'(m|re|ve|ll|d|t|s)$/.test(lower)) return true;
    return (
      COMMON_ENGLISH_WORDS.has(lower) &&
      !DUAL_HINDI_PARTICLES.has(lower) &&
      !STRONG_HINGLISH_WORDS.has(lower) &&
      !NON_ENG_HINDI_PARTICLES.has(lower)
    );
  }).length;

  if (nonDualEng === 0 && strongHi >= 1) {
    return 'hinglish';
  }

  return 'mixed_hinglish_english';
}

export function looksLikeHinglish(text: string): boolean {
  const kind = classifyTextLanguage(text);
  return kind === 'hinglish' || kind === 'mixed_hinglish_english';
}

export function expandHinglishShorthand(text: string): string {
  return text.replace(/\b([a-zA-Z]+)\b/g, (word) => {
    const lower = word.toLowerCase();
    const mapped = HINGLISH_SHORTHAND_MAP[lower];
    return mapped ?? word;
  });
}

function expandEnglishSms(text: string): string {
  return text.replace(/\b([a-zA-Z]+)\b/g, (word) => {
    const lower = word.toLowerCase();
    const mapped = ENGLISH_ONLY_SMS_MAP[lower];
    return mapped ?? word;
  });
}

function isPureEnglishWordInMix(word: string): boolean {
  const lower = word.toLowerCase();
  if (/'(m|re|ve|ll|d|t|s)$/.test(lower)) return true;
  if (STRONG_HINGLISH_WORDS.has(lower)) return false;
  if (NON_ENG_HINDI_PARTICLES.has(lower)) return false;
  if (DUAL_HINDI_PARTICLES.has(lower)) return false;
  return COMMON_ENGLISH_WORDS.has(lower);
}

// Protect URLs, emails, and @mentions with stable numeric tokens that translators preserve
function protectSpecialSpans(text: string): { masked: string; spans: string[] } {
  const spans: string[] = [];
  const masked = text.replace(SPECIAL_SPAN_RE, (match) => {
    const idx = spans.push(match) - 1;
    return `[[[${idx}]]]`;
  });
  return { masked, spans };
}

function restoreSpecialSpans(text: string, spans: string[]): string {
  if (spans.length === 0) return text;
  return text.replace(/\[\[\[\s*(\d+)\s*\]\]\]/g, (full, idxStr) => {
    const idx = Number(idxStr);
    return Number.isInteger(idx) && spans[idx] !== undefined ? spans[idx] : full;
  });
}

// Clean academic IAST/ISO transliteration (e.g. "maiṁ samajhtā hūṁ") into casual WhatsApp Hinglish
const ROMAN_NATURAL_FIXES: Record<string, string> = {
  main: 'main',
  maim: 'main',
  mein: 'mein',
  mem: 'mein',
  nahin: 'nahi',
  nahim: 'nahi',
  han: 'hain',
  haan: 'haan',
  ham: 'hum',
  hun: 'hoon',
  hum: 'hum',
  hain: 'hain',
  haim: 'hain',
  hai: 'hai',
  vah: 'woh',
  yah: 'yeh',
  kyon: 'kyon',
  kyom: 'kyon',
  kyonki: 'kyunki',
  kyomki: 'kyunki',
  kahan: 'kahan',
  kaham: 'kahan',
  yahan: 'yahan',
  yaham: 'yahan',
  vahan: 'wahan',
  vaham: 'wahan',
  kahin: 'kahin',
  kahim: 'kahin',
  tumhen: 'tumhe',
  tumhem: 'tumhe',
  hamen: 'humein',
  hamem: 'humein',
  unhen: 'unhe',
  unhem: 'unhe',
  inhen: 'inhe',
  inhem: 'inhe',
  accha: 'accha',
  achchha: 'accha',
  achha: 'accha',
  thik: 'theek',
  theek: 'theek',
  shukriya: 'shukriya',
  dhanyavad: 'dhanyavaad',
  baten: 'baatein',
  batem: 'baatein',
  karen: 'karein',
  karem: 'karein',
  chalen: 'chalein',
  chalem: 'chalein',
  dein: 'dein',
  lein: 'lein',
  vaqt: 'waqt',
  vajah: 'wajah',
  vaapas: 'waapas',
  vapas: 'wapas',
  vaise: 'waise',
  vaisa: 'waisa',
  vaisi: 'waisi',
  varna: 'warna',
  vala: 'wala',
  vali: 'wali',
  vale: 'wale',
  aap: 'aap',
  ap: 'aap',
  aj: 'aaj',
  kam: 'kaam',
  nam: 'naam',
  bat: 'baat',
  rat: 'raat',
  sham: 'shaam',
  pani: 'paani',
  khana: 'khana',
  pyar: 'pyaar',
  yar: 'yaar',
  barish: 'baarish',
  dhyan: 'dhyaan',
  zyada: 'zyada',
  jyada: 'zyada',
};

export function cleanRomanHindi(raw: string): string {
  let s = raw
    .replace(/[śṣŚṢ]/g, (c) => (c === 'Ś' || c === 'Ṣ' ? 'Sh' : 'sh'))
    .replace(/[ñṅṇṃṁÑṄṆṂṀ]/g, (c) => (c === c.toUpperCase() ? 'N' : 'n'))
    .replace(/[ṭṬ]/g, (c) => (c === 'Ṭ' ? 'T' : 't'))
    .replace(/[ḍḌ]/g, (c) => (c === 'Ḍ' ? 'D' : 'd'))
    .replace(/[ṛṝṚṜ]/g, (c) => (c === 'Ṛ' || c === 'Ṝ' ? 'R' : 'r'))
    .replace(/[ḥḤ]/g, (c) => (c === 'Ḥ' ? 'H' : 'h'))
    .replace(/[।॥]/g, '.')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .normalize('NFC');

  s = s.replace(/\b([a-zA-Z]+)\b/g, (word) => {
    const lower = word.toLowerCase();
    const fixed = ROMAN_NATURAL_FIXES[lower];
    if (!fixed) return word;
    if (word[0] === word[0].toUpperCase() && word.slice(1) === word.slice(1).toLowerCase()) {
      return fixed[0].toUpperCase() + fixed.slice(1);
    }
    return fixed;
  });

  const cleaned = s.replace(/\s{2,}/g, ' ').trim();
  return cleaned.replace(/^([a-z])/, (_, c: string) => c.toUpperCase());
}

// Offline deterministic Devanagari -> Hinglish fallback with common word dictionary
const DEV_WORDS: Record<string, string> = {
  'मैं': 'main', 'मेरा': 'mera', 'मेरी': 'meri', 'मेरे': 'mere', 'मुझे': 'mujhe', 'मैंने': 'maine',
  'हम': 'hum', 'हमारा': 'humara', 'हमारी': 'humari', 'हमारे': 'humare', 'हमें': 'humein',
  'तुम': 'tum', 'तुम्हें': 'tumhe', 'तुम्हारा': 'tumhara', 'तुम्हारी': 'tumhari', 'तुम्हारे': 'tumhare',
  'आप': 'aap', 'आपका': 'aapka', 'आपकी': 'aapki', 'आपके': 'aapke', 'आपको': 'aapko',
  'वह': 'woh', 'वो': 'wo', 'यह': 'yeh', 'ये': 'ye', 'उसका': 'uska', 'उसकी': 'uski', 'उसके': 'uske',
  'उसको': 'usko', 'उसे': 'use', 'उन्हें': 'unhe', 'इसका': 'iska', 'इसकी': 'iski', 'इसके': 'iske',
  'अपना': 'apna', 'अपनी': 'apni', 'अपने': 'apne', 'खुद': 'khud', 'कोई': 'koi', 'किसी': 'kisi',
  'क्या': 'kya', 'क्यों': 'kyon', 'क्योंकि': 'kyunki', 'कैसे': 'kaise', 'कैसा': 'kaisa', 'कैसी': 'kaisi',
  'कहाँ': 'kahan', 'कहां': 'kahan', 'कब': 'kab', 'कभी': 'kabhi', 'कौन': 'kaun', 'कितना': 'kitna',
  'कितनी': 'kitni', 'कितने': 'kitne', 'है': 'hai', 'हैं': 'hain', 'हूँ': 'hoon', 'हूं': 'hoon',
  'हुआ': 'hua', 'हुई': 'hui', 'हुए': 'hue', 'हो': 'ho', 'होगा': 'hoga', 'होगी': 'hogi', 'होंगे': 'honge',
  'होता': 'hota', 'होती': 'hoti', 'होते': 'hote', 'होना': 'hona', 'था': 'tha', 'थी': 'thi', 'थे': 'the',
  'नहीं': 'nahi', 'नही': 'nahi', 'हाँ': 'haan', 'हां': 'haan', 'जी': 'ji', 'मत': 'mat',
  'और': 'aur', 'या': 'ya', 'पर': 'par', 'लेकिन': 'lekin', 'मगर': 'magar', 'अगर': 'agar', 'तो': 'toh',
  'भी': 'bhi', 'ही': 'hi', 'से': 'se', 'को': 'ko', 'का': 'ka', 'की': 'ki', 'के': 'ke', 'में': 'mein',
  'ने': 'ne', 'तक': 'tak', 'लिए': 'liye', 'साथ': 'saath', 'बिना': 'bina', 'बाद': 'baad', 'पहले': 'pehle',
  'कर': 'kar', 'करो': 'karo', 'करना': 'karna', 'करता': 'karta', 'करती': 'karti', 'करते': 'karte',
  'करेंगे': 'karenge', 'किया': 'kiya', 'किये': 'kiye', 'रहा': 'raha', 'रही': 'rahi', 'रहे': 'rahe',
  'गया': 'gaya', 'गई': 'gayi', 'गयी': 'gayi', 'गए': 'gaye', 'गये': 'gaye', 'आया': 'aaya', 'आई': 'aayi',
  'आए': 'aaye', 'आओ': 'aao', 'आना': 'aana', 'जाओ': 'jao', 'जाना': 'jaana', 'जा': 'ja', 'आ': 'aa',
  'दो': 'do', 'लो': 'lo', 'दिया': 'diya', 'लिया': 'liya', 'देना': 'dena', 'लेना': 'lena',
  'सकता': 'sakta', 'सकती': 'sakti', 'सकते': 'sakte', 'चाहिए': 'chahiye', 'लगता': 'lagta', 'लगी': 'lagi',
  'लगा': 'laga', 'लगे': 'lage', 'पता': 'pata', 'समझ': 'samajh', 'समझना': 'samajhna', 'समझा': 'samjha',
  'समझता': 'samajhta', 'समझती': 'samajhti', 'मिलना': 'milna', 'मिलते': 'milte', 'मिलेंगे': 'milenge',
  'बोलना': 'bolna', 'बोलो': 'bolo', 'बोला': 'bola', 'देखो': 'dekho', 'देखा': 'dekha', 'देखना': 'dekhna',
  'सुनो': 'suno', 'सुना': 'suna', 'सुनाओ': 'sunao', 'बताओ': 'batao', 'बताया': 'bataya', 'भेजो': 'bhejo',
  'भेजा': 'bheja', 'चलो': 'chalo', 'चले': 'chale', 'रुको': 'ruko', 'बैठो': 'baitho', 'खाना': 'khana',
  'खाया': 'khaya', 'पानी': 'paani', 'चाय': 'chai', 'सोना': 'sona', 'नींद': 'neend', 'भूख': 'bhookh',
  'सब': 'sab', 'कुछ': 'kuch', 'बहुत': 'bahut', 'ज़्यादा': 'zyada', 'ज्यादा': 'zyada', 'थोड़ा': 'thoda',
  'थोड़ी': 'thodi', 'अच्छा': 'accha', 'अच्छी': 'acchi', 'अच्छे': 'acche', 'ठीक': 'theek', 'सही': 'sahi',
  'गलत': 'galat', 'बढ़िया': 'badhiya', 'मज़ा': 'maza', 'मजा': 'maza', 'आज': 'aaj', 'कल': 'kal',
  'अभी': 'abhi', 'फिर': 'phir', 'जल्दी': 'jaldi', 'हमेशा': 'hamesha', 'बिल्कुल': 'bilkul',
  'ज़रूर': 'zaroor', 'जरूर': 'zaroor', 'शायद': 'shayad', 'घर': 'ghar', 'दोस्त': 'dost', 'भाई': 'bhai',
  'बहन': 'behen', 'यार': 'yaar', 'बात': 'baat', 'बातें': 'baatein', 'नाम': 'naam', 'काम': 'kaam',
  'दिन': 'din', 'रात': 'raat', 'सुबह': 'subah', 'शाम': 'shaam', 'समय': 'samay', 'वक़्त': 'waqt',
  'याद': 'yaad', 'प्यार': 'pyaar', 'दिल': 'dil', 'खुश': 'khush', 'उदास': 'udaas', 'गुस्सा': 'gussa',
  'माफ़': 'maaf', 'माफ': 'maaf', 'नमस्ते': 'namaste', 'धन्यवाद': 'dhanyavaad', 'शुक्रिया': 'shukriya',
  'यहाँ': 'yahan', 'यहां': 'yahan', 'वहाँ': 'wahan', 'वहां': 'wahan', 'इधर': 'idhar', 'उधर': 'udhar',
};

const VOWELS: Record<string, string> = {
  'अ': 'a', 'आ': 'aa', 'इ': 'i', 'ई': 'ee', 'उ': 'u', 'ऊ': 'oo',
  'ऋ': 'ri', 'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au', 'ऑ': 'o',
};

const MATRAS: Record<string, string> = {
  'ा': 'a', 'ि': 'i', 'ी': 'ee', 'ु': 'u', 'ू': 'oo',
  'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॉ': 'o',
};

const CONSONANTS: Record<string, string> = {
  'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'n',
  'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'jh', 'ञ': 'n',
  'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n',
  'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n',
  'प': 'p', 'फ': 'ph', 'ब': 'b', 'भ': 'bh', 'म': 'm',
  'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'v', 'श': 'sh',
  'ष': 'sh', 'स': 's', 'ह': 'h',
  'क़': 'q', 'ख़': 'kh', 'ग़': 'gh', 'ज़': 'z', 'ड़': 'r', 'ढ़': 'rh', 'फ़': 'f',
};

function transliterateDevanagariWord(word: string): string {
  if (DEV_WORDS[word]) return DEV_WORDS[word];

  const chars = Array.from(word);
  let out = '';

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const next = chars[i + 1];

    if (next === '़' && CONSONANTS[ch + next]) {
      const base = CONSONANTS[ch + next];
      const after = chars[i + 2];
      out += base;
      i++;
      if (after === '्') {
        i++;
      } else if (after && MATRAS[after]) {
        out += MATRAS[after];
        i++;
      } else if (after && after !== 'ं' && after !== 'ँ' && i < chars.length - 1) {
        out += 'a';
      }
      continue;
    }

    if (VOWELS[ch]) {
      out += VOWELS[ch];
    } else if (CONSONANTS[ch]) {
      out += CONSONANTS[ch];
      if (next === '्') {
        i++;
      } else if (next && MATRAS[next]) {
        out += MATRAS[next];
        i++;
      } else if (next === 'ं' || next === 'ँ') {
        out += 'an';
        i++;
      } else if (i < chars.length - 1 && (CONSONANTS[next] || VOWELS[next])) {
        out += 'a';
      }
    } else if (MATRAS[ch]) {
      out += MATRAS[ch];
    } else if (ch === 'ं' || ch === 'ँ') {
      out += 'n';
    } else if (ch === 'ः') {
      out += 'h';
    } else if (ch === '।') {
      out += '.';
    } else if (ch !== '्' && ch !== '़') {
      out += ch;
    }
  }

  return out;
}

export function devanagariToHinglish(text: string): string {
  return text.replace(/[\u0900-\u097F]+/g, (word) => transliterateDevanagariWord(word));
}

async function fetchJsonWithTimeout(url: string, timeoutMs: number): Promise<unknown | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function googleTranslate(
  text: string,
  sl: string,
  tl: 'hi' | 'en',
  client: 'gtx' | 'at' = 'gtx'
): Promise<{ text: string; roman?: string; detectedLang?: string } | null> {
  const host =
    client === 'gtx'
      ? 'https://translate.googleapis.com/translate_a/single'
      : 'https://translate.google.com/translate_a/single';
  const url = `${host}?client=${client}&sl=${sl}&tl=${tl}&dt=t&dt=rm&q=${encodeURIComponent(text)}`;
  const data = (await fetchJsonWithTimeout(url, 4000)) as unknown[] | null;
  if (!Array.isArray(data) || !Array.isArray(data[0])) return null;

  const segments = data[0] as unknown[][];
  const translated = segments
    .map((seg) => (typeof seg?.[0] === 'string' ? seg[0] : ''))
    .join('')
    .trim();

  // In dt=t&dt=rm responses, the final segment often carries [null, null, targetRoman, sourceRoman]
  let targetRoman = '';
  let sourceRoman = '';
  for (const seg of segments) {
    if (!Array.isArray(seg)) continue;
    if (typeof seg[2] === 'string' && seg[2].trim()) {
      targetRoman += (targetRoman ? ' ' : '') + seg[2].trim();
    }
    if (typeof seg[3] === 'string' && seg[3].trim()) {
      sourceRoman += (sourceRoman ? ' ' : '') + seg[3].trim();
    }
  }

  const detectedLang = typeof data[2] === 'string' ? data[2] : undefined;
  const roman = (targetRoman || sourceRoman || '').trim() || undefined;
  if (!translated && !roman) return null;
  return { text: translated || text, roman, detectedLang };
}

export async function googleInputToolsPhrase(text: string): Promise<string | null> {
  const trimmed = text.trim();
  if (!trimmed) return null;
  const url = `https://inputtools.google.com/request?text=${encodeURIComponent(
    trimmed
  )}&itc=hi-t-i0-und&num=1&cp=0&cs=1&ie=utf-8&oe=utf-8`;
  const data = (await fetchJsonWithTimeout(url, 3800)) as unknown[] | null;
  if (data?.[0] === 'SUCCESS' && Array.isArray(data[1])) {
    const first = (data[1] as unknown[])[0];
    if (Array.isArray(first) && Array.isArray(first[1]) && typeof first[1][0] === 'string') {
      return first[1][0];
    }
  }
  return null;
}

async function googleInputToolsWordsMap(words: string[]): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  const unique = Array.from(new Set(words.map((w) => w.trim()).filter(Boolean)));
  if (unique.length === 0) return map;
  const url = `https://inputtools.google.com/request?text=${encodeURIComponent(
    unique.join(',')
  )}&itc=hi-t-i0-und&num=1`;
  const data = (await fetchJsonWithTimeout(url, 3800)) as unknown[] | null;
  if (data?.[0] === 'SUCCESS' && Array.isArray(data[1])) {
    for (const item of data[1] as unknown[]) {
      if (
        Array.isArray(item) &&
        typeof item[0] === 'string' &&
        Array.isArray(item[1]) &&
        typeof item[1][0] === 'string'
      ) {
        map.set(item[0].toLowerCase(), item[1][0]);
      }
    }
  }
  return map;
}

async function myMemoryTranslate(
  text: string,
  from: 'en' | 'hi',
  to: 'en' | 'hi'
): Promise<string | null> {
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
    text
  )}&langpair=${from}|${to}&mt=1`;
  const data = (await fetchJsonWithTimeout(url, 4000)) as {
    responseStatus?: number;
    responseData?: { translatedText?: string };
    matches?: Array<{ translation?: string; 'created-by'?: string }>;
  } | null;
  if (!data || data.responseStatus !== 200) return null;

  const candidates = [
    data.responseData?.translatedText,
    ...(data.matches || [])
      .sort((a, b) => (a['created-by'] === 'MT!' ? -1 : b['created-by'] === 'MT!' ? 1 : 0))
      .map((m) => m.translation),
  ]
    .map((s) => s?.trim() || '')
    .filter(Boolean);

  for (const cand of candidates) {
    if (to === 'hi' && hasDevanagari(cand)) return cand;
    if (to === 'en' && !hasDevanagari(cand) && cand.toLowerCase() !== text.trim().toLowerCase()) {
      return cand;
    }
  }
  return null;
}

async function googleTranslateWithBackup(
  text: string,
  sl: string,
  tl: 'hi' | 'en',
  preferredClient: 'gtx' | 'at'
): Promise<{ text: string; roman?: string; detectedLang?: string } | null> {
  const primary = await googleTranslate(text, sl, tl, preferredClient);
  if (primary) return primary;
  const altClient = preferredClient === 'gtx' ? 'at' : 'gtx';
  return googleTranslate(text, sl, tl, altClient);
}

// Segment a Latin line into contiguous runs of 'hinglish' vs 'english' words, keeping exact delimiters
interface TextRun {
  kind: 'hinglish' | 'english' | 'other';
  text: string;
}

function splitMixedLatinRuns(line: string): TextRun[] {
  const parts = line.split(/([a-zA-Z]+(?:'[a-zA-Z]+)?)/g);
  const runs: TextRun[] = [];

  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (!part) continue;
    if (/^[a-zA-Z]+(?:'[a-zA-Z]+)?$/.test(part)) {
      const kind: 'hinglish' | 'english' = isPureEnglishWordInMix(part) ? 'english' : 'hinglish';
      const prev = runs[runs.length - 1];
      const prevPrev = runs[runs.length - 2];
      // Merge adjacent runs of the same language separated only by spaces
      if (prev && prev.kind === 'other' && /^\s+$/.test(prev.text) && prevPrev && prevPrev.kind === kind) {
        prevPrev.text += prev.text + part;
        runs.pop();
      } else {
        runs.push({ kind, text: part });
      }
    } else {
      runs.push({ kind: 'other', text: part });
    }
  }

  return runs;
}

async function transliterateHinglishPhraseToHindi(phrase: string): Promise<string> {
  const full = await googleInputToolsPhrase(phrase);
  if (full && hasDevanagari(full) && !/[a-zA-Z]{2,}/.test(full)) {
    return full;
  }
  const words = phrase.match(/[a-zA-Z]+/g) || [];
  if (words.length === 0) return phrase;
  const map = await googleInputToolsWordsMap(words);
  return phrase.replace(/[a-zA-Z]+/g, (w) => map.get(w.toLowerCase()) || w);
}

async function translateFreeLine(
  line: string,
  targetMode: Exclude<TranslationMode, 'off'>,
  preferredClient: 'gtx' | 'at'
): Promise<string> {
  const trimmed = line.trim();
  if (!trimmed || isUntranslatableText(trimmed)) return line;

  const { masked, spans } = protectSpecialSpans(trimmed);
  const lang = classifyTextLanguage(masked);

  let result = masked;

  if (targetMode === 'hindi') {
    if (lang === 'devanagari') {
      return line;
    }

    if (lang === 'english') {
      const expanded = expandEnglishSms(masked);
      const gOut = await googleTranslateWithBackup(expanded, 'en', 'hi', preferredClient);
      if (gOut && hasDevanagari(gOut.text)) {
        result = gOut.text;
      } else {
        const mmOut = await myMemoryTranslate(expanded, 'en', 'hi');
        if (mmOut && hasDevanagari(mmOut)) {
          result = mmOut;
        }
      }
      return restoreSpecialSpans(result, spans);
    }

    if (lang === 'hinglish') {
      const expanded = expandHinglishShorthand(masked);
      const dev = await transliterateHinglishPhraseToHindi(expanded);
      if (hasDevanagari(dev)) {
        result = dev;
      }
      return restoreSpecialSpans(result, spans);
    }

    if (lang === 'mixed_hinglish_english') {
      const expanded = expandHinglishShorthand(masked);
      const runs = splitMixedLatinRuns(expanded);
      const converted = await Promise.all(
        runs.map(async (run) => {
          if (run.kind === 'other') return run.text;
          if (run.kind === 'hinglish') {
            return transliterateHinglishPhraseToHindi(run.text);
          }
          // Translate English segment cleanly to Hindi meaning
          const gOut = await googleTranslateWithBackup(run.text, 'en', 'hi', preferredClient);
          if (gOut && hasDevanagari(gOut.text)) return gOut.text;
          const mmOut = await myMemoryTranslate(run.text, 'en', 'hi');
          if (mmOut && hasDevanagari(mmOut)) return mmOut;
          return run.text;
        })
      );
      const joined = converted.join('');
      if (hasDevanagari(joined)) {
        result = joined;
      }
      return restoreSpecialSpans(result, spans);
    }

    // mixed_dev_latin: keep Devanagari spans intact, convert/translate only Latin spans safely by index
    const segments = masked.split(/([a-zA-Z]+(?:'[a-zA-Z]+)?(?:\s+[a-zA-Z]+(?:'[a-zA-Z]+)?)*)/g);
    const outSegments = await Promise.all(
      segments.map(async (seg) => {
        if (!seg || !/[a-zA-Z]{2,}/.test(seg)) return seg;
        const segLang = classifyTextLanguage(seg);
        if (segLang === 'hinglish') {
          return transliterateHinglishPhraseToHindi(expandHinglishShorthand(seg));
        }
        if (segLang === 'mixed_hinglish_english') {
          const runs = splitMixedLatinRuns(expandHinglishShorthand(seg));
          const sub = await Promise.all(
            runs.map(async (r) => {
              if (r.kind === 'other') return r.text;
              if (r.kind === 'hinglish') return transliterateHinglishPhraseToHindi(r.text);
              const g = await googleTranslateWithBackup(r.text, 'en', 'hi', preferredClient);
              return g && hasDevanagari(g.text) ? g.text : r.text;
            })
          );
          return sub.join('');
        }
        const g = await googleTranslateWithBackup(expandEnglishSms(seg), 'en', 'hi', preferredClient);
        if (g && hasDevanagari(g.text)) return g.text;
        const mm = await myMemoryTranslate(seg, 'en', 'hi');
        return mm && hasDevanagari(mm) ? mm : seg;
      })
    );
    result = outSegments.join('');
    return restoreSpecialSpans(result, spans);
  }

  if (targetMode === 'english') {
    if (lang === 'english') {
      // Only probe Google auto-detect if none of the words matched our English list (e.g. rare Hinglish slang)
      const tokens = masked.toLowerCase().match(/[a-z]+/g) || [];
      const hasKnownEnglish = tokens.some((t) => COMMON_ENGLISH_WORDS.has(t));
      if (!hasKnownEnglish && tokens.length > 0 && tokens.length <= 5) {
        const probe = await googleTranslateWithBackup(masked, 'auto', 'en', preferredClient);
        if (
          probe &&
          probe.detectedLang &&
          probe.detectedLang !== 'en' &&
          !hasDevanagari(probe.text) &&
          probe.text.toLowerCase() !== masked.toLowerCase()
        ) {
          return restoreSpecialSpans(probe.text, spans);
        }
      }
      return line;
    }

    let sourceForEnglish = masked;
    if (lang === 'hinglish') {
      const expanded = expandHinglishShorthand(masked);
      const dev = await transliterateHinglishPhraseToHindi(expanded);
      sourceForEnglish = hasDevanagari(dev) ? dev : expanded;
    } else if (lang === 'mixed_hinglish_english') {
      // Convert only Hinglish runs to Devanagari while keeping real English words verbatim for optimal context!
      const expanded = expandHinglishShorthand(masked);
      const runs = splitMixedLatinRuns(expanded);
      const hybrid = await Promise.all(
        runs.map(async (run) => {
          if (run.kind === 'hinglish') {
            return transliterateHinglishPhraseToHindi(run.text);
          }
          return run.text;
        })
      );
      sourceForEnglish = hybrid.join('');
    }

    const gOut = await googleTranslateWithBackup(
      sourceForEnglish,
      hasDevanagari(sourceForEnglish) ? 'hi' : 'auto',
      'en',
      preferredClient
    );
    if (gOut && gOut.text && !hasDevanagari(gOut.text)) {
      return restoreSpecialSpans(gOut.text, spans);
    }

    const mmOut = await myMemoryTranslate(sourceForEnglish, 'hi', 'en');
    if (mmOut && !hasDevanagari(mmOut)) {
      return restoreSpecialSpans(mmOut, spans);
    }

    return line;
  }

  // targetMode === 'hinglish'
  if (lang === 'hinglish' || lang === 'mixed_hinglish_english') {
    return line;
  }

  if (lang === 'devanagari' || lang === 'mixed_dev_latin') {
    const gRoman = await googleTranslateWithBackup(masked, 'hi', 'en', preferredClient);
    // Notice: when sl=hi&tl=en&dt=rm, segment[3] is the exact neural romanization of the Hindi source!
    if (gRoman?.roman && !hasDevanagari(gRoman.roman)) {
      return restoreSpecialSpans(cleanRomanHindi(gRoman.roman), spans);
    }
    return restoreSpecialSpans(devanagariToHinglish(masked), spans);
  }

  // Pure English -> natural Roman Hinglish
  const expanded = expandEnglishSms(masked);
  const gHi = await googleTranslateWithBackup(expanded, 'en', 'hi', preferredClient);
  if (gHi) {
    if (gHi.roman && !hasDevanagari(gHi.roman) && gHi.roman.toLowerCase() !== expanded.toLowerCase()) {
      return restoreSpecialSpans(cleanRomanHindi(gHi.roman), spans);
    }
    if (hasDevanagari(gHi.text)) {
      return restoreSpecialSpans(devanagariToHinglish(gHi.text), spans);
    }
  }

  const mmHi = await myMemoryTranslate(expanded, 'en', 'hi');
  if (mmHi && hasDevanagari(mmHi)) {
    return restoreSpecialSpans(devanagariToHinglish(mmHi), spans);
  }

  return line;
}

export async function runFreeTranslationPipeline(
  text: string,
  targetMode: TranslationMode,
  preferredClient: 'gtx' | 'at' = 'gtx'
): Promise<{ text: string; translated: boolean }> {
  const clean = text.trim();
  if (!clean || targetMode === 'off' || isUntranslatableText(clean)) {
    return { text, translated: false };
  }

  const lines = text.split('\n');
  const translatedLines = await Promise.all(
    lines.map((line) => translateFreeLine(line, targetMode, preferredClient))
  );
  const output = translatedLines.join('\n').trim();
  if (!output || output === clean) {
    return { text: clean, translated: false };
  }
  return { text: output, translated: true };
}
