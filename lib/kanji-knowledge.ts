import { KANJI_ITEMS, KanjiItem, JlptLevel } from '@/lib/koto-data';
import { SrsCardRecord } from '@/lib/koto-db-types';
import { isSrsCardMastered } from '@/lib/koto-srs';
import { MinnaKanjiEntry, MinnaLessonPack } from '@/lib/minna-types';
import searchIndexRaw from '@/lib/minna/search-index.json';
import type { N5SearchEntry } from '@/lib/minna/n5-engine';

export interface AncientScriptSvgData {
  oraclePaths: string[];
  sealPaths: string[];
  oracleCaptionVi: string;
  oracleCaptionEn: string;
  sealCaptionVi: string;
  sealCaptionEn: string;
}

export const CORE_ANCIENT_SVGS: Record<string, AncientScriptSvgData> = {
  時: {
    // Oracle Bone: Solar circle with central dot above 3-toed footstep (止)
    oraclePaths: [
      'M32 10a10 10 0 1 0 0.01 0',
      'M32 19a1.5 1.5 0 1 0 0.01 0',
      'M32 34v18',
      'M22 42v8h20v-6',
      'M18 52h28',
    ],
    // Small Seal: Rounded 日 on left + rounded 寺 (之/土 + 寸) on right
    sealPaths: [
      'M13 18c0-3 3-5 6-5h6c3 0 6 2 6 5v28c0 3-3 5-6 5h-6c-3 0-6-2-6-5V18z',
      'M15 32h14',
      'M38 18h16',
      'M46 11v17',
      'M35 28h22',
      'M36 37h20',
      'M49 29v21c0 3-2 4-5 3',
      'M40 43c2 1 4 2 5 4',
    ],
    oracleCaptionVi: 'Mặt trời (☉) trên dấu chân bước (止)',
    oracleCaptionEn: 'Solar disk (☉) above footstep (止)',
    sealCaptionVi: 'Tiểu triện: 日 (trái) + 寺 (phải)',
    sealCaptionEn: 'Small Seal: 日 (left) + 寺 (right)',
  },
  駅: {
    // Oracle Bone: Stylized horse head, mane & 4 legs (馬)
    oraclePaths: [
      'M18 14h22c4 0 6 3 6 7v11c0 4-3 6-7 6H22',
      'M20 14v24',
      'M20 22h18',
      'M20 30h18',
      'M18 38l-4 14',
      'M28 38l-2 14',
      'M38 38l2 14',
      'M48 38l4 14',
    ],
    // Small Seal: 馬 (left) + 睪 phonetic of 驛 (right)
    sealPaths: [
      'M12 15h14v22H12z',
      'M12 22h14',
      'M12 29h14',
      'M11 43v7',
      'M17 43v7',
      'M23 43v7',
      'M29 43v7',
      'M35 14h18v11H35z',
      'M41 14v11',
      'M47 14v11',
      'M34 31h20',
      'M36 38h16',
      'M44 26v26',
    ],
    oracleCaptionVi: 'Ngựa trạm (馬) 4 chân đang phi',
    oracleCaptionEn: 'Courier horse (馬) in stride',
    sealCaptionVi: 'Tiểu triện dạng phồn thể 驛 (馬 + 睪)',
    sealCaptionEn: 'Small Seal traditional 驛 (馬 + 睪)',
  },
  食: {
    // Oracle Bone: Triangular cover lid over footed grain bowl
    oraclePaths: [
      'M32 10L16 24h32L32 10z',
      'M21 29h22l-3 15H24l-3-15z',
      'M28 35h8',
      'M24 44l-4 10h24l-4-10',
    ],
    // Small Seal: Rounded 亼 roof over 皀 grain vessel
    sealPaths: [
      'M32 10c-7 7-14 12-19 15',
      'M32 10c7 7 14 12 19 15',
      'M22 25h20v12c0 3-2 5-5 5H27c-3 0-5-2-5-5V25z',
      'M22 33h20',
      'M28 42v12',
      'M36 42l10 11',
    ],
    oracleCaptionVi: 'Nắp đậy trên bát đựng ngũ cốc',
    oracleCaptionEn: 'Covered vessel filled with grain',
    sealCaptionVi: 'Tiểu triện: Mái 亼 che bát 皀',
    sealCaptionEn: 'Small Seal: 亼 lid over 皀 bowl',
  },
  店: {
    // Oracle/Bronze concept: Cliff/eaves shelter 广 + upright stand 占
    oraclePaths: [
      'M32 11v6',
      'M16 17h34',
      'M18 17c0 16-2 27-6 36',
      'M36 23v14',
      'M36 29h12',
      'M28 37h20v14H28z',
    ],
    // Small Seal: Flowing roof eaves 广 sheltering 占
    sealPaths: [
      'M33 10v6',
      'M15 16h35',
      'M16 16c0 17-2 28-6 37',
      'M37 22v14',
      'M37 28h12',
      'M27 36c0-2 2-3 4-3h14c2 0 4 1 4 3v12c0 2-2 3-4 3H31c-2 0-4-1-4-3V36z',
    ],
    oracleCaptionVi: 'Mái hiên (广) che gian bày hàng (占)',
    oracleCaptionEn: 'Eaves shelter (广) over stall (占)',
    sealCaptionVi: 'Tiểu triện: Bộ Nghiễm 广 ôm lấy 占',
    sealCaptionEn: 'Small Seal: Rounded 广 enclosing 占',
  },
  行: {
    // Oracle Bone: Four-way intersecting street crossroads
    oraclePaths: [
      'M24 12v14c0 3-2 4-5 4H11',
      'M40 12v14c0 3 2 4 5 4h8',
      'M11 36h8c3 0 5 1 5 4v14',
      'M53 36h-8c-3 0-5 1-5 4v14',
    ],
    // Small Seal: Symmetrical left 彳 and right 亍
    sealPaths: [
      'M26 14c-4 5-9 8-14 10',
      'M27 25c-5 5-10 9-15 12',
      'M22 33v20',
      'M37 16h15',
      'M35 28h19',
      'M45 28v22c0 3-2 4-5 3',
    ],
    oracleCaptionVi: 'Ngã tư đường phố bốn hướng giao nhau',
    oracleCaptionEn: 'Four-way street intersection pictogram',
    sealCaptionVi: 'Tiểu triện: Hai lối đối xứng 彳 và 亍',
    sealCaptionEn: 'Small Seal: Symmetric paths 彳 and 亍',
  },
  会: {
    // Oracle Bone: Gathering roof 亼 over covered vessel 合/曾
    oraclePaths: [
      'M32 10L14 25h36L32 10z',
      'M19 30h26v13H19z',
      'M32 30v13',
      'M18 49h28',
    ],
    // Small Seal: Traditional 會 (亼 + 曽/日)
    sealPaths: [
      'M32 9c-7 7-14 12-20 15',
      'M32 9c7 7 14 12 20 15',
      'M20 25h24',
      'M20 30h24v10H20z',
      'M32 30v10',
      'M22 44h20v10H22z',
      'M22 49h20',
    ],
    oracleCaptionVi: 'Mái tụ họp (亼) trên vật chứa chung',
    oracleCaptionEn: 'Shared roof (亼) over gathering vessel',
    sealCaptionVi: 'Tiểu triện phồn thể 會 (gốc của 会)',
    sealCaptionEn: 'Small Seal traditional 會 (root of 会)',
  },
};

export const KYUJITAI_MAP: Record<string, string> = {
  駅: '驛',
  会: '會',
  学: '學',
  国: '國',
  体: '體',
  図: '圖',
  写: '寫',
  医: '醫',
  広: '廣',
  売: '賣',
  読: '讀',
  聴: '聽',
  楽: '樂',
  気: '氣',
  変: '變',
  伝: '傳',
  転: '轉',
  発: '發',
  黒: '黑',
  来: '來',
  帰: '歸',
  昼: '晝',
  声: '聲',
  数: '數',
  薬: '藥',
  桜: '櫻',
  鉄: '鐵',
  銭: '錢',
  鉱: '礦',
  絵: '繪',
  続: '續',
  経: '經',
  総: '總',
  県: '縣',
  区: '區',
  庁: '廳',
  台: '臺',
  湾: '灣',
  万: '萬',
  両: '兩',
  与: '與',
  乗: '乘',
  乱: '亂',
  仮: '假',
  価: '價',
  仏: '佛',
  円: '圓',
  処: '處',
  剣: '劍',
  剤: '劑',
  剰: '剩',
  勧: '勸',
  労: '勞',
  効: '效',
  単: '單',
  厳: '嚴',
  参: '參',
  双: '雙',
  収: '收',
  号: '號',
  営: '營',
  団: '團',
  囲: '圍',
  圧: '壓',
  増: '增',
  壊: '壞',
  壌: '壤',
  奨: '獎',
  奥: '奧',
  嬢: '孃',
  宝: '寶',
  実: '實',
  対: '對',
  専: '專',
  将: '將',
  属: '屬',
  峡: '峽',
  巻: '卷',
  帯: '帶',
  応: '應',
  懐: '懷',
  戦: '戰',
  戯: '戲',
  戻: '戾',
  払: '拂',
  抜: '拔',
  択: '擇',
  担: '擔',
  拝: '拜',
  拠: '據',
  拡: '擴',
  挙: '舉',
  挟: '挾',
  捜: '搜',
  揺: '搖',
  撃: '擊',
  斉: '齊',
  断: '斷',
  旧: '舊',
  暁: '曉',
  暦: '曆',
  条: '條',
  栄: '榮',
  検: '檢',
  様: '樣',
  権: '權',
  欠: '缺',
  歩: '步',
  残: '殘',
  毎: '每',
  沢: '澤',
  浅: '淺',
  浜: '濱',
  済: '濟',
  渋: '澁',
  温: '溫',
  満: '滿',
  点: '點',
  焼: '燒',
  状: '狀',
  独: '獨',
  狭: '狹',
  献: '獻',
  獣: '獸',
  画: '畫',
  畳: '疊',
  真: '眞',
  着: '著',
  砕: '碎',
  礼: '禮',
  穏: '穩',
  穂: '穗',
  繊: '纖',
  継: '繼',
  緑: '綠',
  縁: '緣',
  脳: '腦',
  臓: '臟',
  舎: '舍',
  芸: '藝',
  装: '裝',
  覚: '覺',
  観: '觀',
  訳: '譯',
  証: '證',
  譲: '讓',
  豊: '豐',
  賛: '贊',
  軽: '輕',
  辞: '辭',
  辺: '邊',
  遅: '遲',
  酔: '醉',
  録: '錄',
  関: '關',
  険: '險',
  隠: '隱',
  霊: '靈',
  静: '靜',
  騒: '騷',
  験: '驗',
  塩: '鹽',
  麺: '麵',
  黄: '黃',
  黙: '默',
  歯: '齒',
  歳: '歲',
  齢: '齡',
};

export interface RadicalFamilyMeta {
  key: string;
  glyph: string;
  number: number;
  labelVi: string;
  labelEn: string;
  variants: string[];
}

export const RADICAL_FAMILIES: RadicalFamilyMeta[] = [
  { key: '日', glyph: '日', number: 72, labelVi: 'Nhật (Mặt trời / Ngày)', labelEn: 'Sun / Day', variants: ['日'] },
  { key: '人', glyph: '人・亻', number: 9, labelVi: 'Nhân (Người)', labelEn: 'Person', variants: ['人', '亻'] },
  { key: '言', glyph: '言', number: 149, labelVi: 'Ngôn (Lời nói)', labelEn: 'Speech / Word', variants: ['言', '訁'] },
  { key: '水', glyph: '水・氵', number: 85, labelVi: 'Thủy (Nước)', labelEn: 'Water', variants: ['水', '氵'] },
  { key: '木', glyph: '木', number: 75, labelVi: 'Mộc (Cây)', labelEn: 'Tree / Wood', variants: ['木'] },
  { key: '口', glyph: '口', number: 30, labelVi: 'Khẩu (Miệng)', labelEn: 'Mouth', variants: ['口'] },
  { key: '手', glyph: '手・扌', number: 64, labelVi: 'Thủ (Tay)', labelEn: 'Hand', variants: ['手', '扌'] },
  { key: '心', glyph: '心・忄', number: 61, labelVi: 'Tâm (Tim / Cảm xúc)', labelEn: 'Heart / Mind', variants: ['心', '忄'] },
  { key: '辶', glyph: '辶', number: 162, labelVi: 'Sước (Bước đi)', labelEn: 'Walk / Path', variants: ['辶'] },
  { key: '糸', glyph: '糸', number: 120, labelVi: 'Mịch (Sợi tơ)', labelEn: 'Silk / Thread', variants: ['糸'] },
  { key: '食', glyph: '食', number: 184, labelVi: 'Thực (Ăn uống)', labelEn: 'Food / Eat', variants: ['食', '飠'] },
  { key: '馬', glyph: '馬', number: 187, labelVi: 'Mã (Ngựa)', labelEn: 'Horse', variants: ['馬'] },
  { key: '广', glyph: '广', number: 53, labelVi: 'Nghiễm (Mái nhà)', labelEn: 'Building Shelter', variants: ['广'] },
  { key: '行', glyph: '行', number: 144, labelVi: 'Hành (Đi lại)', labelEn: 'Go / Crossroads', variants: ['行'] },
  { key: '貝', glyph: '貝', number: 154, labelVi: 'Bối (Tiền / Giá trị)', labelEn: 'Shell / Value', variants: ['貝'] },
  { key: '艹', glyph: '艹', number: 140, labelVi: 'Thảo (Cỏ cây)', labelEn: 'Grass / Plant', variants: ['艹', '艸'] },
  { key: '土', glyph: '土', number: 32, labelVi: 'Thổ (Đất)', labelEn: 'Earth / Ground', variants: ['土'] },
  { key: '宀', glyph: '宀', number: 40, labelVi: 'Miên (Mái nhà)', labelEn: 'Roof', variants: ['宀'] },
  { key: '金', glyph: '金', number: 167, labelVi: 'Kim (Kim loại / Tiền)', labelEn: 'Metal / Gold', variants: ['金', '釒'] },
  { key: '刀', glyph: '刀・刂', number: 18, labelVi: 'Đao (Dao / Cắt)', labelEn: 'Knife / Blade', variants: ['刀', '刂'] },
];

export function normalizeRadicalKey(rawRadical: string): string {
  const firstGlyph = (rawRadical || '').trim().split(/[\s(（・]/)[0] || '';
  for (const fam of RADICAL_FAMILIES) {
    if (fam.variants.includes(firstGlyph)) {
      return fam.key;
    }
  }
  return firstGlyph || '他';
}

export interface PhoneticFamily {
  primitive: string;
  onyomi: string;
  meaningVi: string;
  meaningEn: string;
  chars: string[];
}

export const PHONETIC_FAMILIES: PhoneticFamily[] = [
  { primitive: '寺', onyomi: 'ジ / タイ', meaningVi: 'Tự (Chùa)', meaningEn: 'Temple / Measure', chars: ['時', '持', '待', '特'] },
  { primitive: '青', onyomi: 'セイ / ショウ', meaningVi: 'Thanh (Xanh trong)', meaningEn: 'Blue / Pure', chars: ['青', '清', '晴', '静', '精', '請'] },
  { primitive: '可', onyomi: 'カ', meaningVi: 'Khả (Có thể)', meaningEn: 'Possible', chars: ['可', '何', '河', '荷', '歌'] },
  { primitive: '反', onyomi: 'ハン / バン', meaningVi: 'Phản (Ngược lại)', meaningEn: 'Reverse / Flip', chars: ['反', '坂', '板', '販', '飯'] },
  { primitive: '分', onyomi: 'フン / ブン / ヒン', meaningVi: 'Phân (Chia)', meaningEn: 'Divide / Share', chars: ['分', '粉', '紛', '貧'] },
  { primitive: '方', onyomi: 'ホウ / ボウ', meaningVi: 'Phương (Hướng)', meaningEn: 'Direction', chars: ['方', '放', '訪', '防', '房'] },
  { primitive: '工', onyomi: 'コウ / ク', meaningVi: 'Công (Thủ công)', meaningEn: 'Craft / Work', chars: ['工', '空', '功', '紅', '攻'] },
  { primitive: '交', onyomi: 'コウ', meaningVi: 'Giao (Trao đổi)', meaningEn: 'Mix / Exchange', chars: ['交', '校', '効', '郊', '較'] },
  { primitive: '半', onyomi: 'ハン', meaningVi: 'Bán (Một nửa)', meaningEn: 'Half', chars: ['半', '伴', '判', '畔'] },
  { primitive: '古', onyomi: 'コ', meaningVi: 'Cổ (Xưa cũ)', meaningEn: 'Old / Ancient', chars: ['古', '固', '故', '個', '湖'] },
  { primitive: '主', onyomi: 'シュ / チュウ', meaningVi: 'Chủ (Chính)', meaningEn: 'Main / Pillar', chars: ['主', '住', '注', '柱', '駐'] },
  { primitive: '正', onyomi: 'セイ / ショウ', meaningVi: 'Chính (Đúng)', meaningEn: 'Correct / Straight', chars: ['正', '証', '政', '整', '症'] },
  { primitive: '生', onyomi: 'セイ / ショウ', meaningVi: 'Sinh (Sống)', meaningEn: 'Life / Birth', chars: ['生', '性', '星', '姓', '勝'] },
  { primitive: '白', onyomi: 'ハク / ヒャク', meaningVi: 'Bạch (Trắng)', meaningEn: 'White', chars: ['白', '泊', '拍', '伯', '迫'] },
  { primitive: '毎', onyomi: 'マイ / カイ / バイ', meaningVi: 'Mỗi (Hằng)', meaningEn: 'Every', chars: ['毎', '海', '梅', '悔'] },
  { primitive: '同', onyomi: 'ドウ', meaningVi: 'Đồng (Giống nhau)', meaningEn: 'Same', chars: ['同', '銅', '洞', '胴'] },
  { primitive: '官', onyomi: 'カン', meaningVi: 'Quan (Cơ quan)', meaningEn: 'Official / Hall', chars: ['官', '館', '管', '観'] },
  { primitive: '原', onyomi: 'ゲン', meaningVi: 'Nguyên (Nguồn)', meaningEn: 'Origin / Field', chars: ['原', '願', '源'] },
  { primitive: '相', onyomi: 'ソウ', meaningVi: 'Tương (Cùng)', meaningEn: 'Mutual', chars: ['相', '想', '箱', '霜'] },
  { primitive: '皮', onyomi: 'ヒ / ハ', meaningVi: 'Bì (Da / Vỏ)', meaningEn: 'Skin / Wave', chars: ['皮', '波', '彼', '被', '破'] },
  { primitive: '丁', onyomi: 'チョウ / テイ', meaningVi: 'Đinh (Đoạn)', meaningEn: 'Block / Unit', chars: ['丁', '町', '停', '庁', '頂'] },
  { primitive: '令', onyomi: 'レイ / リョウ', meaningVi: 'Lệnh (Mệnh lệnh)', meaningEn: 'Command', chars: ['令', '冷', '鈴', '零', '領'] },
  { primitive: '化', onyomi: 'カ', meaningVi: 'Hóa (Biến đổi)', meaningEn: 'Change', chars: ['化', '花', '貨', '靴'] },
  { primitive: '直', onyomi: 'チョク / ショク', meaningVi: 'Trực (Thẳng)', meaningEn: 'Straight / Direct', chars: ['直', '植', '値', '置'] },
  { primitive: '義', onyomi: 'ギ', meaningVi: 'Nghĩa (Chính nghĩa)', meaningEn: 'Righteousness', chars: ['義', '議', '儀'] },
  { primitive: '者', onyomi: 'シャ / ショ / ト', meaningVi: 'Giả (Người)', meaningEn: 'Person / Agent', chars: ['者', '暑', '都', '著', '諸'] },
  { primitive: '占', onyomi: 'セン / テン', meaningVi: 'Chiếm (Đứng / Bày)', meaningEn: 'Occupy / Point', chars: ['占', '店', '点'] },
  { primitive: '尺', onyomi: 'シャク / エキ', meaningVi: 'Xích (Thước đo)', meaningEn: 'Measure', chars: ['尺', '駅', '訳', '沢', '択'] },
  { primitive: '間', onyomi: 'カン / モン', meaningVi: 'Môn / Gian (Cửa)', meaningEn: 'Gate / Space', chars: ['門', '間', '問', '聞', '開', '閉', '関'] },
  { primitive: '包', onyomi: 'ホウ', meaningVi: 'Bao (Bọc)', meaningEn: 'Wrap', chars: ['包', '抱', '泡', '砲'] },
  { primitive: '良', onyomi: 'リョウ / ショク', meaningVi: 'Lương (Tốt)', meaningEn: 'Good / Grain', chars: ['良', '食', '娘', '浪'] },
];

export interface ConfusableGroup {
  chars: string[];
  tipVi: string;
  tipEn: string;
}

export const CONFUSABLE_GROUPS: ConfusableGroup[] = [
  {
    chars: ['時', '待', '持', '特'],
    tipVi: 'Cùng phần phải 寺 (Tự). Phân biệt bằng bộ trái: 日 (Thời - giờ), 彳 (Đợi - chờ), 扌 (Trì - cầm), 牛 (Đặc - đặc biệt).',
    tipEn: 'All share right-hand 寺. Distinguish by left radical: 日 (Time), 彳 (Wait), 扌 (Hold), 牛 (Special).',
  },
  {
    chars: ['駅', '訳', '沢', '択'],
    tipVi: 'Cùng phần phải 尺 (giản lược của 睪). Bộ trái quyết định nghĩa: 馬 (Ga tàu), 言 (Dịch/Lý do), 氵 (Đầm/Nhiều), 扌 (Chọn lựa).',
    tipEn: 'All share right-hand 尺. Left radical defines meaning: 馬 (Station), 言 (Translate), 氵 (Abundant), 扌 (Select).',
  },
  {
    chars: ['食', '飲', '飯', '館'],
    tipVi: 'Nhóm bộ Thực (食 / 飠). 食 đứng độc lập (Ăn), 飲 thêm 欠 (Uống), 飯 thêm 反 (Cơm), 館 thêm 官 (Tòa nhà/Quán).',
    tipEn: 'Food radical family: 食 (Eat), 飲 (Drink), 飯 (Meal/Rice), 館 (Public Hall).',
  },
  {
    chars: ['店', '点', '占'],
    tipVi: 'Cùng lõi 占 (Chiếm). 店 nằm dưới mái 广 (Cửa hàng); 点 có 4 chấm lửa 灬 ở đáy (Điểm/Chấm).',
    tipEn: 'Share core 占: 店 sits under shelter 广 (Shop), while 点 rests on 4 dots 灬 (Point/Mark).',
  },
  {
    chars: ['行', '待', '街', '術'],
    tipVi: 'Nhóm bộ Xích/Hành (彳 / 行). 行 là ngã tư (Đi), 街 kẹp 土 giữa 行 (Phố xá), 術 kẹp 朮 (Kỹ thuật).',
    tipEn: 'Step/Crossroads family: 行 (Go), 街 (Street), 術 (Art/Technique), 待 (Wait).',
  },
  {
    chars: ['会', '合', '絵', '今'],
    tipVi: 'Đều có mái nón 人/亼 ở trên. 会 dưới là 云 (Gặp gỡ); 合 dưới là 一口 (Hợp); 今 dưới là ┐ (Bây giờ); 絵 thêm bộ 糸 (Tranh).',
    tipEn: 'Share top roof: 会 has 云 (Meet), 合 has 一口 (Fit), 今 has ┐ (Now), 絵 adds 糸 (Picture).',
  },
  {
    chars: ['日', '曰', '目', '白', '自'],
    tipVi: '日 (Nhật - 1 ngang giữa), 目 (Mục - 2 ngang giữa), 白 (Bạch - có phẩy trên đỉnh), 自 (Tự - phẩy trên + 2 ngang).',
    tipEn: '日 (1 inner bar), 目 (2 inner bars), 白 (top flick + 1 bar), 自 (top flick + 2 bars).',
  },
  {
    chars: ['人', '入', '八'],
    tipVi: '人 (Nhân) nét phẩy cao hơn mác; 入 (Nhập - Vào) nét mác cao vươn lên che phẩy; 八 (Bát - Tám) tách rời 2 nét.',
    tipEn: '人 (left stroke higher), 入 (right stroke overhangs top), 八 (two separated strokes).',
  },
  {
    chars: ['土', '士'],
    tipVi: '土 (Thổ - Đất) nét ngang đáy DÀI hơn; 士 (Sĩ - Học giả) nét ngang trên DÀI hơn.',
    tipEn: '土 (Earth) has a longer bottom bar; 士 (Scholar/Samurai) has a longer top bar.',
  },
  {
    chars: ['未', '末'],
    tipVi: '未 (Vị - Chưa) nét trên NGẮN, nét dưới DÀI; 末 (Mạt - Cuối) nét trên DÀI, nét dưới NGẮN.',
    tipEn: '未 (Not yet) has a shorter top bar; 末 (End) has a longer top bar.',
  },
  {
    chars: ['千', '干'],
    tipVi: '千 (Thiên - Nghìn) nét đầu PHẨY chéo từ phải sang trái; 干 (Can - Khô) nét đầu NGANG thẳng.',
    tipEn: '千 (Thousand) starts with a slanted top flick; 干 (Dry) starts with a flat horizontal bar.',
  },
  {
    chars: ['右', '左', '石'],
    tipVi: '右 (Phải) nét phẩy viết trước rồi ngang, bên trong là 口; 左 (Trái) nét ngang viết trước, bên trong là 工; 石 (Đá) không nhô đỉnh.',
    tipEn: '右 (Right) has 口 inside; 左 (Left) has 工 inside; 石 (Stone) stays flat at the top.',
  },
  {
    chars: ['大', '太', '犬'],
    tipVi: '大 (Lớn) 3 nét; 太 (Béo/Thái) thêm chấm DƯỚI; 犬 (Chó) thêm chấm TRÊN góc phải.',
    tipEn: '大 (Big) has 3 strokes; 太 (Thick) adds a dot below; 犬 (Dog) adds a dot at top-right.',
  },
  {
    chars: ['牛', '午'],
    tipVi: '牛 (Ngưu - Bò) nét dọc đâm XUYÊN lên đỉnh; 午 (Ngọ - Trưa) nét dọc DỪNG dưới nét ngang trên.',
    tipEn: '牛 (Cow) vertical spine pierces the top bar; 午 (Noon) stops below the top bar.',
  },
  {
    chars: ['間', '問', '聞', '開', '閉'],
    tipVi: 'Cùng khung cổng 門 (Môn): 日 ở giữa là 間 (Khoảng), 口 là 問 (Hỏi), 耳 là 聞 (Nghe), 开 là 開 (Mở), 才 là 閉 (Đóng).',
    tipEn: 'Share gate 門: 日 inside = 間 (Interval), 口 = 問 (Ask), 耳 = 聞 (Hear), 开 = 開 (Open), 才 = 閉 (Close).',
  },
  {
    chars: ['買', '売', '読'],
    tipVi: '買 (Mua) đầu lưới 罒 trên 貝; 売 (Bán) đầu 士 trên 冖儿; 読 (Đọc) ghép bộ 言 + 売.',
    tipEn: '買 (Buy) has eye-net 罒 + 貝; 売 (Sell) has 士 on top; 読 (Read) pairs 言 + 売.',
  },
  {
    chars: ['休', '体', '本'],
    tipVi: '休 (Nghỉ) = 亻 + 木 (không gạch chân); 体 (Cơ thể) = 亻 + 本 (có gạch chân ở 木); 本 (Sách) đứng một mình.',
    tipEn: '休 (Rest) = 亻 + 木; 体 (Body) = 亻 + 本 (bottom horizontal bar); 本 (Book) stands alone.',
  },
  {
    chars: ['力', '刀', '九'],
    tipVi: '力 (Lực) nét phẩy đâm qua nét ngang gập; 刀 (Đao) không nhô lên; 九 (Cửu) nét ngang gập cong hất móc.',
    tipEn: '力 (Power) pierces the top bar; 刀 (Sword) stays flush; 九 (Nine) curves into a bottom hook.',
  },
  {
    chars: ['万', '方'],
    tipVi: '万 (Vạn) không có chấm nóc (3 nét); 方 (Phương) có chấm nóc phía trên (4 nét).',
    tipEn: '万 (10,000) has no top dot (3 strokes); 方 (Direction) has a top dot (4 strokes).',
  },
  {
    chars: ['名', '各', '外', '多'],
    tipVi: '名 (Tên) = 夕 + 口; 各 (Mỗi) = 夂 + 口; 外 (Ngoài) = 夕 + ト; 多 (Nhiều) = 夕 + 夕.',
    tipEn: '名 = 夕 + 口; 各 = 夂 + 口; 外 = 夕 + ト; 多 = double 夕.',
  },
  {
    chars: ['明', '朝', '期'],
    tipVi: 'Đều có bộ Nguyệt 月 bên phải: 明 (日 + 月 - Sáng), 朝 (Buổi sáng), 期 (其 + 月 - Kỳ hạn).',
    tipEn: 'All feature 月 on the right: 明 (Bright), 朝 (Morning), 期 (Period).',
  },
  {
    chars: ['話', '語', '読', '説', '記'],
    tipVi: 'Cùng bộ Ngôn 言 bên trái (lời nói): 話 (Nói chuyện), 語 (Ngôn ngữ), 読 (Đọc), 説 (Giải thích), 記 (Ghi chép).',
    tipEn: 'Share Speech radical 言: 話 (Speak), 語 (Language), 読 (Read), 説 (Explain), 記 (Record).',
  },
  {
    chars: ['運', '遠', '連', '通', '道', '週'],
    tipVi: 'Cùng bộ Sước 辶 (di chuyển): 運 (Vận chuyển), 遠 (Xa), 連 (Liên kết), 通 (Thông qua), 道 (Con đường), 週 (Tuần).',
    tipEn: 'Share Walk radical 辶: 運 (Carry), 遠 (Far), 連 (Link), 通 (Pass), 道 (Road), 週 (Week).',
  },
  {
    chars: ['作', '昨', '借', '貸'],
    tipVi: '作 (亻 + 乍 - Làm) khác 昨 (日 + 乍 - Hôm qua); 借 (亻 - Mượn) khác 貸 (代 trên 貝 - Cho mượn).',
    tipEn: '作 (Make, 亻) vs 昨 (Yesterday, 日); 借 (Borrow) vs 貸 (Lend, 貝 at base).',
  },
  {
    chars: ['動', '働', '重'],
    tipVi: '重 (Nặng) là gốc; thêm 力 thành 動 (Chuyển động); thêm 亻 + 力 thành 働 (Làm việc - Kokuji).',
    tipEn: '重 (Heavy) is the base; + 力 = 動 (Move); 亻 + 重 + 力 = 働 (Work).',
  },
  {
    chars: ['微', '徴'],
    tipVi: '微 (Vi - Nhỏ bé) phần giữa là 山 + 兀; 徴 (Trưng - Thu/Dấu hiệu) phần giữa là 山 + 王.',
    tipEn: '微 (Tiny) has 山 + 兀 in the middle; 徴 (Sign/Collect) has 山 + 王.',
  },
  {
    chars: ['鳥', '烏', '鳴'],
    tipVi: '鳥 (Chim) có nét mắt ở giữa đầu; 烏 (Quạ) mất nét mắt (đen tuyền); 鳴 (Kêu/Hót) = 口 + 鳥.',
    tipEn: '鳥 (Bird) has an eye stroke; 烏 (Crow) omits the eye stroke; 鳴 (Chirp) = 口 + 鳥.',
  },
];

export interface CompoundWordLink {
  word: string;
  reading: string;
  romaji: string;
  meaningEn: string;
  meaningVi: string;
  partnerChars: string[];
}

export interface UnifiedKanjiEntry {
  char: string;
  lesson: number;
  jlpt: JlptLevel;
  strokes: number;
  radical: string;
  radicalNormalized: string;
  radicalLabelEn: string;
  radicalLabelVi: string;
  radicalNumber?: number;
  meaningEn: string;
  meaningVi: string;
  onyomi: string;
  kunyomi: string;
  mnemonicEn: string;
  mnemonicVi: string;
  compounds: {
    word: string;
    reading: string;
    romaji: string;
    meaningEn: string;
    meaningVi: string;
    breakdownEn?: string;
    breakdownVi?: string;
  }[];
  coreItem?: KanjiItem;
  kyujitai?: string;
  ancientSvg?: AncientScriptSvgData;
  phoneticFamily?: PhoneticFamily;
  balanceTipVi: string;
  balanceTipEn: string;
  confusables: {
    chars: string[];
    tipVi: string;
    tipEn: string;
  }[];
  isHydratedFromLesson: boolean;
}

export interface KanjiSrsStatusMeta {
  status: 'mastered' | 'due' | 'learning' | 'unqueued';
  card: SrsCardRecord | null;
  intervalDays: number;
  reps: number;
  dueInDays: number | null;
  recallPct: number | null;
}

export function getKanjiSrsStatus(
  char: string,
  srsCards: SrsCardRecord[],
  nowMs: number = Date.now()
): KanjiSrsStatusMeta {
  const card =
    srsCards.find((c) => c.kind === 'kanji' && c.front === char) ??
    srsCards.find((c) => c.front === char) ??
    null;

  if (!card) {
    return {
      status: 'unqueued',
      card: null,
      intervalDays: 0,
      reps: 0,
      dueInDays: null,
      recallPct: null,
    };
  }

  const mastered = isSrsCardMastered(card);
  const isDue = card.dueAt <= nowMs;
  const status: KanjiSrsStatusMeta['status'] = mastered
    ? 'mastered'
    : isDue
      ? 'due'
      : 'learning';

  const diffDays = Math.ceil((card.dueAt - nowMs) / 86_400_000);
  // Deterministic recall readiness derived from reps, easeFactor, and lapses
  const baseRecall = Math.min(99, 62 + card.reps * 8 + Math.round((card.easeFactor - 2.2) * 14) - card.lapses * 6);
  const recallPct = Math.max(35, baseRecall);

  return {
    status,
    card,
    intervalDays: card.intervalDays || 1,
    reps: card.reps || 0,
    dueInDays: Math.max(0, diffDays),
    recallPct,
  };
}

function parseSearchIndexReading(readingStr: string): { onyomi: string; kunyomi: string } {
  const parts = (readingStr || '').split('·').map((s) => s.trim());
  const first = (parts[0] || '—').replace(/\s*\([^)]*\)\s*/g, '').trim();
  const second = (parts[1] || '—').trim();
  return {
    onyomi: first || '—',
    kunyomi: second || '—',
  };
}

function parseSearchIndexMeta(metaStr: string): { strokes: number; radical: string } {
  const strokeMatch = metaStr.match(/(\d+)\s*strokes?/i);
  const strokes = strokeMatch ? Number(strokeMatch[1]) : 0;
  const parts = metaStr.split('·');
  const radical = parts.length >= 3 ? parts.slice(2).join('·').trim() : '';
  return { strokes, radical };
}

export function deriveBalanceTip(
  char: string,
  radicalNormalized: string,
  coreItem?: KanjiItem
): { vi: string; en: string } {
  if (coreItem) {
    return {
      vi: coreItem.balanceCritiqueVi ?? coreItem.balanceCritique,
      en: coreItem.balanceCritique,
    };
  }

  switch (radicalNormalized) {
    case '日':
    case '人':
    case '言':
    case '水':
    case '木':
    case '手':
    case '心':
    case '糸':
    case '食':
    case '馬':
    case '金':
      return {
        vi: `Khi bộ ${radicalNormalized} đứng bên trái (へん), viết gọn chiều ngang (khoảng 1/3 ô) để nhường không gian thoáng cho thành phần bên phải của chữ 「${char}」.`,
        en: `When ${radicalNormalized} sits on the left (へん), keep it compact (~1/3 width) so the right-hand component of 「${char}」 balances cleanly.`,
      };
    case '辶':
      return {
        vi: `Viết phần lõi của 「${char}」 trước hơi lệch lên trên và sang phải, rồi mới kéo nét bộ Sước (辶) nâng đỡ dứt khoát từ trái qua phải ở đáy.`,
        en: `Write the inner body of 「${char}」 slightly upper-right first, then draw the sweeping 辶 base last to cradle the character.`,
      };
    case '广':
    case '宀':
    case '艹':
      return {
        vi: `Mở rộng phần mái che phía trên của 「${char}」 cân đối hai bên để bao bọc gọn toàn bộ các nét lõi bên trong.`,
        en: `Open the upper canopy strokes of 「${char}」 wide enough to shelter the inner strokes symmetrically.`,
      };
    case '刀':
      return {
        vi: `Giữ phần thân trái của 「${char}」 gọn gàng để hai nét sổ của bộ Đao đứng (刂) bên phải vươn thẳng và dứt khoát.`,
        en: `Keep the left side of 「${char}」 compact so the right-hand standing blade (刂) drops straight with a crisp hook.`,
      };
    default:
      return {
        vi: `Canh trọng tâm chữ 「${char}」 theo hai đường trục chéo đứt nét: nét ngang giữ hơi chếch nhẹ lên phải (3–5°), các khoảng trống bên trong chia đều nhau.`,
        en: `Align 「${char}」 around the 4-quadrant crosshairs: tilt horizontal bars slightly upward (3–5°) and distribute inner whitespace evenly.`,
      };
  }
}

const CORE_ITEM_MAP = new Map<string, KanjiItem>(KANJI_ITEMS.map((k) => [k.char, k]));

const SEARCH_KANJI_ENTRIES = (searchIndexRaw as N5SearchEntry[]).filter(
  (entry) => entry.kind === 'kanji'
);

let cachedBaseCatalog: UnifiedKanjiEntry[] | null = null;

function buildBaseKanjiCatalog(): UnifiedKanjiEntry[] {
  if (cachedBaseCatalog) return cachedBaseCatalog;

  const byChar = new Map<string, UnifiedKanjiEntry>();

  for (const entry of SEARCH_KANJI_ENTRIES) {
    const ch = entry.sourceId;
    if (!ch || byChar.has(ch)) continue;

    const core = CORE_ITEM_MAP.get(ch);
    const { strokes, radical } = parseSearchIndexMeta(entry.meta);
    const { onyomi, kunyomi } = parseSearchIndexReading(entry.reading);
    const radicalNormalized = core
      ? normalizeRadicalKey(core.radical)
      : normalizeRadicalKey(radical);
    const radFam = RADICAL_FAMILIES.find((r) => r.key === radicalNormalized);
    const phoneticFamily = PHONETIC_FAMILIES.find((f) => f.chars.includes(ch));
    const confusables = CONFUSABLE_GROUPS.filter((g) => g.chars.includes(ch));
    const balance = deriveBalanceTip(ch, radicalNormalized, core);

    byChar.set(ch, {
      char: ch,
      lesson: entry.lesson,
      jlpt: entry.jlpt,
      strokes: core?.strokes ?? strokes,
      radical: core ? `${core.radical} (${core.radicalMeaning})` : radical,
      radicalNormalized,
      radicalLabelEn: radFam?.labelEn ?? (core?.radicalMeaning || radical || 'Radical'),
      radicalLabelVi: radFam?.labelVi ?? (core?.radicalMeaningVi || radical || 'Bộ thủ'),
      radicalNumber: core?.radicalNumber ?? radFam?.number,
      meaningEn: core?.meaning ?? entry.meaningEn,
      meaningVi: core?.meaningVi ?? entry.meaningVi,
      onyomi: core?.onyomi.kana ?? onyomi,
      kunyomi: core?.kunyomi.kana ?? kunyomi,
      mnemonicEn: core?.mnemonicBody ?? `${entry.meaningEn} — taught in Lesson ${entry.lesson}.`,
      mnemonicVi: core?.mnemonicBodyVi ?? `${entry.meaningVi} — thuộc Bài ${entry.lesson}.`,
      compounds: core
        ? core.compounds.map((c) => ({
            word: c.word,
            reading: c.reading,
            romaji: c.romaji,
            meaningEn: c.meaning,
            meaningVi: c.meaningVi ?? c.meaning,
            breakdownEn: c.breakdown,
            breakdownVi: c.breakdownVi,
          }))
        : [],
      coreItem: core,
      kyujitai: KYUJITAI_MAP[ch],
      ancientSvg: CORE_ANCIENT_SVGS[ch],
      phoneticFamily,
      balanceTipVi: balance.vi,
      balanceTipEn: balance.en,
      confusables,
      isHydratedFromLesson: Boolean(core),
    });
  }

  // Guarantee all 6 core showcase Kanji exist even if not matched above
  for (const core of KANJI_ITEMS) {
    if (!byChar.has(core.char)) {
      const radicalNormalized = normalizeRadicalKey(core.radical);
      const radFam = RADICAL_FAMILIES.find((r) => r.key === radicalNormalized);
      const balance = deriveBalanceTip(core.char, radicalNormalized, core);
      byChar.set(core.char, {
        char: core.char,
        lesson: 4,
        jlpt: core.jlpt,
        strokes: core.strokes,
        radical: `${core.radical} (${core.radicalMeaning})`,
        radicalNormalized,
        radicalLabelEn: radFam?.labelEn ?? core.radicalMeaning,
        radicalLabelVi: radFam?.labelVi ?? (core.radicalMeaningVi ?? core.radicalMeaning),
        radicalNumber: core.radicalNumber,
        meaningEn: core.meaning,
        meaningVi: core.meaningVi ?? core.meaning,
        onyomi: core.onyomi.kana,
        kunyomi: core.kunyomi.kana,
        mnemonicEn: core.mnemonicBody,
        mnemonicVi: core.mnemonicBodyVi ?? core.mnemonicBody,
        compounds: core.compounds.map((c) => ({
          word: c.word,
          reading: c.reading,
          romaji: c.romaji,
          meaningEn: c.meaning,
          meaningVi: c.meaningVi ?? c.meaning,
          breakdownEn: c.breakdown,
          breakdownVi: c.breakdownVi,
        })),
        coreItem: core,
        kyujitai: KYUJITAI_MAP[core.char],
        ancientSvg: CORE_ANCIENT_SVGS[core.char],
        phoneticFamily: PHONETIC_FAMILIES.find((f) => f.chars.includes(core.char)),
        balanceTipVi: balance.vi,
        balanceTipEn: balance.en,
        confusables: CONFUSABLE_GROUPS.filter((g) => g.chars.includes(core.char)),
        isHydratedFromLesson: true,
      });
    }
  }

  cachedBaseCatalog = Array.from(byChar.values());
  return cachedBaseCatalog;
}

export function buildMergedKanjiCatalog(
  hydratedPacks: MinnaLessonPack[] = []
): UnifiedKanjiEntry[] {
  const base = buildBaseKanjiCatalog();
  if (hydratedPacks.length === 0) return base;

  const minnaMap = new Map<string, MinnaKanjiEntry>();
  for (const pack of hydratedPacks) {
    for (const k of pack.kanji) {
      if (!minnaMap.has(k.char)) {
        minnaMap.set(k.char, k);
      }
    }
  }

  return base.map((item) => {
    const mk = minnaMap.get(item.char);
    if (!mk) return item;

    const mergedCompounds =
      item.coreItem && item.coreItem.compounds.length > 0
        ? [
            ...item.compounds,
            ...mk.compounds
              .filter((mc) => !item.compounds.some((ic) => ic.word === mc.word))
              .map((mc) => ({
                word: mc.word,
                reading: mc.reading,
                romaji: mc.romaji,
                meaningEn: mc.meaning,
                meaningVi: mc.meaningVi,
              })),
          ]
        : mk.compounds.map((mc) => ({
            word: mc.word,
            reading: mc.reading,
            romaji: mc.romaji,
            meaningEn: mc.meaning,
            meaningVi: mc.meaningVi,
          }));

    return {
      ...item,
      radical: item.coreItem ? item.radical : mk.radical,
      radicalLabelVi: item.coreItem
        ? item.radicalLabelVi
        : mk.radicalVi || item.radicalLabelVi,
      onyomi: item.coreItem ? item.onyomi : mk.onyomi || item.onyomi,
      kunyomi: item.coreItem ? item.kunyomi : mk.kunyomi || item.kunyomi,
      mnemonicEn: item.coreItem ? item.mnemonicEn : mk.mnemonic || item.mnemonicEn,
      mnemonicVi: item.coreItem
        ? item.mnemonicVi
        : mk.mnemonicVi || mk.mnemonic || item.mnemonicVi,
      compounds: mergedCompounds,
      isHydratedFromLesson: true,
    };
  });
}

export interface KanjiCompoundBridge {
  partnerChar: string;
  word: string;
  reading: string;
  romaji: string;
  meaningEn: string;
  meaningVi: string;
}

export interface KanjiMindmapData {
  center: UnifiedKanjiEntry;
  radicalPeers: UnifiedKanjiEntry[];
  phoneticPeers: UnifiedKanjiEntry[];
  compoundBridges: {
    partner: UnifiedKanjiEntry;
    compounds: KanjiCompoundBridge[];
  }[];
  confusablePeers: {
    entry: UnifiedKanjiEntry;
    tipVi: string;
    tipEn: string;
  }[];
}

const KANJI_REGEX = /[\u4e00-\u9faf]/g;

export function buildKanjiMindmapForChar(
  targetChar: string,
  catalog: UnifiedKanjiEntry[]
): KanjiMindmapData | null {
  const byChar = new Map(catalog.map((c) => [c.char, c]));
  const center = byChar.get(targetChar) ?? catalog[0];
  if (!center) return null;

  // 1. Shared radical peers
  const radicalPeers = catalog
    .filter(
      (c) => c.char !== center.char && c.radicalNormalized === center.radicalNormalized
    )
    .slice(0, 8);

  // 2. Phonetic series peers
  const phoneticChars = new Set<string>(center.phoneticFamily?.chars ?? []);
  const phoneticPeers = catalog
    .filter((c) => c.char !== center.char && phoneticChars.has(c.char))
    .slice(0, 8);

  // 3. Compound bridges: look at compounds of center AND compounds across catalog containing center.char
  const bridgeMap = new Map<string, KanjiCompoundBridge[]>();
  const addBridge = (
    partnerChar: string,
    word: string,
    reading: string,
    romaji: string,
    meaningEn: string,
    meaningVi: string
  ) => {
    if (partnerChar === center.char || !byChar.has(partnerChar)) return;
    const list = bridgeMap.get(partnerChar) ?? [];
    if (!list.some((x) => x.word === word)) {
      list.push({ partnerChar, word, reading, romaji, meaningEn, meaningVi });
      bridgeMap.set(partnerChar, list);
    }
  };

  for (const comp of center.compounds) {
    const matches = comp.word.match(KANJI_REGEX) ?? [];
    for (const m of matches) {
      addBridge(m, comp.word, comp.reading, comp.romaji, comp.meaningEn, comp.meaningVi);
    }
  }

  for (const other of catalog) {
    if (other.char === center.char) continue;
    for (const comp of other.compounds) {
      if (comp.word.includes(center.char)) {
        const matches = comp.word.match(KANJI_REGEX) ?? [];
        for (const m of matches) {
          addBridge(m, comp.word, comp.reading, comp.romaji, comp.meaningEn, comp.meaningVi);
        }
      }
    }
  }

  const compoundBridges = Array.from(bridgeMap.entries())
    .map(([pChar, compounds]) => ({
      partner: byChar.get(pChar)!,
      compounds,
    }))
    .filter((x) => Boolean(x.partner))
    .slice(0, 8);

  // 4. Confusable peers
  const confusablePeers: KanjiMindmapData['confusablePeers'] = [];
  const seenConf = new Set<string>();
  for (const grp of center.confusables) {
    for (const ch of grp.chars) {
      if (ch !== center.char && !seenConf.has(ch)) {
        const found = byChar.get(ch);
        if (found) {
          seenConf.add(ch);
          confusablePeers.push({
            entry: found,
            tipVi: grp.tipVi,
            tipEn: grp.tipEn,
          });
        }
      }
    }
  }

  return {
    center,
    radicalPeers,
    phoneticPeers,
    compoundBridges,
    confusablePeers,
  };
}
