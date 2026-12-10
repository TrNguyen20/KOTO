export type KanaGroupId = 'gojuon' | 'dakuten' | 'yoon' | 'special';
export type KanaScriptMode = 'hiragana' | 'katakana' | 'both';

export interface KanaEntry {
  id: string;
  hiragana: string;
  katakana: string;
  romaji: string;
  group: 'gojuon' | 'dakuten' | 'yoon';
  rowKey: string;
  rowLabel: string;
  colIdx?: number; // 0:a, 1:i, 2:u, 3:e, 4:o
  baseHira?: string;
  baseKata?: string;
  diacritic?: 'dakuten' | 'handakuten';
  ttsHira?: string;
  ttsKata?: string;
  exampleWordHira: string;
  exampleWordKata: string;
  exampleRomaji: string;
  exampleVi: string;
  exampleEn: string;
  tipVi: string;
  tipEn: string;
}

export interface KanaSpecialRule {
  id: string;
  symbolHira: string;
  symbolKata: string;
  titleVi: string;
  titleEn: string;
  subtitleVi: string;
  subtitleEn: string;
  explanationVi: string;
  explanationEn: string;
  pairs: {
    id: string;
    leftJp: string;
    leftRomaji: string;
    leftVi: string;
    leftEn: string;
    rightJp: string;
    rightRomaji: string;
    rightVi: string;
    rightEn: string;
  }[];
}

export interface KanaConfusedGroup {
  pairKey: string;
  script: 'hiragana' | 'katakana';
  chars: { char: string; romaji: string }[];
  titleVi: string;
  titleEn: string;
  ruleVi: string;
  ruleEn: string;
}

export interface KanaQuizQuestion {
  id: string;
  mode: 'listen' | 'romaji-to-kana' | 'kana-to-romaji' | 'confused';
  script: 'hiragana' | 'katakana';
  promptVi: string;
  promptEn: string;
  displayPrompt: string;
  ttsText: string;
  options: { label: string; sub?: string }[];
  correctIdx: number;
  targetChar: string;
  targetReading: string;
  targetCounterpart: string;
  pairKey?: string;
  explanationVi: string;
  explanationEn: string;
}

export const KANA_GOJUON_ROWS: { key: string; label: string }[] = [
  { key: 'a', label: 'あ / ア' },
  { key: 'k', label: 'か / カ' },
  { key: 's', label: 'さ / サ' },
  { key: 't', label: 'た / タ' },
  { key: 'n', label: 'な / ナ' },
  { key: 'h', label: 'は / ハ' },
  { key: 'm', label: 'ま / マ' },
  { key: 'y', label: 'や / ヤ' },
  { key: 'r', label: 'ら / ラ' },
  { key: 'w', label: 'わ / ワ' },
  { key: 'nn', label: 'ん / ン' },
];

export const KANA_VOWEL_COLS = ['a', 'i', 'u', 'e', 'o'] as const;

export const KANA_GOJUON: KanaEntry[] = [
  // Row A
  {
    id: 'goj-a',
    hiragana: 'あ',
    katakana: 'ア',
    romaji: 'a',
    group: 'gojuon',
    rowKey: 'a',
    rowLabel: 'あ・ア',
    colIdx: 0,
    exampleWordHira: 'あさ (asa)',
    exampleWordKata: 'アイス (aisu)',
    exampleRomaji: 'asa / aisu',
    exampleVi: 'buổi sáng / kem',
    exampleEn: 'morning / ice cream',
    tipVi: 'Đọc mở miệng tự nhiên như "a" tiếng Việt.',
    tipEn: 'Open "a" as in "father", short and crisp.',
  },
  {
    id: 'goj-i',
    hiragana: 'い',
    katakana: 'イ',
    romaji: 'i',
    group: 'gojuon',
    rowKey: 'a',
    rowLabel: 'あ・ア',
    colIdx: 1,
    exampleWordHira: 'いぬ (inu)',
    exampleWordKata: 'イベント (ibento)',
    exampleRomaji: 'inu / ibento',
    exampleVi: 'con chó / sự kiện',
    exampleEn: 'dog / event',
    tipVi: 'Đọc gọn như "i", khóe miệng hơi kéo ngang.',
    tipEn: 'Short "ee" as in "see", without diphthong glide.',
  },
  {
    id: 'goj-u',
    hiragana: 'う',
    katakana: 'ウ',
    romaji: 'u',
    group: 'gojuon',
    rowKey: 'a',
    rowLabel: 'あ・ア',
    colIdx: 2,
    exampleWordHira: 'うみ (umi)',
    exampleWordKata: 'ウイスキー (uisukī)',
    exampleRomaji: 'umi / uisukī',
    exampleVi: 'biển / rượu whisky',
    exampleEn: 'sea / whisky',
    tipVi: 'Môi thả lỏng, không chu tròn quá mức như "u" tiếng Việt.',
    tipEn: 'Unrounded relaxed "oo", lips stay neutral.',
  },
  {
    id: 'goj-e',
    hiragana: 'え',
    katakana: 'エ',
    romaji: 'e',
    group: 'gojuon',
    rowKey: 'a',
    rowLabel: 'あ・ア',
    colIdx: 3,
    exampleWordHira: 'えき (eki)',
    exampleWordKata: 'エアコン (eakon)',
    exampleRomaji: 'eki / eakon',
    exampleVi: 'nhà ga / điều hòa',
    exampleEn: 'station / air conditioner',
    tipVi: 'Giữa âm "e" và "ê" nhẹ nhàng, không kéo dài.',
    tipEn: 'Clean "e" as in "bed".',
  },
  {
    id: 'goj-o',
    hiragana: 'お',
    katakana: 'オ',
    romaji: 'o',
    group: 'gojuon',
    rowKey: 'a',
    rowLabel: 'あ・ア',
    colIdx: 4,
    exampleWordHira: 'おちゃ (ocha)',
    exampleWordKata: 'オレンジ (orenji)',
    exampleRomaji: 'ocha / orenji',
    exampleVi: 'trà / quả cam',
    exampleEn: 'tea / orange',
    tipVi: 'Môi hơi tròn, đọc gọn "ô" nhẹ, tránh lẫn với nét chữ あ.',
    tipEn: 'Rounded "o" as in "more", shorter and crisper.',
  },

  // Row K
  {
    id: 'goj-ka',
    hiragana: 'か',
    katakana: 'カ',
    romaji: 'ka',
    group: 'gojuon',
    rowKey: 'k',
    rowLabel: 'か・カ',
    colIdx: 0,
    exampleWordHira: 'かさ (kasa)',
    exampleWordKata: 'カメラ (kamera)',
    exampleRomaji: 'kasa / kamera',
    exampleVi: 'cái ô / máy ảnh',
    exampleEn: 'umbrella / camera',
    tipVi: 'Hiragana か có thêm 1 dấu phẩy bên phải so với Katakana カ.',
    tipEn: 'Hiragana か adds a small tick on the right compared to カ.',
  },
  {
    id: 'goj-ki',
    hiragana: 'き',
    katakana: 'キ',
    romaji: 'ki',
    group: 'gojuon',
    rowKey: 'k',
    rowLabel: 'か・カ',
    colIdx: 1,
    exampleWordHira: 'きって (kitte)',
    exampleWordKata: 'キー (kī)',
    exampleRomaji: 'kitte / kī',
    exampleVi: 'tem thư / chìa khóa',
    exampleEn: 'postage stamp / key',
    tipVi: 'Nét móc dưới của き thường tách rời trong chữ viết tay (4 nét).',
    tipEn: 'In handwriting, き has 4 strokes with an open bottom curve.',
  },
  {
    id: 'goj-ku',
    hiragana: 'く',
    katakana: 'ク',
    romaji: 'ku',
    group: 'gojuon',
    rowKey: 'k',
    rowLabel: 'か・カ',
    colIdx: 2,
    exampleWordHira: 'くつ (kutsu)',
    exampleWordKata: 'クラス (kurasu)',
    exampleRomaji: 'kutsu / kurasu',
    exampleVi: 'giày / lớp học',
    exampleEn: 'shoes / class',
    tipVi: 'く hình mỏ chim viết 1 nét; ク không có nét gạch ngang xuyên qua như ケ.',
    tipEn: 'く is a single stroke; ク has 2 strokes without the middle bar of タ.',
  },
  {
    id: 'goj-ke',
    hiragana: 'け',
    katakana: 'ケ',
    romaji: 'ke',
    group: 'gojuon',
    rowKey: 'k',
    rowLabel: 'か・カ',
    colIdx: 3,
    exampleWordHira: 'けさ (kesa)',
    exampleWordKata: 'ケーキ (kēki)',
    exampleRomaji: 'kesa / kēki',
    exampleVi: 'sáng nay / bánh ngọt',
    exampleEn: 'this morning / cake',
    tipVi: 'Phân biệt ケ (ke) với ク (ku) nhờ nét ngang dài và nét phẩy giữa.',
    tipEn: 'Distinguish ケ (ke) from ク (ku) by the long crossbar.',
  },
  {
    id: 'goj-ko',
    hiragana: 'こ',
    katakana: 'コ',
    romaji: 'ko',
    group: 'gojuon',
    rowKey: 'k',
    rowLabel: 'か・カ',
    colIdx: 4,
    exampleWordHira: 'こども (kodomo)',
    exampleWordKata: 'コーヒー (kōhī)',
    exampleRomaji: 'kodomo / kōhī',
    exampleVi: 'trẻ em / cà phê',
    exampleEn: 'child / coffee',
    tipVi: 'こ gồm 2 nét nằm ngang song song; コ mở về bên trái.',
    tipEn: 'こ has two horizontal curves; コ opens strictly to the left.',
  },

  // Row S
  {
    id: 'goj-sa',
    hiragana: 'さ',
    katakana: 'サ',
    romaji: 'sa',
    group: 'gojuon',
    rowKey: 's',
    rowLabel: 'さ・サ',
    colIdx: 0,
    exampleWordHira: 'さくら (sakura)',
    exampleWordKata: 'サラダ (sarada)',
    exampleRomaji: 'sakura / sarada',
    exampleVi: 'hoa anh đào / salad',
    exampleEn: 'cherry blossom / salad',
    tipVi: 'さ chỉ có 1 nét ngang ở trên (き có 2 nét ngang).',
    tipEn: 'さ has only 1 top horizontal bar (き has 2).',
  },
  {
    id: 'goj-shi',
    hiragana: 'し',
    katakana: 'シ',
    romaji: 'shi',
    group: 'gojuon',
    rowKey: 's',
    rowLabel: 'さ・サ',
    colIdx: 1,
    exampleWordHira: 'しろ (shiro)',
    exampleWordKata: 'シャツ (shatsu)',
    exampleRomaji: 'shiro / shatsu',
    exampleVi: 'màu trắng / áo sơ mi',
    exampleEn: 'white / shirt',
    tipVi: 'Đọc "shi" (lưỡi cong nhẹ). シ viết 2 chấm dọc và nét hất TỪ DƯỚI LÊN.',
    tipEn: 'Pronounced "shi". Katakana シ sweeps UPWARD from bottom-left.',
  },
  {
    id: 'goj-su',
    hiragana: 'す',
    katakana: 'ス',
    romaji: 'su',
    group: 'gojuon',
    rowKey: 's',
    rowLabel: 'さ・サ',
    colIdx: 2,
    exampleWordHira: 'すし (sushi)',
    exampleWordKata: 'スポーツ (supōtsu)',
    exampleRomaji: 'sushi / supōtsu',
    exampleVi: 'món sushi / thể thao',
    exampleEn: 'sushi / sports',
    tipVi: 'Âm "u" ở す đọc rất nhẹ khi đứng cuối hoặc giữa âm vô thanh.',
    tipEn: 'The "u" in す is light and often devoiced at word endings.',
  },
  {
    id: 'goj-se',
    hiragana: 'せ',
    katakana: 'セ',
    romaji: 'se',
    group: 'gojuon',
    rowKey: 's',
    rowLabel: 'さ・サ',
    colIdx: 3,
    exampleWordHira: 'せんせい (sensei)',
    exampleWordKata: 'セーター (sētā)',
    exampleRomaji: 'sensei / sētā',
    exampleVi: 'giáo viên / áo len',
    exampleEn: 'teacher / sweater',
    tipVi: 'せ và セ có hình dáng gần giống nhau, giúp ghi nhớ rất nhanh.',
    tipEn: 'せ and セ share a nearly identical frame, easy to pair.',
  },
  {
    id: 'goj-so',
    hiragana: 'そ',
    katakana: 'ソ',
    romaji: 'so',
    group: 'gojuon',
    rowKey: 's',
    rowLabel: 'さ・サ',
    colIdx: 4,
    exampleWordHira: 'そら (sora)',
    exampleWordKata: 'ソファー (sofā)',
    exampleRomaji: 'sora / sofā',
    exampleVi: 'bầu trời / ghế sofa',
    exampleEn: 'sky / sofa',
    tipVi: 'Katakana ソ: chấm trái hơi đứng, nét dài kéo TỪ TRÊN XUỐNG (khác ン).',
    tipEn: 'Katakana ソ drops DOWNWARD from top-right (unlike ン).',
  },

  // Row T
  {
    id: 'goj-ta',
    hiragana: 'た',
    katakana: 'タ',
    romaji: 'ta',
    group: 'gojuon',
    rowKey: 't',
    rowLabel: 'た・タ',
    colIdx: 0,
    exampleWordHira: 'たまご (tamago)',
    exampleWordKata: 'タクシー (takushī)',
    exampleRomaji: 'tamago / takushī',
    exampleVi: 'trứng gà / xe taxi',
    exampleEn: 'egg / taxi',
    tipVi: 'た là sự kết hợp chữ thập 十 và chữ こ bên phải.',
    tipEn: 'た combines a left cross with a small こ on the right.',
  },
  {
    id: 'goj-chi',
    hiragana: 'ち',
    katakana: 'チ',
    romaji: 'chi',
    group: 'gojuon',
    rowKey: 't',
    rowLabel: 'た・タ',
    colIdx: 1,
    exampleWordHira: 'ちず (chizu)',
    exampleWordKata: 'チーズ (chīzu)',
    exampleRomaji: 'chizu / chīzu',
    exampleVi: 'bản đồ / phô mai',
    exampleEn: 'map / cheese',
    tipVi: 'Đọc "chi" (không đọc "ti"). ち quay bụng sang phải (ngược với さ).',
    tipEn: 'Pronounced "chi" (as in cheese). ち curves right, opposite to さ.',
  },
  {
    id: 'goj-tsu',
    hiragana: 'つ',
    katakana: 'ツ',
    romaji: 'tsu',
    group: 'gojuon',
    rowKey: 't',
    rowLabel: 'た・タ',
    colIdx: 2,
    exampleWordHira: 'つくえ (tsukue)',
    exampleWordKata: 'ツアー (tsuā)',
    exampleRomaji: 'tsukue / tsuā',
    exampleVi: 'cái bàn / chuyến du lịch',
    exampleEn: 'desk / tour',
    tipVi: 'Đọc bật hơi "ts+u". ツ có 2 chấm trên cùng hàng ngang và nét kéo XUỐNG.',
    tipEn: 'Voiceless "ts+u". ツ has top ticks aligned horizontally and strokes DOWN.',
  },
  {
    id: 'goj-te',
    hiragana: 'て',
    katakana: 'テ',
    romaji: 'te',
    group: 'gojuon',
    rowKey: 't',
    rowLabel: 'た・タ',
    colIdx: 3,
    exampleWordHira: 'てがみ (tegami)',
    exampleWordKata: 'テスト (tesuto)',
    exampleRomaji: 'tegami / tesuto',
    exampleVi: 'bức thư / bài kiểm tra',
    exampleEn: 'letter / test',
    tipVi: 'て viết gọn bằng 1 nét liên tục; テ gồm 2 nét ngang + 1 nét phẩy.',
    tipEn: 'て is a single fluid stroke; テ has two top bars and a downward curve.',
  },
  {
    id: 'goj-to',
    hiragana: 'と',
    katakana: 'ト',
    romaji: 'to',
    group: 'gojuon',
    rowKey: 't',
    rowLabel: 'た・タ',
    colIdx: 4,
    exampleWordHira: 'とけい (tokei)',
    exampleWordKata: 'トイレ (toire)',
    exampleRomaji: 'tokei / toire',
    exampleVi: 'đồng hồ / nhà vệ sinh',
    exampleEn: 'clock / toilet',
    tipVi: 'Không bật hơi mạnh như "thô" tiếng Việt, đọc nhẹ "tô".',
    tipEn: 'Unaspirated crisp "to".',
  },

  // Row N
  {
    id: 'goj-na',
    hiragana: 'な',
    katakana: 'ナ',
    romaji: 'na',
    group: 'gojuon',
    rowKey: 'n',
    rowLabel: 'な・ナ',
    colIdx: 0,
    exampleWordHira: 'なつ (natsu)',
    exampleWordKata: 'ナイフ (naifu)',
    exampleRomaji: 'natsu / naifu',
    exampleVi: 'mùa hè / con dao',
    exampleEn: 'summer / knife',
    tipVi: 'Chữ な 4 nét: viết chữ thập nghiêng trước, rồi phẩy nhỏ và vòng đuôi.',
    tipEn: 'な has 4 strokes: cross first, top-right tick, then looped tail.',
  },
  {
    id: 'goj-ni',
    hiragana: 'に',
    katakana: 'ニ',
    romaji: 'ni',
    group: 'gojuon',
    rowKey: 'n',
    rowLabel: 'な・ナ',
    colIdx: 1,
    exampleWordHira: 'にほん (nihon)',
    exampleWordKata: 'ニュース (nyūsu)',
    exampleRomaji: 'nihon / nyūsu',
    exampleVi: 'Nhật Bản / tin tức',
    exampleEn: 'Japan / news',
    tipVi: 'に gồm nét sổ trái + こ bên phải; Katakana ニ là số hai (二).',
    tipEn: 'に pairs a vertical stroke with こ; Katakana ニ looks like kanji 二.',
  },
  {
    id: 'goj-nu',
    hiragana: 'ぬ',
    katakana: 'ヌ',
    romaji: 'nu',
    group: 'gojuon',
    rowKey: 'n',
    rowLabel: 'な・ナ',
    colIdx: 2,
    exampleWordHira: 'ぬいぐるみ (nuigurumi)',
    exampleWordKata: 'ヌードル (nūdoru)',
    exampleRomaji: 'nuigurumi / nūdoru',
    exampleVi: 'thú nhồi bông / mì ăn liền',
    exampleEn: 'plush toy / noodle',
    tipVi: 'Phân biệt ぬ (nu) có vòng tròn xoắn ở đuôi, còn め (me) không có vòng xoắn.',
    tipEn: 'ぬ ends with a small loop at the tail; め ends cleanly without a loop.',
  },
  {
    id: 'goj-ne',
    hiragana: 'ね',
    katakana: 'ネ',
    romaji: 'ne',
    group: 'gojuon',
    rowKey: 'n',
    rowLabel: 'な・ナ',
    colIdx: 3,
    exampleWordHira: 'ねこ (neko)',
    exampleWordKata: 'ネクタイ (nekutai)',
    exampleRomaji: 'neko / nekutai',
    exampleVi: 'con mèo / cà vạt',
    exampleEn: 'cat / necktie',
    tipVi: 'ね có vòng tròn ở đuôi giống con mèo cuộn đuôi (phân biệt với れ, わ).',
    tipEn: 'ね ends in a curled loop (unlike れ which flicks up or わ which curves).',
  },
  {
    id: 'goj-no',
    hiragana: 'の',
    katakana: 'ノ',
    romaji: 'no',
    group: 'gojuon',
    rowKey: 'n',
    rowLabel: 'な・ナ',
    colIdx: 4,
    exampleWordHira: 'のみもの (nomimono)',
    exampleWordKata: 'ノート (nōto)',
    exampleRomaji: 'nomimono / nōto',
    exampleVi: 'đồ uống / quyển vở',
    exampleEn: 'beverage / notebook',
    tipVi: 'の viết 1 nét xoắn tròn cực kỳ phổ biến làm trợ từ sở hữu.',
    tipEn: 'Single curved stroke の, very frequent as the possessive particle.',
  },

  // Row H
  {
    id: 'goj-ha',
    hiragana: 'は',
    katakana: 'ハ',
    romaji: 'ha',
    group: 'gojuon',
    rowKey: 'h',
    rowLabel: 'は・ハ',
    colIdx: 0,
    ttsHira: 'はな',
    exampleWordHira: 'はな (hana)',
    exampleWordKata: 'ハンカチ (hankachi)',
    exampleRomaji: 'hana / hankachi',
    exampleVi: 'bông hoa / khăn tay',
    exampleEn: 'flower / handkerchief',
    tipVi: 'Đọc "ha", nhưng khi làm trợ từ chủ đề đứng sau danh từ thì đọc là "wa".',
    tipEn: 'Read "ha" in words, but pronounced "wa" when used as the topic particle.',
  },
  {
    id: 'goj-hi',
    hiragana: 'ひ',
    katakana: 'ヒ',
    romaji: 'hi',
    group: 'gojuon',
    rowKey: 'h',
    rowLabel: 'は・ハ',
    colIdx: 1,
    exampleWordHira: 'ひこうき (hikōki)',
    exampleWordKata: 'ヒント (hinto)',
    exampleRomaji: 'hikōki / hinto',
    exampleVi: 'máy bay / gợi ý',
    exampleEn: 'airplane / hint',
    tipVi: 'ひ giống khuôn miệng cười ("hi"); ヒ giống chữ cái h nghiêng.',
    tipEn: 'ひ looks like a smiling mouth; ヒ resembles a tilted corner.',
  },
  {
    id: 'goj-fu',
    hiragana: 'ふ',
    katakana: 'フ',
    romaji: 'fu',
    group: 'gojuon',
    rowKey: 'h',
    rowLabel: 'は・ハ',
    colIdx: 2,
    exampleWordHira: 'ふゆ (fuyu)',
    exampleWordKata: 'フォーク (fōku)',
    exampleRomaji: 'fuyu / fōku',
    exampleVi: 'mùa đông / cái nĩa',
    exampleEn: 'winter / fork',
    tipVi: 'Thổi hơi nhẹ giữa hai môi khép hờ (giữa "fu" và "hu"), không cắn môi dưới.',
    tipEn: 'Bilabial "fu" — blow gently between both lips without biting the lower lip.',
  },
  {
    id: 'goj-he',
    hiragana: 'へ',
    katakana: 'ヘ',
    romaji: 'he',
    group: 'gojuon',
    rowKey: 'h',
    rowLabel: 'は・ハ',
    colIdx: 3,
    ttsHira: 'へや',
    exampleWordHira: 'へや (heya)',
    exampleWordKata: 'ヘルメット (herumetto)',
    exampleRomaji: 'heya / herumetto',
    exampleVi: 'căn phòng / mũ bảo hiểm',
    exampleEn: 'room / helmet',
    tipVi: 'Hiragana へ và Katakana ヘ gần như giống hệt nhau (1 nét). Khi làm trợ từ hướng đọc là "e".',
    tipEn: 'へ and ヘ look nearly identical; read "e" as the directional particle.',
  },
  {
    id: 'goj-ho',
    hiragana: 'ほ',
    katakana: 'ホ',
    romaji: 'ho',
    group: 'gojuon',
    rowKey: 'h',
    rowLabel: 'は・ハ',
    colIdx: 4,
    exampleWordHira: 'ほん (hon)',
    exampleWordKata: 'ホテル (hoteru)',
    exampleRomaji: 'hon / hoteru',
    exampleVi: 'quyển sách / khách sạn',
    exampleEn: 'book / hotel',
    tipVi: 'ほ có 2 nét ngang bên phải và nét dọc KHÔNG xuyên lên trên cùng.',
    tipEn: 'ほ has two right horizontal bars and its vertical stroke stops at the top bar.',
  },

  // Row M
  {
    id: 'goj-ma',
    hiragana: 'ま',
    katakana: 'マ',
    romaji: 'ma',
    group: 'gojuon',
    rowKey: 'm',
    rowLabel: 'ま・マ',
    colIdx: 0,
    exampleWordHira: 'まど (mado)',
    exampleWordKata: 'マスク (masuku)',
    exampleRomaji: 'mado / masuku',
    exampleVi: 'cửa sổ / khẩu trang',
    exampleEn: 'window / mask',
    tipVi: 'Khác với ほ, chữ ま có nét dọc XUYÊN LÊN trên nét ngang thứ nhất.',
    tipEn: 'Unlike ほ, ま crosses above its top horizontal bar.',
  },
  {
    id: 'goj-mi',
    hiragana: 'み',
    katakana: 'ミ',
    romaji: 'mi',
    group: 'gojuon',
    rowKey: 'm',
    rowLabel: 'ま・マ',
    colIdx: 1,
    exampleWordHira: 'みず (mizu)',
    exampleWordKata: 'ミルク (miruku)',
    exampleRomaji: 'mizu / miruku',
    exampleVi: 'nước / sữa',
    exampleEn: 'water / milk',
    tipVi: 'ミ gồm 3 nét chéo song song tượng trưng cho số 3 (mi = 3 trong đếm Nhật cổ).',
    tipEn: 'Katakana ミ has 3 slanted bars (remember "mi" = 3 in Japanese).',
  },
  {
    id: 'goj-mu',
    hiragana: 'む',
    katakana: 'ム',
    romaji: 'mu',
    group: 'gojuon',
    rowKey: 'm',
    rowLabel: 'ま・マ',
    colIdx: 2,
    exampleWordHira: 'むし (mushi)',
    exampleWordKata: 'ムービー (mūbī)',
    exampleRomaji: 'mushi / mūbī',
    exampleVi: 'côn trùng / phim ảnh',
    exampleEn: 'insect / movie',
    tipVi: 'む có vòng tròn nhỏ ở giữa và 1 dấu chấm bên phải.',
    tipEn: 'む loops in the center and finishes with a dot on the right.',
  },
  {
    id: 'goj-me',
    hiragana: 'め',
    katakana: 'メ',
    romaji: 'me',
    group: 'gojuon',
    rowKey: 'm',
    rowLabel: 'ま・マ',
    colIdx: 3,
    exampleWordHira: 'めがね (megane)',
    exampleWordKata: 'メモ (memo)',
    exampleRomaji: 'megane / memo',
    exampleVi: 'kính mắt / ghi chú',
    exampleEn: 'glasses / memo',
    tipVi: 'め trông giống chữ ぬ nhưng KHÔNG có vòng xoắn đuôi.',
    tipEn: 'め shares the body of ぬ without the trailing loop.',
  },
  {
    id: 'goj-mo',
    hiragana: 'も',
    katakana: 'モ',
    romaji: 'mo',
    group: 'gojuon',
    rowKey: 'm',
    rowLabel: 'ま・マ',
    colIdx: 4,
    exampleWordHira: 'もり (mori)',
    exampleWordKata: 'モデル (moderu)',
    exampleRomaji: 'mori / moderu',
    exampleVi: 'khu rừng / người mẫu',
    exampleEn: 'forest / model',
    tipVi: 'Với chữ も, viết nét cong dọc (lưỡi câu) TRƯỚC rồi mới gạch 2 nét ngang.',
    tipEn: 'For も, write the vertical hook FIRST, then add the two crossbars.',
  },

  // Row Y
  {
    id: 'goj-ya',
    hiragana: 'や',
    katakana: 'ヤ',
    romaji: 'ya',
    group: 'gojuon',
    rowKey: 'y',
    rowLabel: 'や・ヤ',
    colIdx: 0,
    exampleWordHira: 'やま (yama)',
    exampleWordKata: 'ヤング (yangu)',
    exampleRomaji: 'yama / yangu',
    exampleVi: 'ngọn núi / trẻ trung',
    exampleEn: 'mountain / young',
    tipVi: 'Hàng や chỉ có 3 âm (ya, yu, yo); dạng thu nhỏ ゃ dùng để ghép âm Yōon.',
    tipEn: 'Y-row has 3 syllables (ya, yu, yo); small ゃ forms Yōon digraphs.',
  },
  {
    id: 'goj-yu',
    hiragana: 'ゆ',
    katakana: 'ユ',
    romaji: 'yu',
    group: 'gojuon',
    rowKey: 'y',
    rowLabel: 'や・ヤ',
    colIdx: 2,
    exampleWordHira: 'ゆき (yuki)',
    exampleWordKata: 'ユニフォーム (yunifōmu)',
    exampleRomaji: 'yuki / yunifōmu',
    exampleVi: 'tuyết / đồng phục',
    exampleEn: 'snow / uniform',
    tipVi: 'Katakana ユ có nét đáy dài nhô hẳn sang bên phải (khác コ).',
    tipEn: 'Katakana ユ extends its bottom line cleanly past the right edge (unlike コ).',
  },
  {
    id: 'goj-yo',
    hiragana: 'よ',
    katakana: 'ヨ',
    romaji: 'yo',
    group: 'gojuon',
    rowKey: 'y',
    rowLabel: 'や・ヤ',
    colIdx: 4,
    exampleWordHira: 'よる (yoru)',
    exampleWordKata: 'ヨーロッパ (yōroppa)',
    exampleRomaji: 'yoru / yōroppa',
    exampleVi: 'ban đêm / châu Âu',
    exampleEn: 'night / Europe',
    tipVi: 'よ viết nét ngang ngắn bên phải TRƯỚC, rồi kéo thẳng xuống vòng đuôi.',
    tipEn: 'Write the small horizontal tick of よ FIRST, then the vertical loop.',
  },

  // Row R
  {
    id: 'goj-ra',
    hiragana: 'ら',
    katakana: 'ラ',
    romaji: 'ra',
    group: 'gojuon',
    rowKey: 'r',
    rowLabel: 'ら・ラ',
    colIdx: 0,
    exampleWordHira: 'らいねん (rainen)',
    exampleWordKata: 'ラジオ (rajio)',
    exampleRomaji: 'rainen / rajio',
    exampleVi: 'năm sau / đài radio',
    exampleEn: 'next year / radio',
    tipVi: 'Âm R tiếng Nhật chạm đầu lưỡi nhẹ lên lợi (lai giữa R và L, không rung lưỡi).',
    tipEn: 'Japanese R is a single light alveolar tap (between R, L, and soft D).',
  },
  {
    id: 'goj-ri',
    hiragana: 'り',
    katakana: 'リ',
    romaji: 'ri',
    group: 'gojuon',
    rowKey: 'r',
    rowLabel: 'ら・ラ',
    colIdx: 1,
    exampleWordHira: 'りんご (ringo)',
    exampleWordKata: 'リズム (rizumu)',
    exampleRomaji: 'ringo / rizumu',
    exampleVi: 'quả táo / nhịp điệu',
    exampleEn: 'apple / rhythm',
    tipVi: 'り và リ đều có 2 nét dọc, nét phải dài và uốn xuống.',
    tipEn: 'Both り and リ have two vertical strokes with a longer right sweep.',
  },
  {
    id: 'goj-ru',
    hiragana: 'る',
    katakana: 'ル',
    romaji: 'ru',
    group: 'gojuon',
    rowKey: 'r',
    rowLabel: 'ら・ラ',
    colIdx: 2,
    exampleWordHira: 'くるま (kuruma)',
    exampleWordKata: 'ルール (rūru)',
    exampleRomaji: 'kuruma / rūru',
    exampleVi: 'xe ô tô / quy tắc',
    exampleEn: 'car / rule',
    tipVi: 'る có vòng xoắn khép ở đuôi (ろ không có vòng xoắn).',
    tipEn: 'る finishes with a closed loop at the bottom (ろ stays open).',
  },
  {
    id: 'goj-re',
    hiragana: 'れ',
    katakana: 'レ',
    romaji: 're',
    group: 'gojuon',
    rowKey: 'r',
    rowLabel: 'ら・ラ',
    colIdx: 3,
    exampleWordHira: 'れきし (rekishi)',
    exampleWordKata: 'レモン (remon)',
    exampleRomaji: 'rekishi / remon',
    exampleVi: 'lịch sử / quả chanh',
    exampleEn: 'history / lemon',
    tipVi: 'れ có đuôi hất ra ngoài (khác với わ cong vào trong và ね có vòng tròn).',
    tipEn: 'れ flicks outward at the bottom right (unlike わ or ね).',
  },
  {
    id: 'goj-ro',
    hiragana: 'ろ',
    katakana: 'ロ',
    romaji: 'ro',
    group: 'gojuon',
    rowKey: 'r',
    rowLabel: 'ら・ラ',
    colIdx: 4,
    exampleWordHira: 'ろく (roku)',
    exampleWordKata: 'ロボット (robotto)',
    exampleRomaji: 'roku / robotto',
    exampleVi: 'số 6 / người máy',
    exampleEn: 'six / robot',
    tipVi: 'ろ giống số 3 mở đuôi; Katakana ロ hình vuông 3 nét.',
    tipEn: 'ろ stays open like a 3; Katakana ロ is a crisp 3-stroke box.',
  },

  // Row W
  {
    id: 'goj-wa',
    hiragana: 'わ',
    katakana: 'ワ',
    romaji: 'wa',
    group: 'gojuon',
    rowKey: 'w',
    rowLabel: 'わ・ワ',
    colIdx: 0,
    exampleWordHira: 'わたし (watashi)',
    exampleWordKata: 'ワイン (wain)',
    exampleRomaji: 'watashi / wain',
    exampleVi: 'tôi / rượu vang',
    exampleEn: 'I, me / wine',
    tipVi: 'わ bụng tròn hướng vào trong; Katakana ワ giống ウ nhưng không có chấm trên đỉnh.',
    tipEn: 'わ curves smoothly inward; ワ looks like ウ without the top tick.',
  },
  {
    id: 'goj-wo',
    hiragana: 'を',
    katakana: 'ヲ',
    romaji: 'o (wo)',
    group: 'gojuon',
    rowKey: 'w',
    rowLabel: 'わ・ワ',
    colIdx: 4,
    ttsHira: 'みずをのみます',
    ttsKata: 'オ',
    exampleWordHira: 'ほんをよむ (hon o yomu)',
    exampleWordKata: 'ヲ (chỉ dùng đặc biệt)',
    exampleRomaji: 'hon o yomu',
    exampleVi: 'đọc sách (trợ từ を đọc là "o")',
    exampleEn: 'read a book (object particle "o")',
    tipVi: 'Phát âm là "o" trong tiếng Nhật hiện đại, chuyên dùng làm trợ từ tân ngữ.',
    tipEn: 'Pronounced "o" in modern Japanese and used almost exclusively as the object particle.',
  },

  // Row N (Mora)
  {
    id: 'goj-n',
    hiragana: 'ん',
    katakana: 'ン',
    romaji: 'n',
    group: 'gojuon',
    rowKey: 'nn',
    rowLabel: 'ん・ン',
    colIdx: 0,
    ttsHira: 'にほん',
    ttsKata: 'ペン',
    exampleWordHira: 'ほん (hon)',
    exampleWordKata: 'ペン (pen)',
    exampleRomaji: 'hon / pen',
    exampleVi: 'quyển sách / cây bút',
    exampleEn: 'book / pen',
    tipVi: 'Âm mũi 1 phách hoàn chỉnh. Katakana ン: chấm nằm ngang, nét dài hất TỪ DƯỚI LÊN.',
    tipEn: 'Full 1-mora nasal. Katakana ン sweeps UPWARD from bottom-left (unlike ソ).',
  },
];

export const KANA_DAKUTEN: KanaEntry[] = [
  // G row
  {
    id: 'dak-ga',
    hiragana: 'が',
    katakana: 'ガ',
    romaji: 'ga',
    group: 'dakuten',
    rowKey: 'g',
    rowLabel: 'が・ガ (G)',
    baseHira: 'か',
    baseKata: 'カ',
    diacritic: 'dakuten',
    exampleWordHira: 'がくせい (gakusei)',
    exampleWordKata: 'ガラス (garasu)',
    exampleRomaji: 'gakusei / garasu',
    exampleVi: 'học sinh / thủy tinh',
    exampleEn: 'student / glass',
    tipVi: 'Âm đục của か/カ (thêm ゛). Đọc "g" rung nhẹ ở cuống họng.',
    tipEn: 'Voiced counterpart of か/カ (add dakuten ゛).',
  },
  {
    id: 'dak-gi',
    hiragana: 'ぎ',
    katakana: 'ギ',
    romaji: 'gi',
    group: 'dakuten',
    rowKey: 'g',
    rowLabel: 'が・ガ (G)',
    baseHira: 'き',
    baseKata: 'キ',
    diacritic: 'dakuten',
    exampleWordHira: 'ぎんこう (ginkō)',
    exampleWordKata: 'ギター (gitā)',
    exampleRomaji: 'ginkō / gitā',
    exampleVi: 'ngân hàng / đàn guitar',
    exampleEn: 'bank / guitar',
    tipVi: 'Đọc là "ghi" (hard g), tuyệt đối không đọc là "gi" tiếng Việt.',
    tipEn: 'Always hard "g" as in "guitar", never soft "j".',
  },
  {
    id: 'dak-gu',
    hiragana: 'ぐ',
    katakana: 'グ',
    romaji: 'gu',
    group: 'dakuten',
    rowKey: 'g',
    rowLabel: 'が・ガ (G)',
    baseHira: 'く',
    baseKata: 'ク',
    diacritic: 'dakuten',
    exampleWordHira: 'ぐあい (guai)',
    exampleWordKata: 'グラス (gurasu)',
    exampleRomaji: 'guai / gurasu',
    exampleVi: 'tình trạng / cái ly',
    exampleEn: 'condition / glass',
    tipVi: 'Âm đục của く/ク.',
    tipEn: 'Voiced counterpart of く/ク.',
  },
  {
    id: 'dak-ge',
    hiragana: 'げ',
    katakana: 'ゲ',
    romaji: 'ge',
    group: 'dakuten',
    rowKey: 'g',
    rowLabel: 'が・ガ (G)',
    baseHira: 'け',
    baseKata: 'ケ',
    diacritic: 'dakuten',
    exampleWordHira: 'げんき (genki)',
    exampleWordKata: 'ゲーム (gēmu)',
    exampleRomaji: 'genki / gēmu',
    exampleVi: 'khỏe mạnh / trò chơi',
    exampleEn: 'healthy / game',
    tipVi: 'Đọc là "ghê" gọn.',
    tipEn: 'Hard "g" as in "get".',
  },
  {
    id: 'dak-go',
    hiragana: 'ご',
    katakana: 'ゴ',
    romaji: 'go',
    group: 'dakuten',
    rowKey: 'g',
    rowLabel: 'が・ガ (G)',
    baseHira: 'こ',
    baseKata: 'コ',
    diacritic: 'dakuten',
    exampleWordHira: 'ごはん (gohan)',
    exampleWordKata: 'ゴミ (gomi)',
    exampleRomaji: 'gohan / gomi',
    exampleVi: 'cơm / rác',
    exampleEn: 'meal / trash',
    tipVi: 'Âm đục của こ/コ.',
    tipEn: 'Voiced counterpart of こ/コ.',
  },

  // Z row
  {
    id: 'dak-za',
    hiragana: 'ざ',
    katakana: 'ザ',
    romaji: 'za',
    group: 'dakuten',
    rowKey: 'z',
    rowLabel: 'ざ・ザ (Z)',
    baseHira: 'さ',
    baseKata: 'サ',
    diacritic: 'dakuten',
    exampleWordHira: 'ざっし (zasshi)',
    exampleWordKata: 'ピザ (piza)',
    exampleRomaji: 'zasshi / piza',
    exampleVi: 'tạp chí / bánh pizza',
    exampleEn: 'magazine / pizza',
    tipVi: 'Âm Z rung nhẹ đầu lưỡi ("dza").',
    tipEn: 'Voiced "za" as in "pizza" or "zoo".',
  },
  {
    id: 'dak-ji',
    hiragana: 'じ',
    katakana: 'ジ',
    romaji: 'ji',
    group: 'dakuten',
    rowKey: 'z',
    rowLabel: 'ざ・ザ (Z)',
    baseHira: 'し',
    baseKata: 'シ',
    diacritic: 'dakuten',
    exampleWordHira: 'じかん (jikan)',
    exampleWordKata: 'ジュース (jūsu)',
    exampleRomaji: 'jikan / jūsu',
    exampleVi: 'thời gian / nước ép',
    exampleEn: 'time / juice',
    tipVi: 'Đọc là "ji" (như "ch" hữu thanh). Dùng phổ biến hơn hẳn ぢ.',
    tipEn: 'Pronounced "ji" as in "jeans". Much more common than ぢ.',
  },
  {
    id: 'dak-zu',
    hiragana: 'ず',
    katakana: 'ズ',
    romaji: 'zu',
    group: 'dakuten',
    rowKey: 'z',
    rowLabel: 'ざ・ザ (Z)',
    baseHira: 'す',
    baseKata: 'ス',
    diacritic: 'dakuten',
    exampleWordHira: 'ちず (chizu)',
    exampleWordKata: 'ズボン (zubon)',
    exampleRomaji: 'chizu / zubon',
    exampleVi: 'bản đồ / quần dài',
    exampleEn: 'map / trousers',
    tipVi: 'Âm "dzu" nhẹ. Phổ biến hơn づ.',
    tipEn: 'Soft voiced "zu". Standard spelling over づ.',
  },
  {
    id: 'dak-ze',
    hiragana: 'ぜ',
    katakana: 'ゼ',
    romaji: 'ze',
    group: 'dakuten',
    rowKey: 'z',
    rowLabel: 'ざ・ザ (Z)',
    baseHira: 'せ',
    baseKata: 'セ',
    diacritic: 'dakuten',
    exampleWordHira: 'ぜんぶ (zenbu)',
    exampleWordKata: 'ゼロ (zero)',
    exampleRomaji: 'zenbu / zero',
    exampleVi: 'toàn bộ / số không',
    exampleEn: 'all / zero',
    tipVi: 'Âm đục của せ/セ.',
    tipEn: 'Voiced "ze" as in "zen".',
  },
  {
    id: 'dak-zo',
    hiragana: 'ぞ',
    katakana: 'ゾ',
    romaji: 'zo',
    group: 'dakuten',
    rowKey: 'z',
    rowLabel: 'ざ・ザ (Z)',
    baseHira: 'そ',
    baseKata: 'ソ',
    diacritic: 'dakuten',
    exampleWordHira: 'かぞく (kazoku)',
    exampleWordKata: 'ゾーン (zōn)',
    exampleRomaji: 'kazoku / zōn',
    exampleVi: 'gia đình / khu vực',
    exampleEn: 'family / zone',
    tipVi: 'Âm đục của そ/ソ.',
    tipEn: 'Voiced "zo" as in "zone".',
  },

  // D row
  {
    id: 'dak-da',
    hiragana: 'だ',
    katakana: 'ダ',
    romaji: 'da',
    group: 'dakuten',
    rowKey: 'd',
    rowLabel: 'だ・ダ (D)',
    baseHira: 'た',
    baseKata: 'タ',
    diacritic: 'dakuten',
    exampleWordHira: 'だいがく (daigaku)',
    exampleWordKata: 'ダンス (dansu)',
    exampleRomaji: 'daigaku / dansu',
    exampleVi: 'đại học / khiêu vũ',
    exampleEn: 'university / dance',
    tipVi: 'Âm đục của た/タ.',
    tipEn: 'Voiced "da" counterpart of た/タ.',
  },
  {
    id: 'dak-di',
    hiragana: 'ぢ',
    katakana: 'ヂ',
    romaji: 'ji (di)',
    group: 'dakuten',
    rowKey: 'd',
    rowLabel: 'だ・ダ (D)',
    baseHira: 'ち',
    baseKata: 'チ',
    diacritic: 'dakuten',
    ttsHira: 'はなぢ',
    ttsKata: 'ヂ',
    exampleWordHira: 'はなぢ (hanaji)',
    exampleWordKata: 'ヂ (ít dùng)',
    exampleRomaji: 'hanaji',
    exampleVi: 'chảy máu cam (đọc giống じ)',
    exampleEn: 'nosebleed (same sound as じ)',
    tipVi: 'Phát âm giống じ ("ji"), chỉ xuất hiện trong từ ghép biến âm (rendaku).',
    tipEn: 'Pronounced identically to じ; used mainly in compound words (rendaku).',
  },
  {
    id: 'dak-du',
    hiragana: 'づ',
    katakana: 'ヅ',
    romaji: 'zu (du)',
    group: 'dakuten',
    rowKey: 'd',
    rowLabel: 'だ・ダ (D)',
    baseHira: 'つ',
    baseKata: 'ツ',
    diacritic: 'dakuten',
    ttsHira: 'つづく',
    ttsKata: 'ヅ',
    exampleWordHira: 'つづく (tsuzuku)',
    exampleWordKata: 'ヅ (ít dùng)',
    exampleRomaji: 'tsuzuku',
    exampleVi: 'tiếp tục (đọc giống ず)',
    exampleEn: 'continue (same sound as ず)',
    tipVi: 'Phát âm giống ず ("zu"), xuất hiện khi lặp chữ つ hoặc ghép từ.',
    tipEn: 'Pronounced identically to ず; occurs in compounds or repeated つ.',
  },
  {
    id: 'dak-de',
    hiragana: 'で',
    katakana: 'デ',
    romaji: 'de',
    group: 'dakuten',
    rowKey: 'd',
    rowLabel: 'だ・ダ (D)',
    baseHira: 'て',
    baseKata: 'テ',
    diacritic: 'dakuten',
    exampleWordHira: 'でんしゃ (densha)',
    exampleWordKata: 'デート (dēto)',
    exampleRomaji: 'densha / dēto',
    exampleVi: 'tàu điện / buổi hẹn',
    exampleEn: 'train / date',
    tipVi: 'Âm đục của て/テ.',
    tipEn: 'Voiced "de" counterpart of て/テ.',
  },
  {
    id: 'dak-do',
    hiragana: 'ど',
    katakana: 'ド',
    romaji: 'do',
    group: 'dakuten',
    rowKey: 'd',
    rowLabel: 'だ・ダ (D)',
    baseHira: 'と',
    baseKata: 'ト',
    diacritic: 'dakuten',
    exampleWordHira: 'どようび (doyōbi)',
    exampleWordKata: 'ドア (doa)',
    exampleRomaji: 'doyōbi / doa',
    exampleVi: 'thứ Bảy / cánh cửa',
    exampleEn: 'Saturday / door',
    tipVi: 'Âm đục của と/ト.',
    tipEn: 'Voiced "do" counterpart of と/ト.',
  },

  // B row
  {
    id: 'dak-ba',
    hiragana: 'ば',
    katakana: 'バ',
    romaji: 'ba',
    group: 'dakuten',
    rowKey: 'b',
    rowLabel: 'ば・バ (B)',
    baseHira: 'は',
    baseKata: 'ハ',
    diacritic: 'dakuten',
    exampleWordHira: 'ばしょ (basho)',
    exampleWordKata: 'バス (basu)',
    exampleRomaji: 'basho / basu',
    exampleVi: 'địa điểm / xe buýt',
    exampleEn: 'place / bus',
    tipVi: 'Hàng は thêm dấu đục ゛ đọc thành hàng B (ba, bi, bu, be, bo).',
    tipEn: 'H-row + dakuten ゛ shifts to B-row.',
  },
  {
    id: 'dak-bi',
    hiragana: 'び',
    katakana: 'ビ',
    romaji: 'bi',
    group: 'dakuten',
    rowKey: 'b',
    rowLabel: 'ば・バ (B)',
    baseHira: 'ひ',
    baseKata: 'ヒ',
    diacritic: 'dakuten',
    exampleWordHira: 'びょういん (byōin)',
    exampleWordKata: 'ビール (bīru)',
    exampleRomaji: 'byōin / bīru',
    exampleVi: 'bệnh viện / bia',
    exampleEn: 'hospital / beer',
    tipVi: 'Âm đục của ひ/ヒ.',
    tipEn: 'Voiced "bi" counterpart of ひ/ヒ.',
  },
  {
    id: 'dak-bu',
    hiragana: 'ぶ',
    katakana: 'ブ',
    romaji: 'bu',
    group: 'dakuten',
    rowKey: 'b',
    rowLabel: 'ば・バ (B)',
    baseHira: 'ふ',
    baseKata: 'フ',
    diacritic: 'dakuten',
    exampleWordHira: 'ぶんか (bunka)',
    exampleWordKata: 'テーブル (tēburu)',
    exampleRomaji: 'bunka / tēburu',
    exampleVi: 'văn hóa / cái bàn',
    exampleEn: 'culture / table',
    tipVi: 'Âm đục của ふ/フ.',
    tipEn: 'Voiced "bu" counterpart of ふ/フ.',
  },
  {
    id: 'dak-be',
    hiragana: 'べ',
    katakana: 'ベ',
    romaji: 'be',
    group: 'dakuten',
    rowKey: 'b',
    rowLabel: 'ば・バ (B)',
    baseHira: 'へ',
    baseKata: 'ヘ',
    diacritic: 'dakuten',
    exampleWordHira: 'べんきょう (benkyō)',
    exampleWordKata: 'ベッド (beddo)',
    exampleRomaji: 'benkyō / beddo',
    exampleVi: 'học tập / cái giường',
    exampleEn: 'study / bed',
    tipVi: 'Âm đục của へ/ヘ.',
    tipEn: 'Voiced "be" counterpart of へ/ヘ.',
  },
  {
    id: 'dak-bo',
    hiragana: 'ぼ',
    katakana: 'ボ',
    romaji: 'bo',
    group: 'dakuten',
    rowKey: 'b',
    rowLabel: 'ば・バ (B)',
    baseHira: 'ほ',
    baseKata: 'ホ',
    diacritic: 'dakuten',
    exampleWordHira: 'ぼうし (bōshi)',
    exampleWordKata: 'ボールペン (bōrupen)',
    exampleRomaji: 'bōshi / bōrupen',
    exampleVi: 'cái mũ / bút bi',
    exampleEn: 'hat / ballpoint pen',
    tipVi: 'Âm đục của ほ/ホ.',
    tipEn: 'Voiced "bo" counterpart of ほ/ホ.',
  },

  // P row (Handakuten)
  {
    id: 'dak-pa',
    hiragana: 'ぱ',
    katakana: 'パ',
    romaji: 'pa',
    group: 'dakuten',
    rowKey: 'p',
    rowLabel: 'ぱ・パ (P)',
    baseHira: 'は',
    baseKata: 'ハ',
    diacritic: 'handakuten',
    exampleWordHira: 'いっぱい (ippai)',
    exampleWordKata: 'パン (pan)',
    exampleRomaji: 'ippai / pan',
    exampleVi: 'đầy ắp / bánh mì',
    exampleEn: 'full / bread',
    tipVi: 'Hàng は thêm vòng tròn nhỏ ゜ (bán đục Handakuten) bật hơi thành hàng P.',
    tipEn: 'H-row + small circle ゜ (handakuten) produces crisp P-row.',
  },
  {
    id: 'dak-pi',
    hiragana: 'ぴ',
    katakana: 'ピ',
    romaji: 'pi',
    group: 'dakuten',
    rowKey: 'p',
    rowLabel: 'ぱ・パ (P)',
    baseHira: 'ひ',
    baseKata: 'ヒ',
    diacritic: 'handakuten',
    exampleWordHira: 'えんぴつ (enpitsu)',
    exampleWordKata: 'ピアノ (piano)',
    exampleRomaji: 'enpitsu / piano',
    exampleVi: 'bút chì / đàn piano',
    exampleEn: 'pencil / piano',
    tipVi: 'Âm bán đục của ひ/ヒ.',
    tipEn: 'Handakuten "pi" from ひ/ヒ.',
  },
  {
    id: 'dak-pu',
    hiragana: 'ぷ',
    katakana: 'プ',
    romaji: 'pu',
    group: 'dakuten',
    rowKey: 'p',
    rowLabel: 'ぱ・パ (P)',
    baseHira: 'ふ',
    baseKata: 'フ',
    diacritic: 'handakuten',
    exampleWordHira: 'いっぷん (ippun)',
    exampleWordKata: 'プレゼント (purezento)',
    exampleRomaji: 'ippun / purezento',
    exampleVi: '1 phút / món quà',
    exampleEn: 'one minute / gift',
    tipVi: 'Âm bán đục của ふ/フ.',
    tipEn: 'Handakuten "pu" from ふ/フ.',
  },
  {
    id: 'dak-pe',
    hiragana: 'ぺ',
    katakana: 'ペ',
    romaji: 'pe',
    group: 'dakuten',
    rowKey: 'p',
    rowLabel: 'ぱ・パ (P)',
    baseHira: 'へ',
    baseKata: 'ヘ',
    diacritic: 'handakuten',
    exampleWordHira: 'ぺこぺこ (pekopeko)',
    exampleWordKata: 'ペン (pen)',
    exampleRomaji: 'pekopeko / pen',
    exampleVi: 'đói meo / cây bút',
    exampleEn: 'starving / pen',
    tipVi: 'Âm bán đục của へ/ヘ.',
    tipEn: 'Handakuten "pe" from へ/ヘ.',
  },
  {
    id: 'dak-po',
    hiragana: 'ぽ',
    katakana: 'ポ',
    romaji: 'po',
    group: 'dakuten',
    rowKey: 'p',
    rowLabel: 'ぱ・パ (P)',
    baseHira: 'ほ',
    baseKata: 'ホ',
    diacritic: 'handakuten',
    exampleWordHira: 'さんぽ (sanpo)',
    exampleWordKata: 'ポスト (posuto)',
    exampleRomaji: 'sanpo / posuto',
    exampleVi: 'đi dạo / hòm thư',
    exampleEn: 'stroll / mailbox',
    tipVi: 'Âm bán đục của ほ/ホ.',
    tipEn: 'Handakuten "po" from ほ/ホ.',
  },
];

const YOON_SPECS: {
  rowKey: string;
  rowLabel: string;
  baseHira: string;
  baseKata: string;
  stem: string;
  romajiMap: [string, string, string];
  examples: [
    [string, string, string, string],
    [string, string, string, string],
    [string, string, string, string]
  ];
}[] = [
  {
    rowKey: 'ky',
    rowLabel: 'き / キ',
    baseHira: 'き',
    baseKata: 'キ',
    stem: 'k',
    romajiMap: ['kya', 'kyu', 'kyo'],
    examples: [
      ['きゃく (kyaku)', 'キャンプ (kyanpu)', 'vị khách / cắm trại', 'guest / camp'],
      ['きゅうり (kyūri)', 'キュウリ', 'quả dưa chuột', 'cucumber'],
      ['きょう (kyō)', 'キョウ', 'hôm nay', 'today'],
    ],
  },
  {
    rowKey: 'gy',
    rowLabel: 'ぎ / ギ',
    baseHira: 'ぎ',
    baseKata: 'ギ',
    stem: 'g',
    romajiMap: ['gya', 'gyu', 'gyo'],
    examples: [
      ['ぎゃく (gyaku)', 'ギャグ (gyagu)', 'ngược lại / trò đùa', 'reverse / gag'],
      ['ぎゅうにゅう (gyūnyū)', 'ギュー', 'sữa bò', 'milk'],
      ['ぎょうざ (gyōza)', 'ギョーザ', 'há cảo Nhật', 'gyoza'],
    ],
  },
  {
    rowKey: 'sh',
    rowLabel: 'し / シ',
    baseHira: 'し',
    baseKata: 'シ',
    stem: 'sh',
    romajiMap: ['sha', 'shu', 'sho'],
    examples: [
      ['しゃしん (shashin)', 'シャツ (shatsu)', 'bức ảnh / áo sơ mi', 'photo / shirt'],
      ['しゅみ (shumi)', 'シャワー / シュート', 'sở thích / cú sút', 'hobby / shoot'],
      ['しょうゆ (shōyu)', 'ショッピング (shoppingu)', 'nước tương / mua sắm', 'soy sauce / shopping'],
    ],
  },
  {
    rowKey: 'jy',
    rowLabel: 'じ / ジ',
    baseHira: 'じ',
    baseKata: 'ジ',
    stem: 'j',
    romajiMap: ['ja', 'ju', 'jo'],
    examples: [
      ['じゃがいも (jagaimo)', 'ジャム (jamu)', 'khoai tây / mứt', 'potato / jam'],
      ['じゅうしょ (jūsho)', 'ジュース (jūsu)', 'địa chỉ / nước ép', 'address / juice'],
      ['じょうず (jōzu)', 'ジョギング (jogingu)', 'khéo léo / chạy bộ', 'skilled / jogging'],
    ],
  },
  {
    rowKey: 'ch',
    rowLabel: 'ち / チ',
    baseHira: 'ち',
    baseKata: 'チ',
    stem: 'ch',
    romajiMap: ['cha', 'chu', 'cho'],
    examples: [
      ['おちゃ (ocha)', 'チャンス (chansu)', 'trà / cơ hội', 'tea / chance'],
      ['ちゅうごく (chūgoku)', 'チューブ (chūbu)', 'Trung Quốc / ống tuýp', 'China / tube'],
      ['ちょうど (chōdo)', 'チョコレート (chokorēto)', 'vừa vặn / sô-cô-la', 'just right / chocolate'],
    ],
  },
  {
    rowKey: 'ny',
    rowLabel: 'に / ニ',
    baseHira: 'に',
    baseKata: 'ニ',
    stem: 'n',
    romajiMap: ['nya', 'nyu', 'nyo'],
    examples: [
      ['にゃんこ (nyanko)', 'ニャー', 'mèo con / tiếng mèo kêu', 'kitty / meow'],
      ['にゅうがく (nyūgaku)', 'ニュース (nyūsu)', 'nhập học / tin tức', 'enrollment / news'],
      ['にょうぼう (nyōbō)', 'ニョキ', 'vợ (khẩu ngữ)', 'wife (colloquial)'],
    ],
  },
  {
    rowKey: 'hy',
    rowLabel: 'ひ / ヒ',
    baseHira: 'ひ',
    baseKata: 'ヒ',
    stem: 'h',
    romajiMap: ['hya', 'hyu', 'hyo'],
    examples: [
      ['ひゃく (hyaku)', 'ヒャク', 'một trăm (100)', 'one hundred'],
      ['ひゅうひゅう (hyūhyū)', 'ヒューマン (hyūman)', 'tiếng gió rít / con người', 'whistling wind / human'],
      ['ひょう (hyō)', 'ヒョウ', 'bảng biểu / con báo', 'chart / leopard'],
    ],
  },
  {
    rowKey: 'by',
    rowLabel: 'び / ビ',
    baseHira: 'び',
    baseKata: 'ビ',
    stem: 'b',
    romajiMap: ['bya', 'byu', 'byo'],
    examples: [
      ['さんびゃく (sanbyaku)', 'ビャク', 'ba trăm (300)', 'three hundred'],
      ['びゅうびゅう (byūbyū)', 'ビュー (byū)', 'gió thổi mạnh / khung cảnh', 'gust / view'],
      ['びょうき (byōki)', 'ビョウ', 'bệnh tật', 'illness'],
    ],
  },
  {
    rowKey: 'py',
    rowLabel: 'ぴ / ピ',
    baseHira: 'ぴ',
    baseKata: 'ピ',
    stem: 'p',
    romajiMap: ['pya', 'pyu', 'pyo'],
    examples: [
      ['ろっぴゃく (roppyaku)', 'ピャ', 'sáu trăm (600)', 'six hundred'],
      ['ぴゅう (pyū)', 'ピューター', 'tiếng vút / máy tính', 'whoosh / computer'],
      ['はっぴょう (happyō)', 'ピョン', 'bài thuyết trình / nhảy cẫng', 'presentation / hop'],
    ],
  },
  {
    rowKey: 'my',
    rowLabel: 'み / ミ',
    baseHira: 'み',
    baseKata: 'ミ',
    stem: 'm',
    romajiMap: ['mya', 'myu', 'myo'],
    examples: [
      ['みゃく (myaku)', 'ミャンマー (myanmā)', 'mạch đập / Myanmar', 'pulse / Myanmar'],
      ['みゅう (myū)', 'ミュージック (myūjikku)', 'âm nhạc', 'music'],
      ['みょうじ (myōji)', 'ミョウ', 'họ (tên gia đình)', 'surname'],
    ],
  },
  {
    rowKey: 'ry',
    rowLabel: 'り / リ',
    baseHira: 'り',
    baseKata: 'リ',
    stem: 'r',
    romajiMap: ['rya', 'ryu', 'ryo'],
    examples: [
      ['りゃくご (ryakugo)', 'リャク', 'từ viết tắt', 'abbreviation'],
      ['りゅうがく (ryūgaku)', 'リュック (ryukku)', 'du học / ba lô', 'study abroad / backpack'],
      ['りょこう (ryokō)', 'リョコウ', 'du lịch', 'travel'],
    ],
  },
];

const YOON_SMALL_HIRA = ['ゃ', 'ゅ', 'ょ'] as const;
const YOON_SMALL_KATA = ['ャ', 'ュ', 'ョ'] as const;

export const KANA_YOON: KanaEntry[] = YOON_SPECS.flatMap((spec) =>
  ([0, 1, 2] as const).map((idx) => {
    const hira = `${spec.baseHira}${YOON_SMALL_HIRA[idx]}`;
    const kata = `${spec.baseKata}${YOON_SMALL_KATA[idx]}`;
    const romaji = spec.romajiMap[idx];
    const ex = spec.examples[idx];
    return {
      id: `yoon-${romaji}`,
      hiragana: hira,
      katakana: kata,
      romaji,
      group: 'yoon',
      rowKey: spec.rowKey,
      rowLabel: spec.rowLabel,
      baseHira: spec.baseHira,
      baseKata: spec.baseKata,
      exampleWordHira: ex[0],
      exampleWordKata: ex[1],
      exampleRomaji: romaji,
      exampleVi: ex[2],
      exampleEn: ex[3],
      tipVi: `Ghép chữ ${spec.baseHira}/${spec.baseKata} với âm nhỏ ${YOON_SMALL_HIRA[idx]}/${YOON_SMALL_KATA[idx]} đọc liền trong ĐÚNG 1 phách (mora).`,
      tipEn: `Blend ${spec.baseHira}/${spec.baseKata} + small ${YOON_SMALL_HIRA[idx]}/${YOON_SMALL_KATA[idx]} into ONE single mora.`,
    };
  })
);

export const KANA_SPECIAL_RULES: KanaSpecialRule[] = [
  {
    id: 'rule-choon',
    symbolHira: 'ああ・いい・うう・えい・おう',
    symbolKata: 'ー',
    titleVi: '1. Trường âm (Chōon · 長音)',
    titleEn: '1. Long Vowels (Chōon · 長音)',
    subtitleVi: 'Kéo dài nguyên âm gấp đôi (2 phách) làm thay đổi hoàn toàn nghĩa của từ',
    subtitleEn: 'Doubling vowel length (2 morae) changes word meaning',
    explanationVi:
      'Trong Hiragana: thêm あ sau cột a, い sau cột i/e, う sau cột u/o (một số từ đặc biệt thêm え/お). Trong Katakana: dùng dấu gạch ngang「ー」để kéo dài nguyên âm đứng trước.',
    explanationEn:
      'In Hiragana, add あ after a-row, い after i/e-row, and う after u/o-row (with rare え/お exceptions). In Katakana, simply write「ー」after any character to double its vowel.',
    pairs: [
      {
        id: 'choon-obasan',
        leftJp: 'おばさん',
        leftRomaji: 'obasan (3 phách)',
        leftVi: 'cô / dì',
        leftEn: 'aunt',
        rightJp: 'おばあさん',
        rightRomaji: 'obāsan (4 phách)',
        rightVi: 'bà (bà nội/ngoại)',
        rightEn: 'grandmother',
      },
      {
        id: 'choon-ojisan',
        leftJp: 'おじさん',
        leftRomaji: 'ojisan',
        leftVi: 'chú / bác',
        leftEn: 'uncle',
        rightJp: 'おじいさん',
        rightRomaji: 'ojīsan',
        rightVi: 'ông',
        rightEn: 'grandfather',
      },
      {
        id: 'choon-kata',
        leftJp: 'ビル',
        leftRomaji: 'biru (2 phách)',
        leftVi: 'tòa nhà cao tầng',
        leftEn: 'building',
        rightJp: 'ビール',
        rightRomaji: 'bīru (3 phách)',
        rightVi: 'cốc bia',
        rightEn: 'beer',
      },
    ],
  },
  {
    id: 'rule-sokuon',
    symbolHira: 'っ',
    symbolKata: 'ッ',
    titleVi: '2. Xúc âm (Sokuon · っ / ッ nhỏ)',
    titleEn: '2. Geminate Stop (Sokuon · Small っ / ッ)',
    subtitleVi: 'Ngắt hơi 1 phách trước khi bật phụ âm k, s, t, p tiếp theo',
    subtitleEn: 'Hold a silent 1-mora beat before releasing the next consonant (k, s, t, p)',
    explanationVi:
      'Chữ「っ / ッ」viết nhỏ bằng 1/2 chữ thường, KHÔNG tự đọc thành "tsu", mà gấp đôi phụ âm ngay sau nó và ngưng 1 nhịp rõ rệt.',
    explanationEn:
      'Small「っ / ッ」is NOT pronounced "tsu". It inserts a silent 1-mora pause and doubles the following consonant.',
    pairs: [
      {
        id: 'sokuon-kite',
        leftJp: 'きて',
        leftRomaji: 'kite (2 phách)',
        leftVi: 'hãy đến (来) / hãy mặc',
        leftEn: 'please come / wear',
        rightJp: 'きって',
        rightRomaji: 'kitte (3 phách)',
        rightVi: 'con tem thư',
        rightEn: 'postage stamp',
      },
      {
        id: 'sokuon-saka',
        leftJp: 'さか',
        leftRomaji: 'saka',
        leftVi: 'con dốc',
        leftEn: 'slope / hill',
        rightJp: 'さっか',
        rightRomaji: 'sakka',
        rightVi: 'nhà văn / tác giả',
        rightEn: 'author / writer',
      },
      {
        id: 'sokuon-kata',
        leftJp: 'コップ',
        leftRomaji: 'koppu',
        leftVi: 'cái cốc thủy tinh',
        leftEn: 'drinking glass',
        rightJp: 'チケット',
        rightRomaji: 'chiketto',
        rightVi: 'vé vào cửa / vé tàu',
        rightEn: 'ticket',
      },
    ],
  },
  {
    id: 'rule-hatsuon',
    symbolHira: 'ん',
    symbolKata: 'ン',
    titleVi: '3. Âm mũi (Hatsuon · ん / ン)',
    titleEn: '3. Syllabic Nasal (Hatsuon · ん / ン)',
    subtitleVi: 'Chiếm trọn 1 phách độc lập, biến âm theo phụ âm đứng ngay sau',
    subtitleEn: 'Occupies 1 full mora and assimilates to the following consonant',
    explanationVi:
      'Trước m/b/p đọc khép môi như "m" (さんぽ → sampo). Trước t/d/n/r đọc như "n" (みんな). Trước k/g đọc như "ng" (にほんご). Trước nguyên âm đọc mũi nhẹ.',
    explanationEn:
      'Sounds like "m" before m/b/p (sanpo), "n" before t/d/n/r (minna), and "ng" before k/g (nihongo). Always counts as 1 full beat.',
    pairs: [
      {
        id: 'hatsuon-sanpo',
        leftJp: 'さんぽ',
        leftRomaji: 'sanpo (m)',
        leftVi: 'đi dạo (ん đọc gần như m)',
        leftEn: 'stroll (ん assimilates to m)',
        rightJp: 'にほんご',
        rightRomaji: 'nihongo (ng)',
        rightVi: 'tiếng Nhật (ん đọc gần như ng)',
        rightEn: 'Japanese language (ng)',
      },
      {
        id: 'hatsuon-hon',
        leftJp: 'ほん',
        leftRomaji: 'hon (2 phách)',
        leftVi: 'quyển sách',
        leftEn: 'book',
        rightJp: 'パン',
        rightRomaji: 'pan (2 phách)',
        rightVi: 'bánh mì',
        rightEn: 'bread',
      },
    ],
  },
  {
    id: 'rule-particles',
    symbolHira: 'は・へ・を',
    symbolKata: 'ワ・エ・オ',
    titleVi: '4. Quy tắc đọc Trợ từ (は・へ・を)',
    titleEn: '4. Particle Pronunciation (は・へ・を)',
    subtitleVi: '3 chữ Hiragana đổi cách đọc khi giữ vai trò trợ từ ngữ pháp',
    subtitleEn: 'Three Hiragana characters shift sound when acting as particles',
    explanationVi:
      'は đọc là "wa" khi làm trợ từ chủ đề (わたしは). へ đọc là "e" khi chỉ hướng di chuyển (えきへ). を luôn đọc là "o" khi đánh dấu tân ngữ (ほんをよみます).',
    explanationEn:
      'は is read "wa" as the topic marker, へ is read "e" as the direction marker, and を is read "o" as the direct object marker.',
    pairs: [
      {
        id: 'part-wa',
        leftJp: 'わたしはがくせいです',
        leftRomaji: 'watashi wa gakusei desu',
        leftVi: 'Tôi là sinh viên (は → wa)',
        leftEn: 'I am a student (は → wa)',
        rightJp: 'はな',
        rightRomaji: 'hana',
        rightVi: 'bông hoa (trong từ vẫn đọc ha)',
        rightEn: 'flower (reads "ha" inside words)',
      },
      {
        id: 'part-eo',
        leftJp: 'えきへいきます',
        leftRomaji: 'eki e ikimasu',
        leftVi: 'Đi đến nhà ga (へ → e)',
        leftEn: 'Go to the station (へ → e)',
        rightJp: 'みずをのみます',
        rightRomaji: 'mizu o nomimasu',
        rightVi: 'Uống nước (を → o)',
        rightEn: 'Drink water (を → o)',
      },
    ],
  },
];

export const KANA_CONFUSED_PAIRS: KanaConfusedGroup[] = [
  {
    pairKey: 'pair_shi_tsu',
    script: 'katakana',
    chars: [
      { char: 'シ', romaji: 'shi' },
      { char: 'ツ', romaji: 'tsu' },
    ],
    titleVi: 'Cặp dễ nhầm: シ (shi) và ツ (tsu)',
    titleEn: 'Confusable Pair: シ (shi) vs ツ (tsu)',
    ruleVi: 'シ (shi): 2 chấm xếp dọc gần nhau, nét dài HẤT LÊN (như chữ し). ツ (tsu): 2 chấm xếp ngang trên đỉnh, nét dài KÉO XUỐNG.',
    ruleEn: 'シ (shi): vertical ticks, long stroke sweeps UPWARD. ツ (tsu): horizontal ticks on top, long stroke sweeps DOWNWARD.',
  },
  {
    pairKey: 'pair_so_n',
    script: 'katakana',
    chars: [
      { char: 'ソ', romaji: 'so' },
      { char: 'ン', romaji: 'n' },
    ],
    titleVi: 'Cặp dễ nhầm: ソ (so) và ン (n)',
    titleEn: 'Confusable Pair: ソ (so) vs ン (n)',
    ruleVi: 'ソ (so): chấm đứng, nét dài KÉO XUỐNG từ góc trên phải. ン (n): chấm nằm ngang, nét dài HẤT LÊN từ góc dưới trái.',
    ruleEn: 'ソ (so): steep tick, stroke drops DOWN from top-right. ン (n): flat tick, stroke sweeps UP from bottom-left.',
  },
  {
    pairKey: 'pair_nu_me',
    script: 'hiragana',
    chars: [
      { char: 'ぬ', romaji: 'nu' },
      { char: 'め', romaji: 'me' },
    ],
    titleVi: 'Cặp dễ nhầm: ぬ (nu) và め (me)',
    titleEn: 'Confusable Pair: ぬ (nu) vs め (me)',
    ruleVi: 'ぬ (nu) có thêm vòng tròn nhỏ ở đuôi (giống mì "noodle" cuộn tròn); め (me) trơn không có vòng đuôi.',
    ruleEn: 'ぬ (nu) ends with a little loop ("noodle"); め (me) ends openly without a loop.',
  },
  {
    pairKey: 'pair_wa_re_ne',
    script: 'hiragana',
    chars: [
      { char: 'わ', romaji: 'wa' },
      { char: 'れ', romaji: 're' },
      { char: 'ね', romaji: 'ne' },
    ],
    titleVi: 'Nhóm 3 chữ: わ (wa) · れ (re) · ね (ne)',
    titleEn: 'Confusable Trio: わ (wa) · れ (re) · ね (ne)',
    ruleVi: 'Cả 3 cùng nét trái giống nhau: わ vòng tròn vào trong, れ hất vểnh ra ngoài, ね xoắn thành vòng tròn nhỏ ở đuôi.',
    ruleEn: 'Same left spine: わ curves inward, れ flicks outward, and ね curls into a loop.',
  },
  {
    pairKey: 'pair_sa_chi',
    script: 'hiragana',
    chars: [
      { char: 'さ', romaji: 'sa' },
      { char: 'ち', romaji: 'chi' },
      { char: 'き', romaji: 'ki' },
    ],
    titleVi: 'Nhóm chữ: さ (sa) · ち (chi) · き (ki)',
    titleEn: 'Confusable Trio: さ (sa) · ち (chi) · き (ki)',
    ruleVi: 'さ 1 gạch ngang quay trái, き 2 gạch ngang quay trái, còn ち giống số 5 quay bụng sang phải.',
    ruleEn: 'さ has 1 bar curving left, き has 2 bars curving left, while ち faces right like a "5".',
  },
  {
    pairKey: 'pair_ha_ho_ma',
    script: 'hiragana',
    chars: [
      { char: 'は', romaji: 'ha' },
      { char: 'ほ', romaji: 'ho' },
      { char: 'ま', romaji: 'ma' },
    ],
    titleVi: 'Nhóm chữ: は (ha) · ほ (ho) · ま (ma)',
    titleEn: 'Confusable Trio: は (ha) · ほ (ho) · ま (ma)',
    ruleVi: 'は có 1 nét ngang; ほ có 2 nét ngang bên phải (không nhô đầu); ま có 2 nét ngang dài và nét sổ nhô lên trên.',
    ruleEn: 'は has 1 crossbar; ほ has 2 bars with a flat top; ま crosses above the top bar.',
  },
  {
    pairKey: 'pair_ru_ro',
    script: 'hiragana',
    chars: [
      { char: 'る', romaji: 'ru' },
      { char: 'ろ', romaji: 'ro' },
    ],
    titleVi: 'Cặp dễ nhầm: る (ru) và ろ (ro)',
    titleEn: 'Confusable Pair: る (ru) vs ろ (ro)',
    ruleVi: 'る có vòng tròn ở cuối (tưởng tượng giữ viên ngọc "ruby"), ろ mở trống ở cuối.',
    ruleEn: 'る closes into a tail loop ("ruby"), while ろ remains open at the end.',
  },
  {
    pairKey: 'pair_ku_ke_ta',
    script: 'katakana',
    chars: [
      { char: 'ク', romaji: 'ku' },
      { char: 'ケ', romaji: 'ke' },
      { char: 'タ', romaji: 'ta' },
    ],
    titleVi: 'Nhóm chữ: ク (ku) · ケ (ke) · タ (ta)',
    titleEn: 'Confusable Trio: ク (ku) · ケ (ke) · タ (ta)',
    ruleVi: 'ク (ku) trơn 2 nét, タ (ta) thêm dấu gạch chéo ở giữa, ケ (ke) mở rộng sang phải với nét ngang dài.',
    ruleEn: 'ク is plain 2-stroke, タ adds a crossing dash inside, and ケ extends horizontally.',
  },
  {
    pairKey: 'pair_ko_yu',
    script: 'katakana',
    chars: [
      { char: 'コ', romaji: 'ko' },
      { char: 'ユ', romaji: 'yu' },
      { char: 'ヨ', romaji: 'yo' },
    ],
    titleVi: 'Nhóm chữ: コ (ko) · ユ (yu) · ヨ (yo)',
    titleEn: 'Confusable Trio: コ (ko) · ユ (yu) · ヨ (yo)',
    ruleVi: 'コ 2 nét không thừa đuôi, ユ có nét đáy dài vươn sang phải, ヨ có 3 nét ngang.',
    ruleEn: 'コ has flush corners, ユ extends its bottom bar right, and ヨ has 3 horizontal bars.',
  },
  {
    pairKey: 'pair_a_ma',
    script: 'katakana',
    chars: [
      { char: 'ア', romaji: 'a' },
      { char: 'マ', romaji: 'ma' },
    ],
    titleVi: 'Cặp dễ nhầm: ア (a) và マ (ma)',
    titleEn: 'Confusable Pair: ア (a) vs マ (ma)',
    ruleVi: 'ア có nét cong kéo xuống rõ ở giữa, マ cắt chéo thành dấu gạch ngắn ở dưới.',
    ruleEn: 'ア drops a long sweeping vertical tail, whereas マ ends with a short diagonal dash.',
  },
];

export const ALL_KANA_ENTRIES: KanaEntry[] = [
  ...KANA_GOJUON,
  ...KANA_DAKUTEN,
  ...KANA_YOON,
];

export function findKanaEntryByChar(char: string): KanaEntry | undefined {
  return ALL_KANA_ENTRIES.find(
    (e) => e.hiragana === char || e.katakana === char
  );
}

export function getSafeKanaTtsText(
  entry: KanaEntry,
  script: 'hiragana' | 'katakana'
): string {
  if (script === 'hiragana') {
    return entry.ttsHira ?? entry.hiragana;
  }
  return entry.ttsKata ?? entry.katakana;
}

export interface KanaSearchEntry {
  id: string;
  hiragana: string;
  katakana: string;
  romaji: string;
  group: KanaEntry['group'];
  rowLabel: string;
  exampleVi: string;
  exampleEn: string;
  ttsText: string;
}

export function buildKanaSearchEntries(): KanaSearchEntry[] {
  return ALL_KANA_ENTRIES.map((e) => ({
    id: e.id,
    hiragana: e.hiragana,
    katakana: e.katakana,
    romaji: e.romaji,
    group: e.group,
    rowLabel: e.rowLabel,
    exampleVi: `${e.exampleWordHira} · ${e.exampleVi}`,
    exampleEn: `${e.exampleWordHira} · ${e.exampleEn}`,
    ttsText: getSafeKanaTtsText(e, 'hiragana'),
  }));
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildKanaQuizQuestions(totalCount = 20): KanaQuizQuestion[] {
  const pool = [...KANA_GOJUON, ...KANA_DAKUTEN].filter(
    (e) => e.id !== 'goj-wo' && e.id !== 'dak-di' && e.id !== 'dak-du'
  );
  const questions: KanaQuizQuestion[] = [];

  // 1. Confused pairs (up to 7 questions covering major confusion traps)
  const shuffledPairs = shuffleArray(KANA_CONFUSED_PAIRS).slice(0, 7);
  shuffledPairs.forEach((group, idx) => {
    const picked = group.chars[Math.floor(Math.random() * group.chars.length)];
    const entry = findKanaEntryByChar(picked.char);
    const counterpart =
      group.script === 'hiragana'
        ? entry?.katakana ?? picked.char
        : entry?.hiragana ?? picked.char;
    const distractorPool = shuffleArray(
      pool.filter(
        (p) =>
          p.romaji !== picked.romaji &&
          !group.chars.some((c) => c.char === p.hiragana || c.char === p.katakana)
      )
    )
      .slice(0, Math.max(0, 4 - group.chars.length))
      .map((p) => (group.script === 'hiragana' ? p.hiragana : p.katakana));

    const rawOptions = shuffleArray([
      ...group.chars.map((c) => c.char),
      ...distractorPool,
    ]).slice(0, 4);
    if (!rawOptions.includes(picked.char)) {
      rawOptions[0] = picked.char;
    }
    const finalOptions = shuffleArray(rawOptions);
    const correctIdx = finalOptions.indexOf(picked.char);

    questions.push({
      id: `kq-conf-${idx}-${group.pairKey}`,
      mode: 'confused',
      script: group.script,
      promptVi: `Phân biệt mặt chữ: đâu là chữ「${picked.romaji}」(${group.script === 'hiragana' ? 'Hiragana' : 'Katakana'})?`,
      promptEn: `Visual discrimination: select「${picked.romaji}」(${group.script === 'hiragana' ? 'Hiragana' : 'Katakana'}).`,
      displayPrompt: picked.romaji,
      ttsText: entry ? getSafeKanaTtsText(entry, group.script) : picked.char,
      options: finalOptions.map((ch) => ({ label: ch })),
      correctIdx,
      targetChar: picked.char,
      targetReading: picked.romaji,
      targetCounterpart: counterpart,
      pairKey: group.pairKey,
      explanationVi: group.ruleVi,
      explanationEn: group.ruleEn,
    });
  });

  // 2. Listening questions (7 questions: hear sound -> choose Hiragana or Katakana)
  const listenCandidates = shuffleArray(pool).slice(0, 7);
  listenCandidates.forEach((entry, idx) => {
    const script: 'hiragana' | 'katakana' = idx % 2 === 0 ? 'hiragana' : 'katakana';
    const targetChar = script === 'hiragana' ? entry.hiragana : entry.katakana;
    const counterpart = script === 'hiragana' ? entry.katakana : entry.hiragana;
    const distractors = shuffleArray(
      pool.filter((p) => p.id !== entry.id)
    ).slice(0, 3);
    const finalOptions = shuffleArray([entry, ...distractors]).map((item) => ({
      label: script === 'hiragana' ? item.hiragana : item.katakana,
    }));
    const correctIdx = finalOptions.findIndex((o) => o.label === targetChar);

    questions.push({
      id: `kq-listen-${idx}-${entry.id}`,
      mode: 'listen',
      script,
      promptVi: `Nghe phát âm và chọn đúng chữ ${script === 'hiragana' ? 'Hiragana' : 'Katakana'}:`,
      promptEn: `Listen and choose the matching ${script === 'hiragana' ? 'Hiragana' : 'Katakana'}:`,
      displayPrompt: '🔊',
      ttsText: getSafeKanaTtsText(entry, script),
      options: finalOptions,
      correctIdx,
      targetChar,
      targetReading: entry.romaji,
      targetCounterpart: counterpart,
      explanationVi: `Âm /${entry.romaji}/ viết là ${entry.hiragana} (Hiragana) / ${entry.katakana} (Katakana). Ví dụ: ${entry.exampleWordHira} (${entry.exampleVi}).`,
      explanationEn: `/${entry.romaji}/ is written ${entry.hiragana} (Hiragana) / ${entry.katakana} (Katakana). Example: ${entry.exampleWordHira} (${entry.exampleEn}).`,
    });
  });

  // 3. Romaji <-> Kana recognition (remaining to fill 20)
  const remainingCount = Math.max(0, totalCount - questions.length);
  const romajiCandidates = shuffleArray(
    pool.filter((e) => !listenCandidates.some((l) => l.id === e.id))
  ).slice(0, remainingCount);

  romajiCandidates.forEach((entry, idx) => {
    const script: 'hiragana' | 'katakana' = idx % 2 === 1 ? 'hiragana' : 'katakana';
    const targetChar = script === 'hiragana' ? entry.hiragana : entry.katakana;
    const counterpart = script === 'hiragana' ? entry.katakana : entry.hiragana;
    const distractors = shuffleArray(pool.filter((p) => p.id !== entry.id)).slice(0, 3);
    const askRomaji = idx % 3 === 0;

    if (askRomaji) {
      const finalOptions = shuffleArray([entry, ...distractors]).map((item) => ({
        label: item.romaji,
      }));
      const correctIdx = finalOptions.findIndex((o) => o.label === entry.romaji);
      questions.push({
        id: `kq-k2r-${idx}-${entry.id}`,
        mode: 'kana-to-romaji',
        script,
        promptVi: `Chữ ${script === 'hiragana' ? 'Hiragana' : 'Katakana'} dưới đây đọc là gì?`,
        promptEn: `What is the reading of this ${script === 'hiragana' ? 'Hiragana' : 'Katakana'} character?`,
        displayPrompt: targetChar,
        ttsText: getSafeKanaTtsText(entry, script),
        options: finalOptions,
        correctIdx,
        targetChar,
        targetReading: entry.romaji,
        targetCounterpart: counterpart,
        explanationVi: `${targetChar} đọc là /${entry.romaji}/ (tương ứng ${counterpart}). ${entry.tipVi}`,
        explanationEn: `${targetChar} reads /${entry.romaji}/ (counterpart ${counterpart}). ${entry.tipEn}`,
      });
    } else {
      const finalOptions = shuffleArray([entry, ...distractors]).map((item) => ({
        label: script === 'hiragana' ? item.hiragana : item.katakana,
      }));
      const correctIdx = finalOptions.findIndex((o) => o.label === targetChar);
      questions.push({
        id: `kq-r2k-${idx}-${entry.id}`,
        mode: 'romaji-to-kana',
        script,
        promptVi: `Chọn chữ ${script === 'hiragana' ? 'Hiragana' : 'Katakana'} ứng với phiên âm:`,
        promptEn: `Choose the ${script === 'hiragana' ? 'Hiragana' : 'Katakana'} for this reading:`,
        displayPrompt: entry.romaji,
        ttsText: getSafeKanaTtsText(entry, script),
        options: finalOptions,
        correctIdx,
        targetChar,
        targetReading: entry.romaji,
        targetCounterpart: counterpart,
        explanationVi: `/${entry.romaji}/ là ${targetChar} (đối ứng ${counterpart}). ${entry.tipVi}`,
        explanationEn: `/${entry.romaji}/ is ${targetChar} (counterpart ${counterpart}). ${entry.tipEn}`,
      });
    }
  });

  return shuffleArray(questions).slice(0, totalCount);
}
