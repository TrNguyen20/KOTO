export type ConjugationWordGroup =
  | 'group1'
  | 'group2'
  | 'group3'
  | 'i-adj'
  | 'na-adj';

export type ConjugationTargetForm =
  | 'masu'
  | 'te'
  | 'nai'
  | 'ta'
  | 'dict'
  | 'potential'
  | 'volitional'
  | 'passive'
  | 'causative';

export const VERB_TARGET_FORMS: ConjugationTargetForm[] = [
  'masu',
  'te',
  'nai',
  'ta',
  'dict',
  'potential',
  'volitional',
  'passive',
  'causative',
];

export const CORE_FIVE_FORMS: ConjugationTargetForm[] = [
  'masu',
  'te',
  'nai',
  'ta',
  'dict',
];

export interface ConjugationFormEntry {
  display: string;
  kana: string;
  romaji: string;
}

export interface ConjugationItem {
  id: string;
  lesson: number;
  jlpt: 'N5' | 'N4';
  group: ConjugationWordGroup;
  groupLabelVi: string;
  groupLabelEn: string;
  baseKanji: string;
  baseKana: string;
  meaningVi: string;
  meaningEn: string;
  ruleTagVi: string;
  ruleTagEn: string;
  forms: Partial<Record<ConjugationTargetForm, ConjugationFormEntry>> &
    Record<'masu' | 'te' | 'nai' | 'ta' | 'dict', ConjugationFormEntry>;
  distractors: Partial<Record<ConjugationTargetForm, string[]>>;
}

export interface ConjugationDrillQuestion {
  item: ConjugationItem;
  fromForm: ConjugationTargetForm;
  targetForm: ConjugationTargetForm;
  promptWord: ConjugationFormEntry;
  expected: ConjugationFormEntry;
  options: string[];
  correctIdx: number;
  ruleExplanationVi: string;
  ruleExplanationEn: string;
}

export interface ParticleDrillItem {
  id: string;
  lesson: number;
  jlpt: 'N5' | 'N4';
  patternTag: string;
  promptBefore: string;
  promptAfter: string;
  kanaReading: string;
  meaningVi: string;
  meaningEn: string;
  options: string[];
  correctIdx: number;
  explanationVi: string;
  explanationEn: string;
}

export const CONJUGATION_FORM_LABELS: Record<
  ConjugationTargetForm,
  { jp: string; vi: string; en: string; level: 'N5' | 'N4' }
> = {
  masu: {
    jp: 'ます形',
    vi: 'Thể lịch sự (ます／です)',
    en: 'Polite (ます / です)',
    level: 'N5',
  },
  te: {
    jp: 'て形',
    vi: 'Thể て (Nối / Nhờ vả)',
    en: 'Te-form (Connect / Request)',
    level: 'N5',
  },
  nai: {
    jp: 'ない形',
    vi: 'Thể Phủ định ngắn (ない)',
    en: 'Negative Plain (ない)',
    level: 'N5',
  },
  ta: {
    jp: 'た形',
    vi: 'Thể Quá khứ ngắn (た)',
    en: 'Past Plain (た)',
    level: 'N5',
  },
  dict: {
    jp: '辞書形',
    vi: 'Thể Từ điển (Nguyên thể)',
    en: 'Dictionary Form (Plain)',
    level: 'N5',
  },
  potential: {
    jp: '可能形',
    vi: 'Thể Khả năng (Có thể)',
    en: 'Potential (Can do)',
    level: 'N4',
  },
  volitional: {
    jp: '意向形',
    vi: 'Thể Ý chí (Hãy / Định)',
    en: 'Volitional (Let’s / Plan to)',
    level: 'N4',
  },
  passive: {
    jp: '受身形',
    vi: 'Thể Bị động (Được / Bị)',
    en: 'Passive (Be done)',
    level: 'N4',
  },
  causative: {
    jp: '使役形',
    vi: 'Thể Sai khiến (Bắt / Cho phép)',
    en: 'Causative (Make / Let)',
    level: 'N4',
  },
};

const FORM_NOTES: Record<
  ConjugationWordGroup,
  Record<ConjugationTargetForm, { vi: string; en: string }>
> = {
  group1: {
    masu: {
      vi: 'Nhóm I: Đổi âm cuối hàng -u sang hàng -i rồi cộng ます.',
      en: 'Group I: Shift final -u mora to -i row and attach ます.',
    },
    te: {
      vi: 'Nhóm I: う/つ/る → って · む/ぶ/ぬ → んで · く → いて · ぐ → いで · す → して (riêng 行く → 行って).',
      en: 'Group I: う/つ/る → って · む/ぶ/ぬ → んで · く → いて · ぐ → いで · す → して (行く → 行って exception).',
    },
    nai: {
      vi: 'Nhóm I: Đổi âm cuối hàng -u sang hàng -a rồi cộng ない (riêng -う → -わない, ある → ない).',
      en: 'Group I: Shift final -u mora to -a row + ない (final う → わ, ある → ない).',
    },
    ta: {
      vi: 'Nhóm I: Chia giống hệt Thể て nhưng đổi て/で thành た/だ.',
      en: 'Group I: Identical stem change to Te-form, swapping て/で for た/だ.',
    },
    dict: {
      vi: 'Nhóm I: Đưa nguyên âm hàng -i trước ます về lại hàng -u.',
      en: 'Group I: Shift the -i stem vowel before ます back to its -u dictionary row.',
    },
    potential: {
      vi: 'Nhóm I (Khả năng): Đổi âm cuối hàng -u sang hàng -e rồi cộng る (hoặc ます → えます).',
      en: 'Group I (Potential): Shift final -u mora to -e row + る (e.g. 書く → 書ける).',
    },
    volitional: {
      vi: 'Nhóm I (Ý chí): Đổi âm cuối hàng -u sang hàng -o rồi cộng う (e.g. 行く → 行こう).',
      en: 'Group I (Volitional): Shift final -u mora to -o row + う (e.g. 行く → 行こう).',
    },
    passive: {
      vi: 'Nhóm I (Bị động): Đổi âm cuối hàng -u sang hàng -a (う → わ) rồi cộng れる.',
      en: 'Group I (Passive): Shift final -u mora to -a row (う → わ) + れる.',
    },
    causative: {
      vi: 'Nhóm I (Sai khiến): Đổi âm cuối hàng -u sang hàng -a (う → わ) rồi cộng せる.',
      en: 'Group I (Causative): Shift final -u mora to -a row (う → わ) + せる.',
    },
  },
  group2: {
    masu: {
      vi: 'Nhóm II: Bỏ る ở cuối thể từ điển rồi cộng ます.',
      en: 'Group II: Drop final る and attach ます.',
    },
    te: {
      vi: 'Nhóm II: Bỏ る (hoặc ます) rồi cộng thẳng て.',
      en: 'Group II: Drop final る (or ます) and attach て directly.',
    },
    nai: {
      vi: 'Nhóm II: Bỏ る (hoặc ます) rồi cộng thẳng ない.',
      en: 'Group II: Drop final る (or ます) and attach ない directly.',
    },
    ta: {
      vi: 'Nhóm II: Bỏ る (hoặc ます) rồi cộng thẳng た.',
      en: 'Group II: Drop final る (or ます) and attach た directly.',
    },
    dict: {
      vi: 'Nhóm II: Bỏ ます rồi gắn lại る.',
      en: 'Group II: Drop ます and attach る.',
    },
    potential: {
      vi: 'Nhóm II (Khả năng): Bỏ る rồi cộng られる (dạng chuẩn, tránh nhầm thành れる trong văn viết JLPT).',
      en: 'Group II (Potential): Drop る and attach られる (standard JLPT form).',
    },
    volitional: {
      vi: 'Nhóm II (Ý chí): Bỏ る rồi cộng よう (ví dụ: 食べる → 食べよう).',
      en: 'Group II (Volitional): Drop る and attach よう (e.g. 食べる → 食べよう).',
    },
    passive: {
      vi: 'Nhóm II (Bị động): Bỏ る rồi cộng られる (giống dạng khả năng về mặt hình thái).',
      en: 'Group II (Passive): Drop る and attach られる.',
    },
    causative: {
      vi: 'Nhóm II (Sai khiến): Bỏ る rồi cộng させる (ví dụ: 食べる → 食べさせる).',
      en: 'Group II (Causative): Drop る and attach させる (e.g. 食べる → 食べさせる).',
    },
  },
  group3: {
    masu: {
      vi: 'Nhóm III (Bất quy tắc): する → します · 来る (くる) → 来ます (きます).',
      en: 'Group III (Irregular): する → します · 来る (kuru) → 来ます (kimasu).',
    },
    te: {
      vi: 'Nhóm III (Bất quy tắc): する → して · 来る → 来て (きて).',
      en: 'Group III (Irregular): する → して · 来る → 来て (kite).',
    },
    nai: {
      vi: 'Nhóm III (Bất quy tắc): する → しない · 来る → 来ない (こない).',
      en: 'Group III (Irregular): する → しない · 来る → 来ない (konai).',
    },
    ta: {
      vi: 'Nhóm III (Bất quy tắc): する → した · 来る → 来た (きた).',
      en: 'Group III (Irregular): する → した · 来る → 来た (kita).',
    },
    dict: {
      vi: 'Nhóm III (Bất quy tắc): します → する · 来ます → 来る (くる).',
      en: 'Group III (Irregular): します → する · 来ます → 来る (kuru).',
    },
    potential: {
      vi: 'Nhóm III (Khả năng): する → できる (出来る) · 来る → 来られる (こられる).',
      en: 'Group III (Potential): する → できる · 来る → 来られる (korareru).',
    },
    volitional: {
      vi: 'Nhóm III (Ý chí): する → しよう · 来る → 来よう (こよう).',
      en: 'Group III (Volitional): する → しよう · 来る → 来よう (koyou).',
    },
    passive: {
      vi: 'Nhóm III (Bị động): する → される · 来る → 来られる (こられる).',
      en: 'Group III (Passive): する → される · 来る → 来られる (korareru).',
    },
    causative: {
      vi: 'Nhóm III (Sai khiến): する → させる · 来る → 来させる (こさせる).',
      en: 'Group III (Causative): する → させる · 来る → 来させる (kosaseru).',
    },
  },
  'i-adj': {
    masu: {
      vi: 'Tính từ い: Giữ nguyên い và thêm です khi nói lịch sự.',
      en: 'い-Adjective: Keep final い and add です for polite present.',
    },
    te: {
      vi: 'Tính từ い: Bỏ い cuối cộng くて (riêng いい → よくて).',
      en: 'い-Adjective: Drop final い and add くて (いい → よくて).',
    },
    nai: {
      vi: 'Tính từ い: Bỏ い cuối cộng くない (riêng いい → よくない).',
      en: 'い-Adjective: Drop final い and add くない (いい → よくない).',
    },
    ta: {
      vi: 'Tính từ い: Bỏ い cuối cộng かった (riêng いい → よかった).',
      en: 'い-Adjective: Drop final い and add かった (いい → よかった).',
    },
    dict: {
      vi: 'Tính từ い: Thể nguyên gốc luôn kết thúc bằng âm い.',
      en: 'い-Adjective: Dictionary base ends in い.',
    },
    potential: {
      vi: 'Tính từ い không chia thể Khả năng.',
      en: 'い-Adjectives do not inflect to potential form.',
    },
    volitional: {
      vi: 'Tính từ い không dùng dạng ý chí động từ ở trình độ N5/N4.',
      en: 'い-Adjectives do not take verb volitional inflection at N5/N4.',
    },
    passive: {
      vi: 'Tính từ い không chia thể bị động.',
      en: 'い-Adjectives do not take passive inflection.',
    },
    causative: {
      vi: 'Tính từ い không chia thể sai khiến.',
      en: 'い-Adjectives do not take causative inflection.',
    },
  },
  'na-adj': {
    masu: {
      vi: 'Tính từ な: Dùng gốc từ + です.',
      en: 'な-Adjective: Stem + です.',
    },
    te: {
      vi: 'Tính từ な: Dùng gốc từ + で để nối vế.',
      en: 'な-Adjective: Stem + で to connect clauses.',
    },
    nai: {
      vi: 'Tính từ な: Dùng gốc từ + じゃない (hoặc ではない).',
      en: 'な-Adjective: Stem + じゃない (or ではない).',
    },
    ta: {
      vi: 'Tính từ な: Dùng gốc từ + だった (lịch sự: でした).',
      en: 'な-Adjective: Stem + だった (polite: でした).',
    },
    dict: {
      vi: 'Tính từ な: Thể từ điển dùng gốc từ + だ (hoặc thêm な trước danh từ).',
      en: 'な-Adjective: Plain stem + だ (takes な before nouns).',
    },
    potential: {
      vi: 'Tính từ な không chia thể Khả năng.',
      en: 'な-Adjectives do not inflect to potential form.',
    },
    volitional: {
      vi: 'Tính từ な không dùng dạng ý chí động từ ở trình độ N5/N4.',
      en: 'な-Adjectives do not take verb volitional inflection at N5/N4.',
    },
    passive: {
      vi: 'Tính từ な không chia thể bị động.',
      en: 'な-Adjectives do not take passive inflection.',
    },
    causative: {
      vi: 'Tính từ な không chia thể sai khiến.',
      en: 'な-Adjectives do not take causative inflection.',
    },
  },
};

// Algorithmic Godan / Ichidan / Irregular 9-form verb generator
const GODAN_TABLE: Record<
  string,
  {
    i: string;
    a: string;
    e: string;
    o: string;
    te: string;
    ta: string;
    rDict: string;
    rMasu: string;
    rNai: string;
    rTe: string;
    rTa: string;
    rPot: string;
    rVol: string;
    rPas: string;
    rCau: string;
  }
> = {
  う: {
    i: 'い',
    a: 'わ',
    e: 'え',
    o: 'お',
    te: 'って',
    ta: 'った',
    rDict: 'u',
    rMasu: 'imasu',
    rNai: 'wanai',
    rTe: 'tte',
    rTa: 'tta',
    rPot: 'eru',
    rVol: 'ou',
    rPas: 'wareru',
    rCau: 'waseru',
  },
  つ: {
    i: 'ち',
    a: 'た',
    e: 'て',
    o: 'と',
    te: 'って',
    ta: 'った',
    rDict: 'tsu',
    rMasu: 'chimasu',
    rNai: 'tanai',
    rTe: 'tte',
    rTa: 'tta',
    rPot: 'teru',
    rVol: 'tou',
    rPas: 'tareru',
    rCau: 'taseru',
  },
  る: {
    i: 'り',
    a: 'ら',
    e: 'れ',
    o: 'ろ',
    te: 'って',
    ta: 'った',
    rDict: 'ru',
    rMasu: 'rimasu',
    rNai: 'ranai',
    rTe: 'tte',
    rTa: 'tta',
    rPot: 'reru',
    rVol: 'rou',
    rPas: 'rareru',
    rCau: 'raseru',
  },
  む: {
    i: 'み',
    a: 'ま',
    e: 'め',
    o: 'も',
    te: 'んで',
    ta: 'んだ',
    rDict: 'mu',
    rMasu: 'mimasu',
    rNai: 'manai',
    rTe: 'nde',
    rTa: 'nda',
    rPot: 'meru',
    rVol: 'mou',
    rPas: 'mareru',
    rCau: 'maseru',
  },
  ぶ: {
    i: 'び',
    a: 'ば',
    e: 'べ',
    o: 'ぼ',
    te: 'んで',
    ta: 'んだ',
    rDict: 'bu',
    rMasu: 'bimasu',
    rNai: 'banai',
    rTe: 'nde',
    rTa: 'nda',
    rPot: 'beru',
    rVol: 'bou',
    rPas: 'bareru',
    rCau: 'baseru',
  },
  ぬ: {
    i: 'に',
    a: 'な',
    e: 'ね',
    o: 'の',
    te: 'んで',
    ta: 'んだ',
    rDict: 'nu',
    rMasu: 'nimasu',
    rNai: 'nanai',
    rTe: 'nde',
    rTa: 'nda',
    rPot: 'neru',
    rVol: 'nou',
    rPas: 'nareru',
    rCau: 'naseru',
  },
  く: {
    i: 'き',
    a: 'か',
    e: 'け',
    o: 'こ',
    te: 'いて',
    ta: 'いた',
    rDict: 'ku',
    rMasu: 'kimasu',
    rNai: 'kanai',
    rTe: 'ite',
    rTa: 'ita',
    rPot: 'keru',
    rVol: 'kou',
    rPas: 'kareru',
    rCau: 'kaseru',
  },
  ぐ: {
    i: 'ぎ',
    a: 'が',
    e: 'げ',
    o: 'ご',
    te: 'いで',
    ta: 'いだ',
    rDict: 'gu',
    rMasu: 'gimasu',
    rNai: 'ganai',
    rTe: 'ide',
    rTa: 'ida',
    rPot: 'geru',
    rVol: 'gou',
    rPas: 'gareru',
    rCau: 'gaseru',
  },
  す: {
    i: 'し',
    a: 'さ',
    e: 'せ',
    o: 'そ',
    te: 'して',
    ta: 'した',
    rDict: 'su',
    rMasu: 'shimasu',
    rNai: 'sanai',
    rTe: 'shite',
    rTa: 'shita',
    rPot: 'seru',
    rVol: 'sou',
    rPas: 'sareru',
    rCau: 'saseru',
  },
};

interface VerbSpec {
  id: string;
  lesson: number;
  jlpt: 'N5' | 'N4';
  group: 'group1' | 'group2' | 'group3';
  groupLabelVi: string;
  groupLabelEn: string;
  baseKanji: string;
  baseKana: string;
  stemRomaji: string;
  meaningVi: string;
  meaningEn: string;
  ruleTagVi: string;
  ruleTagEn: string;
  customDistractors?: Partial<Record<ConjugationTargetForm, string[]>>;
}

function makeVerbItem(spec: VerbSpec): ConjugationItem {
  const { baseKanji, baseKana, stemRomaji, group } = spec;

  if (group === 'group3') {
    const isSuru = baseKana.endsWith('する');
    if (isSuru) {
      const kPrefix = baseKanji.slice(0, -2);
      const hPrefix = baseKana.slice(0, -2);
      const rPrefix = stemRomaji ? `${stemRomaji} ` : '';
      const forms: ConjugationItem['forms'] = {
        dict: { display: baseKanji, kana: baseKana, romaji: `${rPrefix}suru` },
        masu: { display: `${kPrefix}します`, kana: `${hPrefix}します`, romaji: `${rPrefix}shimasu` },
        te: { display: `${kPrefix}して`, kana: `${hPrefix}して`, romaji: `${rPrefix}shite` },
        nai: { display: `${kPrefix}しない`, kana: `${hPrefix}しない`, romaji: `${rPrefix}shinai` },
        ta: { display: `${kPrefix}した`, kana: `${hPrefix}した`, romaji: `${rPrefix}shita` },
        potential: { display: `${kPrefix}できる`, kana: `${hPrefix}できる`, romaji: `${rPrefix}dekiru` },
        volitional: { display: `${kPrefix}しよう`, kana: `${hPrefix}しよう`, romaji: `${rPrefix}shiyou` },
        passive: { display: `${kPrefix}される`, kana: `${hPrefix}される`, romaji: `${rPrefix}sareru` },
        causative: { display: `${kPrefix}させる`, kana: `${hPrefix}させる`, romaji: `${rPrefix}saseru` },
      };
      return {
        id: spec.id,
        lesson: spec.lesson,
        jlpt: spec.jlpt,
        group,
        groupLabelVi: spec.groupLabelVi,
        groupLabelEn: spec.groupLabelEn,
        baseKanji,
        baseKana,
        meaningVi: spec.meaningVi,
        meaningEn: spec.meaningEn,
        ruleTagVi: spec.ruleTagVi,
        ruleTagEn: spec.ruleTagEn,
        forms,
        distractors: {
          te: [`${kPrefix}すて`, `${kPrefix}すって`, `${kPrefix}しって`],
          nai: [`${kPrefix}さない`, `${kPrefix}すない`, `${kPrefix}しらない`],
          ta: [`${kPrefix}すた`, `${kPrefix}すった`, `${kPrefix}しった`],
          potential: [`${kPrefix}すれる`, `${kPrefix}しられる`, `${kPrefix}せられる`],
          volitional: [`${kPrefix}すよう`, `${kPrefix}そう`, `${kPrefix}しろう`],
          passive: [`${kPrefix}すられる`, `${kPrefix}しられる`, `${kPrefix}させる`],
          causative: [`${kPrefix}すさせる`, `${kPrefix}しさせる`, `${kPrefix}される`],
          ...spec.customDistractors,
        },
      };
    }

    // 来る / くる
    const kPrefix = baseKanji.slice(0, -2);
    const hPrefix = baseKana.slice(0, -2);
    const forms: ConjugationItem['forms'] = {
      dict: { display: baseKanji, kana: baseKana, romaji: `${stemRomaji}kuru` },
      masu: { display: `${kPrefix}来ます`, kana: `${hPrefix}きます`, romaji: `${stemRomaji}kimasu` },
      te: { display: `${kPrefix}来て`, kana: `${hPrefix}きて`, romaji: `${stemRomaji}kite` },
      nai: { display: `${kPrefix}来ない`, kana: `${hPrefix}こない`, romaji: `${stemRomaji}konai` },
      ta: { display: `${kPrefix}来た`, kana: `${hPrefix}きた`, romaji: `${stemRomaji}kita` },
      potential: { display: `${kPrefix}来られる`, kana: `${hPrefix}こられる`, romaji: `${stemRomaji}korareru` },
      volitional: { display: `${kPrefix}来よう`, kana: `${hPrefix}こよう`, romaji: `${stemRomaji}koyou` },
      passive: { display: `${kPrefix}来られる`, kana: `${hPrefix}こられる`, romaji: `${stemRomaji}korareru` },
      causative: { display: `${kPrefix}来させる`, kana: `${hPrefix}こさせる`, romaji: `${stemRomaji}kosaseru` },
    };
    return {
      id: spec.id,
      lesson: spec.lesson,
      jlpt: spec.jlpt,
      group,
      groupLabelVi: spec.groupLabelVi,
      groupLabelEn: spec.groupLabelEn,
      baseKanji,
      baseKana,
      meaningVi: spec.meaningVi,
      meaningEn: spec.meaningEn,
      ruleTagVi: spec.ruleTagVi,
      ruleTagEn: spec.ruleTagEn,
      forms,
      distractors: {
        te: ['来って (くって)', '来て (こて)', '来いて (きいて)'],
        nai: ['きない', 'くらない', 'くるない'],
        potential: ['来れる (きれる)', '来れる (くれる)', 'きられる'],
        volitional: ['来ろう (くろう)', 'きよう', '来おう'],
        passive: ['くられる', 'きられる', 'こさせる'],
        causative: ['きさせる', 'くらせる', 'こられる'],
        ...spec.customDistractors,
      },
    };
  }

  if (group === 'group2') {
    const kStem = baseKanji.slice(0, -1);
    const hStem = baseKana.slice(0, -1);
    const forms: ConjugationItem['forms'] = {
      dict: { display: baseKanji, kana: baseKana, romaji: `${stemRomaji}ru` },
      masu: { display: `${kStem}ます`, kana: `${hStem}ます`, romaji: `${stemRomaji}masu` },
      te: { display: `${kStem}て`, kana: `${hStem}て`, romaji: `${stemRomaji}te` },
      nai: { display: `${kStem}ない`, kana: `${hStem}ない`, romaji: `${stemRomaji}nai` },
      ta: { display: `${kStem}た`, kana: `${hStem}た`, romaji: `${stemRomaji}ta` },
      potential: { display: `${kStem}られる`, kana: `${hStem}られる`, romaji: `${stemRomaji}rareru` },
      volitional: { display: `${kStem}よう`, kana: `${hStem}よう`, romaji: `${stemRomaji}you` },
      passive: { display: `${kStem}られる`, kana: `${hStem}られる`, romaji: `${stemRomaji}rareru` },
      causative: { display: `${kStem}させる`, kana: `${hStem}させる`, romaji: `${stemRomaji}saseru` },
    };
    return {
      id: spec.id,
      lesson: spec.lesson,
      jlpt: spec.jlpt,
      group,
      groupLabelVi: spec.groupLabelVi,
      groupLabelEn: spec.groupLabelEn,
      baseKanji,
      baseKana,
      meaningVi: spec.meaningVi,
      meaningEn: spec.meaningEn,
      ruleTagVi: spec.ruleTagVi,
      ruleTagEn: spec.ruleTagEn,
      forms,
      distractors: {
        te: [`${kStem}って`, `${kStem}んで`, `${kStem}いて`],
        nai: [`${kStem}らない`, `${kStem}わない`, `${kStem}くない`],
        ta: [`${kStem}った`, `${kStem}んだ`, `${kStem}いた`],
        potential: [`${kStem}れる`, `${kStem}える`, `${kStem}らせる`],
        volitional: [`${kStem}ろう`, `${kStem}おう`, `${kStem}そう`],
        passive: [`${kStem}れる`, `${kStem}させる`, `${kStem}あれる`],
        causative: [`${kStem}らせる`, `${kStem}せる`, `${kStem}られる`],
        ...spec.customDistractors,
      },
    };
  }

  // Group I (Godan)
  const ending = baseKana.slice(-1);
  const kStem = baseKanji.slice(0, -1);
  const hStem = baseKana.slice(0, -1);
  const tbl = GODAN_TABLE[ending] ?? GODAN_TABLE['る'];

  const isIku = baseKana === 'いく';
  const isAru = baseKana === 'ある';

  const teEnding = isIku ? 'って' : tbl.te;
  const taEnding = isIku ? 'った' : tbl.ta;
  const rTe = isIku ? 'tte' : tbl.rTe;
  const rTa = isIku ? 'tta' : tbl.rTa;

  const naiDisplay = isAru ? 'ない' : `${kStem}${tbl.a}ない`;
  const naiKana = isAru ? 'ない' : `${hStem}${tbl.a}ない`;
  const naiRomaji = isAru ? 'nai' : `${stemRomaji}${tbl.rNai}`;

  const forms: ConjugationItem['forms'] = {
    dict: { display: baseKanji, kana: baseKana, romaji: `${stemRomaji}${tbl.rDict}` },
    masu: { display: `${kStem}${tbl.i}ます`, kana: `${hStem}${tbl.i}ます`, romaji: `${stemRomaji}${tbl.rMasu}` },
    te: { display: `${kStem}${teEnding}`, kana: `${hStem}${teEnding}`, romaji: `${stemRomaji}${rTe}` },
    nai: { display: naiDisplay, kana: naiKana, romaji: naiRomaji },
    ta: { display: `${kStem}${taEnding}`, kana: `${hStem}${taEnding}`, romaji: `${stemRomaji}${rTa}` },
    potential: { display: `${kStem}${tbl.e}る`, kana: `${hStem}${tbl.e}る`, romaji: `${stemRomaji}${tbl.rPot}` },
    volitional: { display: `${kStem}${tbl.o}う`, kana: `${hStem}${tbl.o}う`, romaji: `${stemRomaji}${tbl.rVol}` },
    passive: { display: `${kStem}${tbl.a}れる`, kana: `${hStem}${tbl.a}れる`, romaji: `${stemRomaji}${tbl.rPas}` },
    causative: { display: `${kStem}${tbl.a}せる`, kana: `${hStem}${tbl.a}せる`, romaji: `${stemRomaji}${tbl.rCau}` },
  };

  return {
    id: spec.id,
    lesson: spec.lesson,
    jlpt: spec.jlpt,
    group,
    groupLabelVi: spec.groupLabelVi,
    groupLabelEn: spec.groupLabelEn,
    baseKanji,
    baseKana,
    meaningVi: spec.meaningVi,
    meaningEn: spec.meaningEn,
    ruleTagVi: spec.ruleTagVi,
    ruleTagEn: spec.ruleTagEn,
    forms,
    distractors: {
      te: [`${kStem}${tbl.i}て`, `${kStem}て`, `${kStem}んで`],
      ta: [`${kStem}${tbl.i}た`, `${kStem}た`, `${kStem}んだ`],
      nai: [`${kStem}${tbl.i}ない`, `${kStem}ない`, `${kStem}${tbl.e}ない`],
      potential: [`${kStem}${tbl.e}られる`, `${kStem}${tbl.a}れる`, `${kStem}${tbl.i}られる`],
      volitional: [`${kStem}${tbl.a}よう`, `${kStem}よう`, `${kStem}${tbl.i}よう`],
      passive: [`${kStem}${tbl.e}られる`, `${kStem}${tbl.i}られる`, `${kStem}${tbl.a}せる`],
      causative: [`${kStem}${tbl.e}させる`, `${kStem}${tbl.i}させる`, `${kStem}${tbl.a}れる`],
      ...spec.customDistractors,
    },
  };
}

export const N5_CONJUGATION_BANK: ConjugationItem[] = [
  // N5 Group I Verbs (L04–25)
  makeVerbItem({
    id: 'cj-ikimasu',
    lesson: 5,
    jlpt: 'N5',
    group: 'group1',
    groupLabelVi: 'Động từ Nhóm I (Ngoại lệ)',
    groupLabelEn: 'Group I Verb (Exception)',
    baseKanji: '行く',
    baseKana: 'いく',
    stemRomaji: 'i',
    meaningVi: 'Đi',
    meaningEn: 'To go',
    ruleTagVi: 'Ngoại lệ て/た: き → って',
    ruleTagEn: 'Exception て/た: ki → tte',
    customDistractors: {
      te: ['行いて', '行きって', '行ってて'],
      ta: ['行いた', '行きった', '行くだ'],
      nai: ['行きない', '行いない', '行くくない'],
    },
  }),
  makeVerbItem({
    id: 'cj-kaimasu',
    lesson: 6,
    jlpt: 'N5',
    group: 'group1',
    groupLabelVi: 'Động từ Nhóm I (-う)',
    groupLabelEn: 'Group I Verb (-u)',
    baseKanji: '買う',
    baseKana: 'かう',
    stemRomaji: 'ka',
    meaningVi: 'Mua',
    meaningEn: 'To buy',
    ruleTagVi: 'う → って / わない / える',
    ruleTagEn: 'u → tte / wanai / eru',
    customDistractors: {
      te: ['買いて', '買んで', '買いって'],
      nai: ['買あない', '買いない', '買らない'],
    },
  }),
  makeVerbItem({
    id: 'cj-nomimasu',
    lesson: 6,
    jlpt: 'N5',
    group: 'group1',
    groupLabelVi: 'Động từ Nhóm I (-む)',
    groupLabelEn: 'Group I Verb (-mu)',
    baseKanji: '飲む',
    baseKana: 'のむ',
    stemRomaji: 'no',
    meaningVi: 'Uống',
    meaningEn: 'To drink',
    ruleTagVi: 'む → んで / まない / める',
    ruleTagEn: 'mu → nde / manai / meru',
  }),
  makeVerbItem({
    id: 'cj-yomimasu',
    lesson: 6,
    jlpt: 'N5',
    group: 'group1',
    groupLabelVi: 'Động từ Nhóm I (-む)',
    groupLabelEn: 'Group I Verb (-mu)',
    baseKanji: '読む',
    baseKana: 'よむ',
    stemRomaji: 'yo',
    meaningVi: 'Đọc',
    meaningEn: 'To read',
    ruleTagVi: 'む → んで / まない / める',
    ruleTagEn: 'mu → nde / manai / meru',
  }),
  makeVerbItem({
    id: 'cj-kakimasu',
    lesson: 7,
    jlpt: 'N5',
    group: 'group1',
    groupLabelVi: 'Động từ Nhóm I (-く)',
    groupLabelEn: 'Group I Verb (-ku)',
    baseKanji: '書く',
    baseKana: 'かく',
    stemRomaji: 'ka',
    meaningVi: 'Viết',
    meaningEn: 'To write',
    ruleTagVi: 'く → いて / かない / ける',
    ruleTagEn: 'ku → ite / kanai / keru',
  }),
  makeVerbItem({
    id: 'cj-kikimasu',
    lesson: 6,
    jlpt: 'N5',
    group: 'group1',
    groupLabelVi: 'Động từ Nhóm I (-く)',
    groupLabelEn: 'Group I Verb (-ku)',
    baseKanji: '聞く',
    baseKana: 'きく',
    stemRomaji: 'ki',
    meaningVi: 'Nghe / Hỏi',
    meaningEn: 'To listen / ask',
    ruleTagVi: 'く → いて / かない / ける',
    ruleTagEn: 'ku → ite / kanai / keru',
  }),
  makeVerbItem({
    id: 'cj-oyogimasu',
    lesson: 13,
    jlpt: 'N5',
    group: 'group1',
    groupLabelVi: 'Động từ Nhóm I (-ぐ)',
    groupLabelEn: 'Group I Verb (-gu)',
    baseKanji: '泳ぐ',
    baseKana: 'およぐ',
    stemRomaji: 'oyo',
    meaningVi: 'Bơi',
    meaningEn: 'To swim',
    ruleTagVi: 'ぐ → いで / がない / げる',
    ruleTagEn: 'gu → ide / ganai / geru',
  }),
  makeVerbItem({
    id: 'cj-hanashimasu',
    lesson: 7,
    jlpt: 'N5',
    group: 'group1',
    groupLabelVi: 'Động từ Nhóm I (-す)',
    groupLabelEn: 'Group I Verb (-su)',
    baseKanji: '話す',
    baseKana: 'はなす',
    stemRomaji: 'hana',
    meaningVi: 'Nói chuyện',
    meaningEn: 'To speak / talk',
    ruleTagVi: 'す → して / さない / せる',
    ruleTagEn: 'su → shite / sanai / seru',
  }),
  makeVerbItem({
    id: 'cj-machimasu',
    lesson: 14,
    jlpt: 'N5',
    group: 'group1',
    groupLabelVi: 'Động từ Nhóm I (-つ)',
    groupLabelEn: 'Group I Verb (-tsu)',
    baseKanji: '待つ',
    baseKana: 'まつ',
    stemRomaji: 'ma',
    meaningVi: 'Chờ / Đợi',
    meaningEn: 'To wait',
    ruleTagVi: 'つ → って / たない / てる',
    ruleTagEn: 'tsu → tte / tanai / teru',
  }),
  makeVerbItem({
    id: 'cj-norimasu',
    lesson: 16,
    jlpt: 'N5',
    group: 'group1',
    groupLabelVi: 'Động từ Nhóm I (-る)',
    groupLabelEn: 'Group I Verb (-ru)',
    baseKanji: '乗る',
    baseKana: 'のる',
    stemRomaji: 'no',
    meaningVi: 'Lên xe / đi tàu',
    meaningEn: 'To get on / ride',
    ruleTagVi: 'る (I) → って / らない / れる',
    ruleTagEn: 'ru (I) → tte / ranai / reru',
  }),
  makeVerbItem({
    id: 'cj-asobimasu',
    lesson: 13,
    jlpt: 'N5',
    group: 'group1',
    groupLabelVi: 'Động từ Nhóm I (-ぶ)',
    groupLabelEn: 'Group I Verb (-bu)',
    baseKanji: '遊ぶ',
    baseKana: 'あそぶ',
    stemRomaji: 'aso',
    meaningVi: 'Đi chơi',
    meaningEn: 'To play / hang out',
    ruleTagVi: 'ぶ → んで / ばない / べる',
    ruleTagEn: 'bu → nde / banai / beru',
  }),
  makeVerbItem({
    id: 'cj-kaerimasu',
    lesson: 5,
    jlpt: 'N5',
    group: 'group1',
    groupLabelVi: 'Động từ Nhóm I (-る ngoại lệ)',
    groupLabelEn: 'Group I Verb (-ru exception)',
    baseKanji: '帰る',
    baseKana: 'かえる',
    stemRomaji: 'kae',
    meaningVi: 'Về nhà / Về nước',
    meaningEn: 'To return home',
    ruleTagVi: 'Nhóm I (dù đuôi え+る): って',
    ruleTagEn: 'Group I (-eru exception): tte',
  }),
  makeVerbItem({
    id: 'cj-shiru',
    lesson: 15,
    jlpt: 'N5',
    group: 'group1',
    groupLabelVi: 'Động từ Nhóm I (-る ngoại lệ)',
    groupLabelEn: 'Group I Verb (-ru exception)',
    baseKanji: '知る',
    baseKana: 'しる',
    stemRomaji: 'shi',
    meaningVi: 'Biết',
    meaningEn: 'To know',
    ruleTagVi: 'Nhóm I (dù đuôi い+る): って',
    ruleTagEn: 'Group I (-iru exception): tte',
  }),
  makeVerbItem({
    id: 'cj-kiru-cut',
    lesson: 7,
    jlpt: 'N5',
    group: 'group1',
    groupLabelVi: 'Động từ Nhóm I (-る ngoại lệ)',
    groupLabelEn: 'Group I Verb (-ru exception)',
    baseKanji: '切る',
    baseKana: 'きる',
    stemRomaji: 'ki',
    meaningVi: 'Cắt',
    meaningEn: 'To cut',
    ruleTagVi: 'Nhóm I (cùng âm 着る): 切って',
    ruleTagEn: 'Group I (homophone of 着る): kitte',
  }),
  makeVerbItem({
    id: 'cj-arimasu',
    lesson: 10,
    jlpt: 'N5',
    group: 'group1',
    groupLabelVi: 'Động từ Nhóm I (Ngoại lệ ない)',
    groupLabelEn: 'Group I Verb (ない exception)',
    baseKanji: 'ある',
    baseKana: 'ある',
    stemRomaji: 'a',
    meaningVi: 'Có (đồ vật / sự kiện)',
    meaningEn: 'To exist / have (inanimate)',
    ruleTagVi: 'Ngoại lệ: ある → ない',
    ruleTagEn: 'Exception: aru → nai',
    customDistractors: {
      nai: ['あらない', 'ありない', 'あない'],
      te: ['あて', 'ありて', 'あいて'],
    },
  }),

  // N5 Group II Verbs
  makeVerbItem({
    id: 'cj-tabemasu',
    lesson: 6,
    jlpt: 'N5',
    group: 'group2',
    groupLabelVi: 'Động từ Nhóm II (一段)',
    groupLabelEn: 'Group II Verb (Ichidan)',
    baseKanji: '食べる',
    baseKana: 'たべる',
    stemRomaji: 'tabe',
    meaningVi: 'Ăn',
    meaningEn: 'To eat',
    ruleTagVi: 'Bỏ る → て / ない / られる / よう',
    ruleTagEn: 'Drop る → te / nai / rareru / you',
  }),
  makeVerbItem({
    id: 'cj-mimasu',
    lesson: 6,
    jlpt: 'N5',
    group: 'group2',
    groupLabelVi: 'Động từ Nhóm II (一段 1 âm tiết)',
    groupLabelEn: 'Group II Verb (Short Ichidan)',
    baseKanji: '見る',
    baseKana: 'みる',
    stemRomaji: 'mi',
    meaningVi: 'Xem / Nhìn',
    meaningEn: 'To watch / see',
    ruleTagVi: 'Bỏ る → て / ない / られる / よう',
    ruleTagEn: 'Drop る → te / nai / rareru / you',
  }),
  makeVerbItem({
    id: 'cj-okimasu',
    lesson: 4,
    jlpt: 'N5',
    group: 'group2',
    groupLabelVi: 'Động từ Nhóm II (一段)',
    groupLabelEn: 'Group II Verb (Ichidan)',
    baseKanji: '起きる',
    baseKana: 'おきる',
    stemRomaji: 'oki',
    meaningVi: 'Thức dậy',
    meaningEn: 'To wake up',
    ruleTagVi: 'Nhóm II (dù đuôi い+る): て',
    ruleTagEn: 'Group II (-iru): drop る + te',
  }),
  makeVerbItem({
    id: 'cj-oshiemasu',
    lesson: 7,
    jlpt: 'N5',
    group: 'group2',
    groupLabelVi: 'Động từ Nhóm II (一段)',
    groupLabelEn: 'Group II Verb (Ichidan)',
    baseKanji: '教える',
    baseKana: 'おしえる',
    stemRomaji: 'oshie',
    meaningVi: 'Dạy / Chỉ bảo',
    meaningEn: 'To teach / tell',
    ruleTagVi: 'Bỏ る → て / ない / られる / よう',
    ruleTagEn: 'Drop る → te / nai / rareru / you',
  }),
  makeVerbItem({
    id: 'cj-karimasu',
    lesson: 7,
    jlpt: 'N5',
    group: 'group2',
    groupLabelVi: 'Động từ Nhóm II (一段)',
    groupLabelEn: 'Group II Verb (Ichidan)',
    baseKanji: '借りる',
    baseKana: 'かりる',
    stemRomaji: 'kari',
    meaningVi: 'Mượn / Vay',
    meaningEn: 'To borrow',
    ruleTagVi: 'Nhóm II (-iru): bỏ る + て',
    ruleTagEn: 'Group II (-iru): drop る + te',
  }),
  makeVerbItem({
    id: 'cj-nemasu',
    lesson: 4,
    jlpt: 'N5',
    group: 'group2',
    groupLabelVi: 'Động từ Nhóm II (一段)',
    groupLabelEn: 'Group II Verb (Ichidan)',
    baseKanji: '寝る',
    baseKana: 'ねる',
    stemRomaji: 'ne',
    meaningVi: 'Ngủ',
    meaningEn: 'To sleep',
    ruleTagVi: 'Bỏ る → て / ない / られる / よう',
    ruleTagEn: 'Drop る → te / nai / rareru / you',
  }),

  // N5 Group III Irregular Verbs
  makeVerbItem({
    id: 'cj-shimasu',
    lesson: 6,
    jlpt: 'N5',
    group: 'group3',
    groupLabelVi: 'Động từ Nhóm III (Bất quy tắc)',
    groupLabelEn: 'Group III Verb (Irregular)',
    baseKanji: 'する',
    baseKana: 'する',
    stemRomaji: '',
    meaningVi: 'Làm',
    meaningEn: 'To do',
    ruleTagVi: 'する → できる / しよう / される / させる',
    ruleTagEn: 'suru → dekiru / shiyou / sareru / saseru',
  }),
  makeVerbItem({
    id: 'cj-benkyoushimasu',
    lesson: 4,
    jlpt: 'N5',
    group: 'group3',
    groupLabelVi: 'Động từ Nhóm III (Danh từ + する)',
    groupLabelEn: 'Group III Verb (Noun + する)',
    baseKanji: '勉強する',
    baseKana: 'べんきょうする',
    stemRomaji: 'benkyou',
    meaningVi: 'Học tập',
    meaningEn: 'To study',
    ruleTagVi: '〜する → 〜して / 〜できる / 〜しよう',
    ruleTagEn: '~suru → ~shite / ~dekiru / ~shiyou',
  }),
  makeVerbItem({
    id: 'cj-kimasu',
    lesson: 5,
    jlpt: 'N5',
    group: 'group3',
    groupLabelVi: 'Động từ Nhóm III (Bất quy tắc)',
    groupLabelEn: 'Group III Verb (Irregular)',
    baseKanji: '来る',
    baseKana: 'くる',
    stemRomaji: '',
    meaningVi: 'Đến',
    meaningEn: 'To come',
    ruleTagVi: 'くる → きて / こない / こられる / こよう',
    ruleTagEn: 'kuru → kite / konai / korareru / koyou',
  }),

  // N4 Unit 6 Verbs (Lessons 26–30) — Potential / Transitivity / Purposeful States
  makeVerbItem({
    id: 'cj-n4-mimasu-l26',
    lesson: 26,
    jlpt: 'N4',
    group: 'group1',
    groupLabelVi: 'Động từ Nhóm I (N4 Bài 26)',
    groupLabelEn: 'Group I Verb (N4 L26)',
    baseKanji: '探す',
    baseKana: 'さがす',
    stemRomaji: 'saga',
    meaningVi: 'Tìm kiếm',
    meaningEn: 'To look for / search',
    ruleTagVi: 'す → して / せる (Khả năng) / そう',
    ruleTagEn: 'su → shite / seru (Pot.) / sou',
  }),
  makeVerbItem({
    id: 'cj-n4-tsukuru-l27',
    lesson: 27,
    jlpt: 'N4',
    group: 'group1',
    groupLabelVi: 'Động từ Nhóm I (N4 Bài 27)',
    groupLabelEn: 'Group I Verb (N4 L27)',
    baseKanji: '作る',
    baseKana: 'つくる',
    stemRomaji: 'tsuku',
    meaningVi: 'Làm / Chế tạo / Nấu',
    meaningEn: 'To make / build',
    ruleTagVi: 'る (I) → 作れる (Khả năng)',
    ruleTagEn: 'ru (I) → tsukureru (Potential)',
  }),
  makeVerbItem({
    id: 'cj-n4-kau-l27',
    lesson: 27,
    jlpt: 'N4',
    group: 'group1',
    groupLabelVi: 'Động từ Nhóm I (N4 Bài 27)',
    groupLabelEn: 'Group I Verb (N4 L27)',
    baseKanji: '飼う',
    baseKana: 'かう',
    stemRomaji: 'ka',
    meaningVi: 'Nuôi (thú cưng)',
    meaningEn: 'To keep (a pet)',
    ruleTagVi: 'う → 飼える (Khả năng) / 飼われる',
    ruleTagEn: 'u → kaeru (Pot.) / kawareru',
  }),
  makeVerbItem({
    id: 'cj-n4-tateru-l27',
    lesson: 27,
    jlpt: 'N4',
    group: 'group2',
    groupLabelVi: 'Động từ Nhóm II (N4 Bài 27)',
    groupLabelEn: 'Group II Verb (N4 L27)',
    baseKanji: '建てる',
    baseKana: 'たてる',
    stemRomaji: 'tate',
    meaningVi: 'Xây dựng',
    meaningEn: 'To build',
    ruleTagVi: 'Nhóm II → 建てられる (Khả năng / Bị động)',
    ruleTagEn: 'Group II → taterareru (Pot. / Passive)',
  }),
  makeVerbItem({
    id: 'cj-n4-hashiru-l27',
    lesson: 27,
    jlpt: 'N4',
    group: 'group1',
    groupLabelVi: 'Động từ Nhóm I (-る ngoại lệ · N4 L27)',
    groupLabelEn: 'Group I Verb (-ru exception · N4 L27)',
    baseKanji: '走る',
    baseKana: 'はしる',
    stemRomaji: 'hashi',
    meaningVi: 'Chạy',
    meaningEn: 'To run',
    ruleTagVi: 'Bẫy -iru Nhóm I: 走って / 走れる',
    ruleTagEn: 'Group I -iru trap: hashitte / hashireru',
  }),
  makeVerbItem({
    id: 'cj-n4-erabu-l28',
    lesson: 28,
    jlpt: 'N4',
    group: 'group1',
    groupLabelVi: 'Động từ Nhóm I (-ぶ · N4 Bài 28)',
    groupLabelEn: 'Group I Verb (-bu · N4 L28)',
    baseKanji: '選ぶ',
    baseKana: 'えらぶ',
    stemRomaji: 'era',
    meaningVi: 'Chọn lựa',
    meaningEn: 'To choose / select',
    ruleTagVi: 'ぶ → んで / べる / ぼう',
    ruleTagEn: 'bu → nde / beru / bou',
  }),
  makeVerbItem({
    id: 'cj-n4-kayoimasu-l28',
    lesson: 28,
    jlpt: 'N4',
    group: 'group1',
    groupLabelVi: 'Động từ Nhóm I (-う · N4 Bài 28)',
    groupLabelEn: 'Group I Verb (-u · N4 L28)',
    baseKanji: '通う',
    baseKana: 'かよう',
    stemRomaji: 'kayo',
    meaningVi: 'Đi lại (đến trường/chỗ làm)',
    meaningEn: 'To commute / attend regularly',
    ruleTagVi: 'う → って / わない / える',
    ruleTagEn: 'u → tte / wanai / eru',
  }),
  makeVerbItem({
    id: 'cj-n4-wasureru-l29',
    lesson: 29,
    jlpt: 'N4',
    group: 'group2',
    groupLabelVi: 'Động từ Nhóm II (N4 Bài 29)',
    groupLabelEn: 'Group II Verb (N4 L29)',
    baseKanji: '忘れる',
    baseKana: 'わすれる',
    stemRomaji: 'wasure',
    meaningVi: 'Quên',
    meaningEn: 'To forget',
    ruleTagVi: 'Nhóm II: 忘れて / 忘れられる',
    ruleTagEn: 'Group II: wasurete / wasurerareru',
  }),
  makeVerbItem({
    id: 'cj-n4-kakeru-l29',
    lesson: 29,
    jlpt: 'N4',
    group: 'group2',
    groupLabelVi: 'Động từ Nhóm II (N4 Bài 29)',
    groupLabelEn: 'Group II Verb (N4 L29)',
    baseKanji: '掛ける',
    baseKana: 'かける',
    stemRomaji: 'kake',
    meaningVi: 'Khóa (cửa) / Treo',
    meaningEn: 'To lock / hang',
    ruleTagVi: 'Nhóm II: 掛けて / 掛けよう',
    ruleTagEn: 'Group II: kakete / kakeyou',
  }),
  makeVerbItem({
    id: 'cj-n4-naraberu-l30',
    lesson: 30,
    jlpt: 'N4',
    group: 'group2',
    groupLabelVi: 'Động từ Nhóm II (N4 Bài 30)',
    groupLabelEn: 'Group II Verb (N4 L30)',
    baseKanji: '並べる',
    baseKana: 'ならべる',
    stemRomaji: 'narabe',
    meaningVi: 'Xếp hàng / Bày biện',
    meaningEn: 'To line up / arrange',
    ruleTagVi: 'Nhóm II: 並べて / 並べよう',
    ruleTagEn: 'Group II: narabete / narabeyou',
  }),
  makeVerbItem({
    id: 'cj-n4-shimau-l30',
    lesson: 30,
    jlpt: 'N4',
    group: 'group1',
    groupLabelVi: 'Động từ Nhóm I (N4 Bài 30)',
    groupLabelEn: 'Group I Verb (N4 L30)',
    baseKanji: 'しまう',
    baseKana: 'しまう',
    stemRomaji: 'shima',
    meaningVi: 'Cất đi / Để vào chỗ',
    meaningEn: 'To put away / store',
    ruleTagVi: 'う → しまって / しまわない / しまえる',
    ruleTagEn: 'u → shimatte / shimawanai / shimaeru',
  }),
  makeVerbItem({
    id: 'cj-n4-yoyakusuru-l30',
    lesson: 30,
    jlpt: 'N4',
    group: 'group3',
    groupLabelVi: 'Động từ Nhóm III (N4 Bài 30)',
    groupLabelEn: 'Group III Verb (N4 L30)',
    baseKanji: '予約する',
    baseKana: 'よやくする',
    stemRomaji: 'yoyaku',
    meaningVi: 'Đặt trước (phòng/vé)',
    meaningEn: 'To reserve / book',
    ruleTagVi: '〜する → 予約して / 予約できる / 予約しよう',
    ruleTagEn: '~suru → yoyaku shite / dekiru / shiyou',
  }),

  // N4 Unit 7 Verbs (Lessons 31–35) — Volitional / Advice / Imperative / Instructions / Ba-Conditionals
  makeVerbItem({
    id: 'cj-n4-tsuzukeru-l31',
    lesson: 31,
    jlpt: 'N4',
    group: 'group2',
    groupLabelVi: 'Động từ Nhóm II (N4 Bài 31)',
    groupLabelEn: 'Group II Verb (N4 L31)',
    baseKanji: '続ける',
    baseKana: 'つづける',
    stemRomaji: 'tsuzuke',
    meaningVi: 'Tiếp tục (tha động từ)',
    meaningEn: 'To continue (transitive)',
    ruleTagVi: 'Nhóm II: 続けよう (Ý chí) / 続けられる',
    ruleTagEn: 'Group II: tsuzukeyou (Volitional) / tsuzukerareru',
  }),
  makeVerbItem({
    id: 'cj-n4-mitsukeru-l31',
    lesson: 31,
    jlpt: 'N4',
    group: 'group2',
    groupLabelVi: 'Động từ Nhóm II (N4 Bài 31)',
    groupLabelEn: 'Group II Verb (N4 L31)',
    baseKanji: '見つける',
    baseKana: 'みつける',
    stemRomaji: 'mitsuke',
    meaningVi: 'Tìm thấy',
    meaningEn: 'To find / discover',
    ruleTagVi: 'Nhóm II: 見つけよう / 見つけたほうがいい',
    ruleTagEn: 'Group II: mitsukeyou / mitsuketa',
  }),
  makeVerbItem({
    id: 'cj-n4-nokoru-l31',
    lesson: 31,
    jlpt: 'N4',
    group: 'group1',
    groupLabelVi: 'Động từ Nhóm I (-る · N4 Bài 31)',
    groupLabelEn: 'Group I Verb (-ru · N4 L31)',
    baseKanji: '残る',
    baseKana: 'のこる',
    stemRomaji: 'noko',
    meaningVi: 'Ở lại / Còn sót lại',
    meaningEn: 'To remain / be left over',
    ruleTagVi: 'る (I): 残ろう (Ý chí) / 残って / 残らない',
    ruleTagEn: 'ru (I): nokorou (Vol.) / nokotte / nokoranai',
  }),
  makeVerbItem({
    id: 'cj-n4-sotsugyousuru-l31',
    lesson: 31,
    jlpt: 'N4',
    group: 'group3',
    groupLabelVi: 'Động từ Nhóm III (N4 Bài 31)',
    groupLabelEn: 'Group III Verb (N4 L31)',
    baseKanji: '卒業する',
    baseKana: 'そつぎょうする',
    stemRomaji: 'sotsugyou',
    meaningVi: 'Tốt nghiệp',
    meaningEn: 'To graduate',
    ruleTagVi: '〜する: 卒業しよう / 卒業できる',
    ruleTagEn: '~suru: sotsugyou shiyou / dekiru',
  }),
  makeVerbItem({
    id: 'cj-n4-goukaku-l32',
    lesson: 32,
    jlpt: 'N4',
    group: 'group3',
    groupLabelVi: 'Động từ Nhóm III (N4 Bài 32)',
    groupLabelEn: 'Group III Verb (N4 L32)',
    baseKanji: '合格する',
    baseKana: 'ごうかくする',
    stemRomaji: 'goukaku',
    meaningVi: 'Đỗ / Trúng tuyển kỳ thi',
    meaningEn: 'To pass (an exam)',
    ruleTagVi: '〜する: 合格しよう / 合格したほうがいい',
    ruleTagEn: '~suru: goukaku shiyou / dekiru',
  }),
  makeVerbItem({
    id: 'cj-n4-undousuru-l32',
    lesson: 32,
    jlpt: 'N4',
    group: 'group3',
    groupLabelVi: 'Động từ Nhóm III (N4 Bài 32)',
    groupLabelEn: 'Group III Verb (N4 L32)',
    baseKanji: '運動する',
    baseKana: 'うんどうする',
    stemRomaji: 'undou',
    meaningVi: 'Vận động / Tập thể dục',
    meaningEn: 'To exercise',
    ruleTagVi: '〜する: 運動しよう / 運動したほうがいい',
    ruleTagEn: '~suru: undou shiyou / shita hou ga ii',
  }),
  makeVerbItem({
    id: 'cj-n4-hiyasu-l32',
    lesson: 32,
    jlpt: 'N4',
    group: 'group1',
    groupLabelVi: 'Động từ Nhóm I (-す · N4 Bài 32)',
    groupLabelEn: 'Group I Verb (-su · N4 L32)',
    baseKanji: '冷やす',
    baseKana: 'ひやす',
    stemRomaji: 'hiya',
    meaningVi: 'Làm mát / Chườm lạnh',
    meaningEn: 'To cool / chill',
    ruleTagVi: 'す → して / さず / せる / そう',
    ruleTagEn: 'su → shite / sanai / seru / sou',
  }),
  makeVerbItem({
    id: 'cj-n4-nigeru-l33',
    lesson: 33,
    jlpt: 'N4',
    group: 'group2',
    groupLabelVi: 'Động từ Nhóm II (N4 Bài 33)',
    groupLabelEn: 'Group II Verb (N4 L33)',
    baseKanji: '逃げる',
    baseKana: 'にげる',
    stemRomaji: 'nige',
    meaningVi: 'Chạy trốn / Thoát thân',
    meaningEn: 'To run away / escape',
    ruleTagVi: 'Nhóm II: 逃げて / 逃げよう / 逃げられる',
    ruleTagEn: 'Group II: nigete / nigeyou / nigerareru',
  }),
  makeVerbItem({
    id: 'cj-n4-sawagu-l33',
    lesson: 33,
    jlpt: 'N4',
    group: 'group1',
    groupLabelVi: 'Động từ Nhóm I (-ぐ · N4 Bài 33)',
    groupLabelEn: 'Group I Verb (-gu · N4 L33)',
    baseKanji: '騒ぐ',
    baseKana: 'さわぐ',
    stemRomaji: 'sawa',
    meaningVi: 'Làm ồn / Gây náo loạn',
    meaningEn: 'To make noise / fuss',
    ruleTagVi: 'ぐ → いで / がない / げる / ごう',
    ruleTagEn: 'gu → ide / ganai / geru / gou',
  }),
  makeVerbItem({
    id: 'cj-n4-mamoru-l33',
    lesson: 33,
    jlpt: 'N4',
    group: 'group1',
    groupLabelVi: 'Động từ Nhóm I (-る · N4 Bài 33)',
    groupLabelEn: 'Group I Verb (-ru · N4 L33)',
    baseKanji: '守る',
    baseKana: 'まもる',
    stemRomaji: 'mamo',
    meaningVi: 'Bảo vệ / Tuân thủ (quy tắc)',
    meaningEn: 'To protect / obey (rules)',
    ruleTagVi: 'る (I): 守って / 守らない / 守ろう',
    ruleTagEn: 'ru (I): mamotte / mamoranai / mamorou',
  }),
  makeVerbItem({
    id: 'cj-n4-tsutaeru-l33',
    lesson: 33,
    jlpt: 'N4',
    group: 'group2',
    groupLabelVi: 'Động từ Nhóm II (N4 Bài 33)',
    groupLabelEn: 'Group II Verb (N4 L33)',
    baseKanji: '伝える',
    baseKana: 'つたえる',
    stemRomaji: 'tsutae',
    meaningVi: 'Nhắn lại / Truyền đạt',
    meaningEn: 'To convey / pass along a message',
    ruleTagVi: 'Nhóm II: 伝えて / 伝えよう / 伝えられる',
    ruleTagEn: 'Group II: tsutaete / tsutaeyou / tsutaerareru',
  }),
  makeVerbItem({
    id: 'cj-n4-migaku-l34',
    lesson: 34,
    jlpt: 'N4',
    group: 'group1',
    groupLabelVi: 'Động từ Nhóm I (-く · N4 Bài 34)',
    groupLabelEn: 'Group I Verb (-ku · N4 L34)',
    baseKanji: '磨く',
    baseKana: 'みがく',
    stemRomaji: 'miga',
    meaningVi: 'Đánh (răng) / Đánh bóng',
    meaningEn: 'To brush (teeth) / polish',
    ruleTagVi: 'く → いて / かない / ける / こう',
    ruleTagEn: 'ku → ite / kanai / keru / kou',
  }),
  makeVerbItem({
    id: 'cj-n4-kumitateru-l34',
    lesson: 34,
    jlpt: 'N4',
    group: 'group2',
    groupLabelVi: 'Động từ Nhóm II (N4 Bài 34)',
    groupLabelEn: 'Group II Verb (N4 L34)',
    baseKanji: '組み立てる',
    baseKana: 'くみたてる',
    stemRomaji: 'kumitate',
    meaningVi: 'Lắp ráp',
    meaningEn: 'To assemble / put together',
    ruleTagVi: 'Nhóm II: 組み立てて / 組み立てよう',
    ruleTagEn: 'Group II: kumitatete / kumitateyou',
  }),
  makeVerbItem({
    id: 'cj-n4-oru-l34',
    lesson: 34,
    jlpt: 'N4',
    group: 'group1',
    groupLabelVi: 'Động từ Nhóm I (-る · N4 Bài 34)',
    groupLabelEn: 'Group I Verb (-ru · N4 L34)',
    baseKanji: '折る',
    baseKana: 'おる',
    stemRomaji: 'o',
    meaningVi: 'Gấp (giấy) / Bẻ gãy',
    meaningEn: 'To fold / break',
    ruleTagVi: 'る (I): 折って / 折らない / 折れる',
    ruleTagEn: 'ru (I): otte / oranai / oreru',
  }),
  makeVerbItem({
    id: 'cj-n4-saku-l35',
    lesson: 35,
    jlpt: 'N4',
    group: 'group1',
    groupLabelVi: 'Động từ Nhóm I (-く · N4 Bài 35)',
    groupLabelEn: 'Group I Verb (-ku · N4 L35)',
    baseKanji: '咲く',
    baseKana: 'さく',
    stemRomaji: 'sa',
    meaningVi: 'Nở (hoa)',
    meaningEn: 'To bloom',
    ruleTagVi: 'く → 咲いて / 咲かない / 咲く',
    ruleTagEn: 'ku → saite / sakanai / saku',
  }),
  makeVerbItem({
    id: 'cj-n4-kawaru-l35',
    lesson: 35,
    jlpt: 'N4',
    group: 'group1',
    groupLabelVi: 'Động từ Nhóm I (-る · N4 Bài 35)',
    groupLabelEn: 'Group I Verb (-ru · N4 L35)',
    baseKanji: '変わる',
    baseKana: 'かわる',
    stemRomaji: 'kawa',
    meaningVi: 'Thay đổi (tự động từ)',
    meaningEn: 'To change (intransitive)',
    ruleTagVi: 'る (I): 変わって / 変わらない / 変わろう',
    ruleTagEn: 'ru (I): kawatte / kawaranai / kawarou',
  }),
  makeVerbItem({
    id: 'cj-n4-komaru-l35',
    lesson: 35,
    jlpt: 'N4',
    group: 'group1',
    groupLabelVi: 'Động từ Nhóm I (-る · N4 Bài 35)',
    groupLabelEn: 'Group I Verb (-ru · N4 L35)',
    baseKanji: '困る',
    baseKana: 'こまる',
    stemRomaji: 'koma',
    meaningVi: 'Gặp rắc rối / Khó xử',
    meaningEn: 'To be in trouble / at a loss',
    ruleTagVi: 'る (I): 困って / 困らない / 困ろう',
    ruleTagEn: 'ru (I): komatte / komaranai / komarou',
  }),
  makeVerbItem({
    id: 'cj-n4-hirou-l35',
    lesson: 35,
    jlpt: 'N4',
    group: 'group1',
    groupLabelVi: 'Động từ Nhóm I (-う · N4 Bài 35)',
    groupLabelEn: 'Group I Verb (-u · N4 L35)',
    baseKanji: '拾う',
    baseKana: 'ひろう',
    stemRomaji: 'hiro',
    meaningVi: 'Nhặt lên',
    meaningEn: 'To pick up',
    ruleTagVi: 'う → 拾って / 拾わない / 拾える',
    ruleTagEn: 'u → hirotte / hirowanai / hiroeru',
  }),

  // i-Adjectives
  {
    id: 'cj-ii',
    lesson: 8,
    jlpt: 'N5',
    group: 'i-adj',
    groupLabelVi: 'Tính từ い (Bất quy tắc)',
    groupLabelEn: 'い-Adjective (Irregular)',
    baseKanji: 'いい',
    baseKana: 'いい',
    meaningVi: 'Tốt / Hay',
    meaningEn: 'Good',
    ruleTagVi: 'Gốc よ-: よくない / よかった / よくて',
    ruleTagEn: 'Stem yo-: yokunai / yokatta / yokute',
    forms: {
      masu: { display: 'いいです', kana: 'いいです', romaji: 'ii desu' },
      te: { display: 'よくて', kana: 'よくて', romaji: 'yokute' },
      nai: { display: 'よくない', kana: 'よくない', romaji: 'yokunai' },
      ta: { display: 'よかった', kana: 'よかった', romaji: 'yokatta' },
      dict: { display: 'いい', kana: 'いい', romaji: 'ii' },
    },
    distractors: {
      te: ['いくて', 'いいで', 'よくって'],
      nai: ['いくない', 'いいじゃない', 'よいない'],
      ta: ['いかった', 'いいだった', 'よった'],
    },
  },
  {
    id: 'cj-ookii',
    lesson: 8,
    jlpt: 'N5',
    group: 'i-adj',
    groupLabelVi: 'Tính từ い',
    groupLabelEn: 'い-Adjective',
    baseKanji: '大きい',
    baseKana: 'おおきい',
    meaningVi: 'To / Lớn',
    meaningEn: 'Big / Large',
    ruleTagVi: 'Bỏ い → くて / くない / かった',
    ruleTagEn: 'Drop い → kute / kunai / katta',
    forms: {
      masu: { display: '大きいです', kana: 'おおきいです', romaji: 'ookii desu' },
      te: { display: '大きくて', kana: 'おおきくて', romaji: 'ookikute' },
      nai: { display: '大きくない', kana: 'おおきくない', romaji: 'ookikunai' },
      ta: { display: '大きかった', kana: 'おおきかった', romaji: 'ookikatta' },
      dict: { display: '大きい', kana: 'おおきい', romaji: 'ookii' },
    },
    distractors: {
      te: ['大きいで', '大きいって', '大きくって'],
      nai: ['大きいじゃない', '大きいない', '大きかったない'],
      ta: ['大きいだった', '大きた', '大きくだった'],
    },
  },
  {
    id: 'cj-atarashii',
    lesson: 8,
    jlpt: 'N5',
    group: 'i-adj',
    groupLabelVi: 'Tính từ い',
    groupLabelEn: 'い-Adjective',
    baseKanji: '新しい',
    baseKana: 'あたらしい',
    meaningVi: 'Mới',
    meaningEn: 'New',
    ruleTagVi: 'Bỏ い → くて / くない / かった',
    ruleTagEn: 'Drop い → kute / kunai / katta',
    forms: {
      masu: { display: '新しいです', kana: 'あたらしいです', romaji: 'atarashii desu' },
      te: { display: '新しくて', kana: 'あたらしくて', romaji: 'atarashikute' },
      nai: { display: '新しくない', kana: 'あたらしくない', romaji: 'atarashikunai' },
      ta: { display: '新しかった', kana: 'あたらしかった', romaji: 'atarashikatta' },
      dict: { display: '新しい', kana: 'あたらしい', romaji: 'atarashii' },
    },
    distractors: {
      te: ['新しいで', '新して', '新しいて'],
      nai: ['新しいじゃない', '新しない', '新しくなかった'],
      ta: ['新しいだった', '新した', '新しかったった'],
    },
  },
  {
    id: 'cj-isogashii',
    lesson: 8,
    jlpt: 'N5',
    group: 'i-adj',
    groupLabelVi: 'Tính từ い',
    groupLabelEn: 'い-Adjective',
    baseKanji: '忙しい',
    baseKana: 'いそがしい',
    meaningVi: 'Bận rộn',
    meaningEn: 'Busy',
    ruleTagVi: 'Bỏ い → くて / くない / かった',
    ruleTagEn: 'Drop い → kute / kunai / katta',
    forms: {
      masu: { display: '忙しいです', kana: 'いそがしいです', romaji: 'isogashii desu' },
      te: { display: '忙しくて', kana: 'いそがしくて', romaji: 'isogashikute' },
      nai: { display: '忙しくない', kana: 'いそがしくない', romaji: 'isogashikunai' },
      ta: { display: '忙しかった', kana: 'いそがしかった', romaji: 'isogashikatta' },
      dict: { display: '忙しい', kana: 'いそがしい', romaji: 'isogashii' },
    },
    distractors: {
      te: ['忙しいで', '忙して', '忙しくって'],
      nai: ['忙しいじゃない', '忙しない', '忙しいない'],
    },
  },

  // na-Adjectives
  {
    id: 'cj-shizuka',
    lesson: 8,
    jlpt: 'N5',
    group: 'na-adj',
    groupLabelVi: 'Tính từ な',
    groupLabelEn: 'な-Adjective',
    baseKanji: '静か',
    baseKana: 'しずか',
    meaningVi: 'Yên tĩnh',
    meaningEn: 'Quiet',
    ruleTagVi: 'な-Adj + で / じゃない / だった',
    ruleTagEn: 'な-Adj + de / janai / datta',
    forms: {
      masu: { display: '静かです', kana: 'しずかです', romaji: 'shizuka desu' },
      te: { display: '静かで', kana: 'しずかで', romaji: 'shizuka de' },
      nai: { display: '静かじゃない', kana: 'しずかじゃない', romaji: 'shizuka janai' },
      ta: { display: '静かだった', kana: 'しずかだった', romaji: 'shizuka datta' },
      dict: { display: '静かだ', kana: 'しずかだ', romaji: 'shizuka da' },
    },
    distractors: {
      te: ['静かくて', '静かって', '静かなで'],
      nai: ['静かくない', '静かない', '静かなじゃない'],
      ta: ['静かかった', '静かなだった', '静かた'],
    },
  },
  {
    id: 'cj-genki',
    lesson: 8,
    jlpt: 'N5',
    group: 'na-adj',
    groupLabelVi: 'Tính từ な',
    groupLabelEn: 'な-Adjective',
    baseKanji: '元気',
    baseKana: 'げんき',
    meaningVi: 'Khỏe mạnh / Vui vẻ',
    meaningEn: 'Healthy / Energetic',
    ruleTagVi: 'な-Adj + で / じゃない / だった',
    ruleTagEn: 'な-Adj + de / janai / datta',
    forms: {
      masu: { display: '元気です', kana: 'げんきです', romaji: 'genki desu' },
      te: { display: '元気で', kana: 'げんきで', romaji: 'genki de' },
      nai: { display: '元気じゃない', kana: 'げんきじゃない', romaji: 'genki janai' },
      ta: { display: '元気だった', kana: 'げんきだった', romaji: 'genki datta' },
      dict: { display: '元気だ', kana: 'げんきだ', romaji: 'genki da' },
    },
    distractors: {
      te: ['元気くて', '元気って', '元気なで'],
      nai: ['元気くない', '元気ない', '元気なじゃない'],
    },
  },
  {
    id: 'cj-benri',
    lesson: 8,
    jlpt: 'N5',
    group: 'na-adj',
    groupLabelVi: 'Tính từ な',
    groupLabelEn: 'な-Adjective',
    baseKanji: '便利',
    baseKana: 'べんり',
    meaningVi: 'Tiện lợi',
    meaningEn: 'Convenient',
    ruleTagVi: 'な-Adj + で / じゃない / だった',
    ruleTagEn: 'な-Adj + de / janai / datta',
    forms: {
      masu: { display: '便利です', kana: 'べんりです', romaji: 'benri desu' },
      te: { display: '便利で', kana: 'べんりで', romaji: 'benri de' },
      nai: { display: '便利じゃない', kana: 'べんりじゃない', romaji: 'benri janai' },
      ta: { display: '便利だった', kana: 'べんりだった', romaji: 'benri datta' },
      dict: { display: '便利だ', kana: 'べんりだ', romaji: 'benri da' },
    },
    distractors: {
      te: ['便利くて', '便利って', '便利なで'],
      ta: ['便利かった', '便利なだった', '便利た'],
    },
  },
];

export const PARTICLE_DRILL_BANK: ParticleDrillItem[] = [
  {
    id: 'pt-l06-wo-de',
    lesson: 6,
    jlpt: 'N5',
    patternTag: 'Địa điểm hành động (で)',
    promptBefore: '図書館',
    promptAfter: '日本語を勉強します。',
    kanaReading: 'としょかんで にほんごを べんきょうします。',
    meaningVi: 'Tôi học tiếng Nhật ở thư viện.',
    meaningEn: 'I study Japanese at the library.',
    options: ['で', 'に', 'へ', 'を'],
    correctIdx: 0,
    explanationVi: 'で đánh dấu địa điểm diễn ra hành động chủ động (học, ăn, làm việc). に dùng cho tồn tại hoặc đích đến.',
    explanationEn: 'で marks the venue where an active action takes place; に marks existence or destination.',
  },
  {
    id: 'pt-l10-ni-ga',
    lesson: 10,
    jlpt: 'N5',
    patternTag: 'Tồn tại (に + います/あります)',
    promptBefore: '部屋の中',
    promptAfter: '猫がいます。',
    kanaReading: 'へやの なかに ねこが います。',
    meaningVi: 'Trong phòng có một con mèo.',
    meaningEn: 'There is a cat inside the room.',
    options: ['に', 'で', 'を', 'と'],
    correctIdx: 0,
    explanationVi: 'Với động từ chỉ sự tồn tại (います / あります), vị trí luôn đi với trợ từ に.',
    explanationEn: 'With existence verbs (います / あります), location always takes particle に.',
  },
  {
    id: 'pt-l17-madeni',
    lesson: 17,
    jlpt: 'N5',
    patternTag: 'Hạn chót (までに vs まで)',
    promptBefore: '金曜日',
    promptAfter: 'レポートを出さなければなりません。',
    kanaReading: 'きんようびまでに レポートを ださなければ なりません。',
    meaningVi: 'Phải nộp báo cáo trước/muộn nhất vào thứ Sáu.',
    meaningEn: 'I must submit the report by Friday.',
    options: ['までに', 'まで', 'に', 'から'],
    correctIdx: 0,
    explanationVi: 'までに chỉ hạn chót của hành động một lần (nộp bài); まで chỉ trạng thái kéo dài liên tục.',
    explanationEn: 'までに marks a deadline for a one-off action; まで marks continuous duration.',
  },
  {
    id: 'pt-l26-ndesu',
    lesson: 26,
    jlpt: 'N4',
    patternTag: 'Giải thích bối cảnh (んですが)',
    promptBefore: '日本語を習いたいんです',
    promptAfter: '、いい先生を紹介していただけませんか。',
    kanaReading: 'にほんごを ならいたいんですが、いい せんせいを しょうかいして いただけませんか。',
    meaningVi: 'Tôi muốn học tiếng Nhật, anh/chị có thể giới thiệu giáo viên giúp tôi không?',
    meaningEn: 'I want to learn Japanese — could you introduce a good teacher?',
    options: ['が', 'を', 'に', 'で'],
    correctIdx: 0,
    explanationVi: 'Mẫu 〜んですが dùng để mở đầu lời nhờ vả/hỏi thăm thật lịch sự và mềm mại.',
    explanationEn: '〜んですが softens requests by stating context before asking.',
  },
  {
    id: 'pt-l27-potential-ga',
    lesson: 27,
    jlpt: 'N4',
    patternTag: 'Thể Khả năng đi với が',
    promptBefore: '私は漢字',
    promptAfter: '少し読めます。',
    kanaReading: 'わたしは かんじが すこし よめます。',
    meaningVi: 'Tôi có thể đọc được một ít chữ Kanji.',
    meaningEn: 'I can read a little Kanji.',
    options: ['が', 'を', 'で', 'へ'],
    correctIdx: 0,
    explanationVi: 'Động từ Thể Khả năng (読めます・話せます) và 見え/聞こえ đánh dấu đối tượng bằng が thay cho を.',
    explanationEn: 'Potential verbs and 見える/聞こえる mark their target object with が instead of を.',
  },
  {
    id: 'pt-l27-shika-nai',
    lesson: 27,
    jlpt: 'N4',
    patternTag: 'Giới hạn phủ định (しか〜ない)',
    promptBefore: '時間があと５分',
    promptAfter: 'ありません。',
    kanaReading: 'じかんが あと ５ふんしか ありません。',
    meaningVi: 'Chỉ còn vỏn vẹn 5 phút nữa thôi.',
    meaningEn: 'There are only 5 minutes left.',
    options: ['しか', 'だけ', 'ばかり', 'ほど'],
    correctIdx: 0,
    explanationVi: 'しか luôn bắt buộc đi kèm đuôi phủ định (ありません・できません) để nhấn mạnh cảm giác ít ỏi.',
    explanationEn: 'しか always pairs with a negative verb ending to emphasize insufficiency ("only").',
  },
  {
    id: 'pt-l28-nagara',
    lesson: 28,
    jlpt: 'N4',
    patternTag: 'Hai việc đồng thời (ながら)',
    promptBefore: '音楽を聞き',
    promptAfter: '、散歩します。',
    kanaReading: 'おんがくを ききながら、さんぽします。',
    meaningVi: 'Tôi vừa nghe nhạc vừa đi dạo.',
    meaningEn: 'I take a walk while listening to music.',
    options: ['ながら', 'たり', 'ので', 'し'],
    correctIdx: 0,
    explanationVi: 'V(ます bỏ ます) + ながら diễn tả hai hành động xảy ra cùng lúc (hành động chính đứng ở vế sau).',
    explanationEn: 'V-stem + ながら expresses two simultaneous actions by the same subject.',
  },
  {
    id: 'pt-l29-ga-teimasu',
    lesson: 29,
    jlpt: 'N4',
    patternTag: 'Trạng thái tự động từ (が + ている)',
    promptBefore: 'あ、窓',
    promptAfter: '開いていますよ。',
    kanaReading: 'あ、まどが あいていますよ。',
    meaningVi: 'Ơ, cửa sổ đang mở kìa.',
    meaningEn: 'Oh, the window is open.',
    options: ['が', 'を', 'に', 'で'],
    correctIdx: 0,
    explanationVi: 'Khi miêu tả kết quả trạng thái hiện hữu trước mắt bằng tự động từ (開いています・閉まっています), chủ thể đi với が.',
    explanationEn: 'Intransitive resultant states (〜ている) mark the observed subject with が.',
  },
  {
    id: 'pt-l30-ni-tearu',
    lesson: 30,
    jlpt: 'N4',
    patternTag: 'Vị trí trạng thái có chủ đích (に〜てある)',
    promptBefore: '机の上',
    promptAfter: '資料が並べてあります。',
    kanaReading: 'つくえの うえに しりょうが ならべて あります。',
    meaningVi: 'Trên bàn đã được xếp sẵn tài liệu.',
    meaningEn: 'Documents are arranged on the desk.',
    options: ['に', 'で', 'を', 'から'],
    correctIdx: 0,
    explanationVi: 'Trong mẫu N1 に N2 が V-てある, vị trí đặt đồ vật dùng trợ từ に và đối tượng dùng が.',
    explanationEn: 'In N1 に N2 が V-てある, the resting location takes に and the arranged object takes が.',
  },
  {
    id: 'pt-l31-ikoutoomou',
    lesson: 31,
    jlpt: 'N4',
    patternTag: 'Dự định (意向形 + と思っています)',
    promptBefore: '来月から日本語学校で勉強しよう',
    promptAfter: '思っています。',
    kanaReading: 'らいげつから にほんごがっこうで べんきょうしようと おもっています。',
    meaningVi: 'Tôi đang dự định từ tháng sau sẽ học ở trường tiếng Nhật.',
    meaningEn: 'I am thinking of studying at a Japanese school starting next month.',
    options: ['と', 'を', 'に', 'が'],
    correctIdx: 0,
    explanationVi: 'Thể Ý chí (〜よう／〜おう) luôn kết nối với と思っています bằng trợ từ trích dẫn と.',
    explanationEn: 'The volitional form connects to と思っています via quotation particle と.',
  },
  {
    id: 'pt-l32-hougaii',
    lesson: 32,
    jlpt: 'N4',
    patternTag: 'Lời khuyên (Vた ほうが いいです)',
    promptBefore: '熱があるときは、お風呂に入らないほう',
    promptAfter: 'いいですよ。',
    kanaReading: 'ねつがある ときは、おふろに はいらない ほうが いいですよ。',
    meaningVi: 'Khi bị sốt thì không nên tắm bồn đâu nhé.',
    meaningEn: 'When you have a fever, you had better not take a bath.',
    options: ['が', 'を', 'は', 'に'],
    correctIdx: 0,
    explanationVi: 'Mẫu lời khuyên cố định là Vた／Vない + ほうが + いいです (trợ từ が giữa ほう và いい).',
    explanationEn: 'The fixed advice pattern is Vた / Vない + ほうが + いいです.',
  },
  {
    id: 'pt-l33-toiuimi',
    lesson: 33,
    jlpt: 'N4',
    patternTag: 'Giải thích ý nghĩa & Biển báo (と・という)',
    promptBefore: 'あの漢字は「立入禁止」',
    promptAfter: '書いてあります。',
    kanaReading: 'あの かんじは「たちいりきんし」と かいて あります。',
    meaningVi: 'Chữ Kanji kia có viết là "Cấm vào".',
    meaningEn: 'Those kanji say "Keep Out / No Entry".',
    options: ['と', 'を', 'に', 'で'],
    correctIdx: 0,
    explanationVi: 'Nội dung được viết trên biển báo hoặc lời nhắn được trích dẫn trước 書いてあります bằng と.',
    explanationEn: 'Exact text written on a sign is quoted with と before 書いてあります.',
  },
  {
    id: 'pt-l34-toorini',
    lesson: 34,
    jlpt: 'N4',
    patternTag: 'Làm đúng theo hướng dẫn (Nの とおりに)',
    promptBefore: '説明書の図',
    promptAfter: 'とおりに組み立ててください。',
    kanaReading: 'せつめいしょの ずの とおりに くみたてて ください。',
    meaningVi: 'Hãy lắp ráp đúng theo hình vẽ trong sách hướng dẫn.',
    meaningEn: 'Please assemble it just as shown in the manual diagram.',
    options: ['の', 'を', 'に', 'が'],
    correctIdx: 0,
    explanationVi: 'Danh từ nối với とおりに bắt buộc thêm の (Nの とおりに); động từ dùng Vた／Vる とおりに.',
    explanationEn: 'Nouns connect to とおりに with の (Nの とおりに); verbs use Vた or Vる.',
  },
  {
    id: 'pt-l35-bahodo',
    lesson: 35,
    jlpt: 'N4',
    patternTag: 'Tương quan tăng tiến (〜ば 〜ほど)',
    promptBefore: '日本語は勉強すれ',
    promptAfter: '勉強するほど面白くなります。',
    kanaReading: 'にほんごは べんきょうすれば べんきょうするほど おもしろく なります。',
    meaningVi: 'Tiếng Nhật càng học càng thấy thú vị.',
    meaningEn: 'The more you study Japanese, the more interesting it becomes.',
    options: ['ば', 'たら', 'なら', 'と'],
    correctIdx: 0,
    explanationVi: 'Mẫu "càng... càng..." cố định dùng thể điều kiện ば ở vế đầu và thể từ điển + ほど ở vế sau.',
    explanationEn: 'Correlative "the more X, the more Y" uses the ば-conditional form before repeating the plain verb + ほど.',
  },
];

export function filterConjugationItems(options: {
  groupFilter: 'all' | 'verbs' | 'adj' | ConjugationWordGroup;
  maxLesson?: number;
  levelFilter?: 'all' | 'N5' | 'N4';
}): ConjugationItem[] {
  return N5_CONJUGATION_BANK.filter((item) => {
    if (options.maxLesson && item.lesson > options.maxLesson) return false;
    if (options.levelFilter && options.levelFilter !== 'all' && item.jlpt !== options.levelFilter) {
      return false;
    }
    if (options.groupFilter === 'all') return true;
    if (options.groupFilter === 'verbs') {
      return item.group === 'group1' || item.group === 'group2' || item.group === 'group3';
    }
    if (options.groupFilter === 'adj') {
      return item.group === 'i-adj' || item.group === 'na-adj';
    }
    return item.group === options.groupFilter;
  });
}

export function getSupportedTargetForms(item: ConjugationItem): ConjugationTargetForm[] {
  if (item.group === 'i-adj' || item.group === 'na-adj') {
    return CORE_FIVE_FORMS;
  }
  return VERB_TARGET_FORMS.filter((f) => Boolean(item.forms[f]));
}

export function buildConjugationDrillQuestion(
  item: ConjugationItem,
  requestedTargetForm: ConjugationTargetForm,
  fromForm: ConjugationTargetForm = 'masu'
): ConjugationDrillQuestion {
  const supported = getSupportedTargetForms(item);
  const targetForm = supported.includes(requestedTargetForm)
    ? requestedTargetForm
    : supported[Math.floor(Math.random() * Math.min(4, supported.length))] ?? 'te';

  const safeFrom: ConjugationTargetForm =
    fromForm === targetForm
      ? targetForm === 'masu'
        ? 'dict'
        : 'masu'
      : item.forms[fromForm]
        ? fromForm
        : 'dict';

  const expected = item.forms[targetForm] ?? item.forms.te;
  const promptWord = item.forms[safeFrom] ?? item.forms.dict;

  const customDistractors = item.distractors[targetForm] ?? [];
  const fallbackPool = Object.entries(item.forms)
    .filter(([k]) => k !== targetForm)
    .map(([, v]) => v?.display)
    .filter((d): d is string => Boolean(d));

  const uniqueDistractors: string[] = [];
  for (const d of [...customDistractors, ...fallbackPool]) {
    if (d !== expected.display && !uniqueDistractors.includes(d)) {
      uniqueDistractors.push(d);
    }
    if (uniqueDistractors.length >= 3) break;
  }

  const rawOptions = [expected.display, ...uniqueDistractors.slice(0, 3)];
  for (let i = rawOptions.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [rawOptions[i], rawOptions[j]] = [rawOptions[j], rawOptions[i]];
  }
  const correctIdx = rawOptions.indexOf(expected.display);

  return {
    item,
    fromForm: safeFrom,
    targetForm,
    promptWord,
    expected,
    options: rawOptions,
    correctIdx,
    ruleExplanationVi: FORM_NOTES[item.group][targetForm].vi,
    ruleExplanationEn: FORM_NOTES[item.group][targetForm].en,
  };
}

export function isTypedConjugationMatch(
  input: string,
  expected: ConjugationFormEntry
): boolean {
  const norm = (s: string) =>
    s
      .trim()
      .toLowerCase()
      .replace(/[\s　。．.,!?！？]/g, '');
  const cleanInput = norm(input);
  if (!cleanInput) return false;
  return (
    cleanInput === norm(expected.display) ||
    cleanInput === norm(expected.kana) ||
    cleanInput === norm(expected.romaji)
  );
}
