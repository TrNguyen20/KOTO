import { KANJI_ITEMS, KanjiItem, JlptLevel } from '@/lib/koto-data';
import { SrsCardRecord } from '@/lib/koto-db-types';
import { isSrsCardMastered } from '@/lib/koto-srs';
import { MinnaKanjiEntry, MinnaLessonPack, MinnaVocabEntry } from '@/lib/minna-types';
import searchIndexRaw from '@/lib/minna/search-index.json';
import type { N5SearchEntry } from '@/lib/minna/n5-engine';
import {
  extractKanjiComponents,
  getAntonymsForChar,
  KanjiComponentNode,
} from '@/lib/kanji-decomposition-data';
import {
  HEN_TSUKURI_META,
  HenTsukuriPosition,
  KANGXI_BY_KEY,
  KANGXI_RADICALS,
  KangxiRadicalMeta,
  resolveKangxiRadicalKey,
} from '@/lib/kangxi-radicals';
import joyoMasterRaw from '@/lib/kanji-joyo-master.json';
import {
  getCachedJoyoCompounds,
  getJoyoVocabVersion,
  JoyoVocabPackId,
} from '@/lib/kanji-vocab-loader';

export type { ComponentRole, KanjiComponentNode } from '@/lib/kanji-decomposition-data';
export type {
  HenTsukuriCategoryMeta,
  HenTsukuriPosition,
  KangxiRadicalMeta,
  VariantPlacement,
} from '@/lib/kangxi-radicals';
export {
  HEN_TSUKURI_META,
  KANGXI_BY_KEY,
  KANGXI_RADICALS,
  resolveKangxiRadicalKey,
} from '@/lib/kangxi-radicals';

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
    oraclePaths: [
      'M32 10a10 10 0 1 0 0.01 0',
      'M32 19a1.5 1.5 0 1 0 0.01 0',
      'M32 34v18',
      'M22 42v8h20v-6',
      'M18 52h28',
    ],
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
    oraclePaths: [
      'M32 10L16 24h32L32 10z',
      'M21 29h22l-3 15H24l-3-15z',
      'M28 35h8',
      'M24 44l-4 10h24l-4-10',
    ],
    sealPaths: [
      'M32 10c-7 7-14 12-19 15',
      'M32 10c7 7 14 12 19 15',
      'M22 25h20v12c0 3-2 5-5 5H27c-3 0-5-2-5-5V25z',
      'M22 33h20',
      'M28 42v12',
      'M36 42l10 11',
    ],
    oracleCaptionVi: 'Nắp đậy trên bát đựng ngũ cốc (皀)',
    oracleCaptionEn: 'Covered vessel filled with grain (皀)',
    sealCaptionVi: 'Tiểu triện: Mái 亼 che bát ngũ cốc 皀',
    sealCaptionEn: 'Small Seal: 亼 lid over 皀 grain bowl',
  },
  店: {
    oraclePaths: [
      'M32 11v6',
      'M16 17h34',
      'M18 17c0 16-2 27-6 36',
      'M36 23v14',
      'M36 29h12',
      'M28 37h20v14H28z',
    ],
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
    oraclePaths: [
      'M24 12v14c0 3-2 4-5 4H11',
      'M40 12v14c0 3 2 4 5 4h8',
      'M11 36h8c3 0 5 1 5 4v14',
      'M53 36h-8c-3 0-5 1-5 4v14',
    ],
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
    oraclePaths: [
      'M32 10L14 25h36L32 10z',
      'M19 30h26v13H19z',
      'M32 30v13',
      'M18 49h28',
    ],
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
  渉: '涉',
  絶: '絕',
  渇: '渴',
  雑: '雜',
  蔵: '藏',
  縦: '縱',
  廃: '廢',
  縄: '繩',
  塁: '壘',
  恵: '惠',
  掲: '揭',
  稲: '稻',
  駆: '驅',
  瀬: '瀨',
  蛍: '螢',
  竜: '龍',
  涙: '淚',
  駄: '馱',
  釈: '釋',
  陥: '陷',
  寛: '寬',
  舗: '舖',
  粛: '肅',
  髄: '髓',
  摂: '攝',
  醸: '釀',
  閲: '閱',
  鶏: '鷄',
  鋳: '鑄',
  渓: '溪',
  桟: '棧',
  壱: '壹',
  薫: '薰',
  曽: '曾',
  痩: '瘦',
  弐: '貳',
  徳: '德',
  徴: '徵',
  懲: '懲',
  虚: '虛',
  禅: '禪',
  繁: '繁',
  郷: '鄕',
  響: '響',
};

export type RadicalFamilyMeta = KangxiRadicalMeta;

export const RADICAL_OTHER_KEY = '__other__';

export const RADICAL_FAMILIES: RadicalFamilyMeta[] = KANGXI_RADICALS;

export function isKnownRadicalKey(key: string): boolean {
  return KANGXI_BY_KEY.has(key);
}

export function normalizeRadicalKey(rawRadical: string): string {
  const firstGlyph = (rawRadical || '').trim().split(/[\s(（・/]/)[0] || '';
  if (!firstGlyph) return '他';
  return resolveKangxiRadicalKey(firstGlyph) ?? firstGlyph;
}

export interface PhoneticFamily {
  primitive: string;
  onyomi: string;
  meaningVi: string;
  meaningEn: string;
  chars: string[];
}

export const PHONETIC_FAMILIES: PhoneticFamily[] = [
  { primitive: '寺', onyomi: 'ジ / タイ / シ', meaningVi: 'Tự (Chùa / Đo)', meaningEn: 'Temple / Measure', chars: ['寺', '時', '持', '待', '特', '詩', '侍'] },
  { primitive: '青', onyomi: 'セイ / ショウ / ジョウ', meaningVi: 'Thanh (Xanh trong)', meaningEn: 'Blue / Pure', chars: ['青', '清', '晴', '情', '静', '精', '請'] },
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
  { primitive: '白', onyomi: 'ハク / ヒャク', meaningVi: 'Bạch (Trắng)', meaningEn: 'White', chars: ['白', '泊', '拍', '伯', '迫', '百'] },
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
  { primitive: '者', onyomi: 'シャ / ショ / ト', meaningVi: 'Giả (Người)', meaningEn: 'Person / Agent', chars: ['者', '暑', '都', '著', '諸', '緒', '煮'] },
  { primitive: '占', onyomi: 'セン / テン', meaningVi: 'Chiếm (Đứng / Bày)', meaningEn: 'Occupy / Point', chars: ['占', '店', '点', '貼'] },
  { primitive: '睪→尺', onyomi: 'エキ / ヤク / タク', meaningVi: 'Tỉnh lược 睪 → 尺 (Tân tự thể)', meaningEn: 'Shinjitai phonetic proxy 睪 → 尺', chars: ['駅', '訳', '沢', '択'] },
  { primitive: '門', onyomi: 'モン / ブン', meaningVi: 'Môn (Cổng — chuỗi âm モン)', meaningEn: 'Gate (mon series)', chars: ['門', '問', '聞'] },
  { primitive: '間', onyomi: 'カン', meaningVi: 'Gian (Khoảng — chuỗi âm カン)', meaningEn: 'Interval (kan series)', chars: ['間', '簡'] },
  { primitive: '包', onyomi: 'ホウ', meaningVi: 'Bao (Bọc / Tế bào)', meaningEn: 'Wrap / Cell', chars: ['包', '抱', '泡', '砲', '胞'] },
  { primitive: '良', onyomi: 'リョウ / ロウ', meaningVi: 'Lương (Tốt đẹp)', meaningEn: 'Good / Clear', chars: ['良', '娘', '浪', '朗', '廊'] },
  { primitive: '亡', onyomi: 'ボウ / モウ', meaningVi: 'Vong (Mất / Vội)', meaningEn: 'Lost / Busy', chars: ['亡', '忘', '忙', '望', '盲'] },
  { primitive: '兆', onyomi: 'チョウ / トウ', meaningVi: 'Triệu (Dấu hiệu)', meaningEn: 'Omen / Trillion', chars: ['兆', '挑', '逃', '桃', '跳'] },
  { primitive: '少', onyomi: 'ショウ / ビョウ', meaningVi: 'Thiểu (Ít / Nhỏ)', meaningEn: 'Few / Small', chars: ['少', '秒', '抄', '省'] },
  { primitive: '非', onyomi: 'ヒ / ハイ', meaningVi: 'Phi (Không / Trái)', meaningEn: 'Non- / Reject', chars: ['非', '悲', '排', '輩'] },
  { primitive: '扁', onyomi: 'ヘン', meaningVi: 'Biển (Dẹt / Đan)', meaningEn: 'Flat / Weave', chars: ['編', '偏', '遍'] },
  { primitive: '僉', onyomi: 'ケン', meaningVi: 'Thiêm (Kiểm chứng)', meaningEn: 'Verify / Steep', chars: ['検', '険', '験'] },
  { primitive: '莫', onyomi: 'ボ / ボウ / モ', meaningVi: 'Mạc (Tối / Rộng)', meaningEn: 'Dusk / Model', chars: ['暮', '募', '模', '膜'] },
  { primitive: '専', onyomi: 'セン / デン / テン', meaningVi: 'Chuyên (Xoay chuyển)', meaningEn: 'Exclusive / Turn', chars: ['専', '伝', '転'] },
  { primitive: '堯', onyomi: 'ギョウ / ショウ', meaningVi: 'Nghiêu (Cao / Đốt)', meaningEn: 'High / Burn', chars: ['焼', '暁'] },
  { primitive: '喬', onyomi: 'キョウ', meaningVi: 'Kiều (Cao bắc qua)', meaningEn: 'Tall / Arch', chars: ['橋', '矯'] },
  { primitive: '果', onyomi: 'カ', meaningVi: 'Quả (Trái / Kết quả)', meaningEn: 'Fruit / Result', chars: ['果', '課', '菓'] },
  { primitive: '安', onyomi: 'アン', meaningVi: 'An (Yên ổn)', meaningEn: 'Peace / Plan', chars: ['安', '案', '按'] },
  { primitive: '各', onyomi: 'カク / キャク / ラク', meaningVi: 'Các (Mỗi / Khác)', meaningEn: 'Each / Guest', chars: ['各', '格', '客', '略', '額'] },
  { primitive: '兼', onyomi: 'ケン', meaningVi: 'Kiêm (Gộp / Khiêm)', meaningEn: 'Concurrent', chars: ['兼', '謙', '嫌'] },
  { primitive: '周', onyomi: 'シュウ / チョウ', meaningVi: 'Chu (Vòng quanh)', meaningEn: 'Circumference', chars: ['周', '週', '調', '彫'] },
  { primitive: '司', onyomi: 'シ', meaningVi: 'Tư (Cai quản)', meaningEn: 'Administer / Word', chars: ['司', '伺', '詞'] },
  { primitive: '谷', onyomi: 'ヨク', meaningVi: 'Cốc (Thung lũng)', meaningEn: 'Valley / Bathe', chars: ['谷', '浴', '欲'] },
  { primitive: '台', onyomi: 'ダイ / ジ / シ', meaningVi: 'Đài (Bệ / Bắt đầu)', meaningEn: 'Pedestal / Begin', chars: ['台', '始', '治', '怠'] },
  { primitive: '召', onyomi: 'ショウ', meaningVi: 'Triệu (Mời gọi)', meaningEn: 'Summon / Shine', chars: ['召', '招', '昭', '照'] },
  { primitive: '及', onyomi: 'キュウ', meaningVi: 'Cập (Đạt tới)', meaningEn: 'Reach / Absorb', chars: ['及', '吸', '級'] },
  { primitive: '羊', onyomi: 'ヨウ', meaningVi: 'Dương (Cừu / Rộng)', meaningEn: 'Sheep / Ocean', chars: ['羊', '洋', '様', '養'] },
  { primitive: '付', onyomi: 'フ', meaningVi: 'Phó (Gắn vào)', meaningEn: 'Attach / Office', chars: ['付', '府', '符', '附'] },
  { primitive: '吾', onyomi: 'ゴ', meaningVi: 'Ngô (Ta / Nói)', meaningEn: 'Self / Word', chars: ['吾', '語', '悟', '誤'] },
  { primitive: '欠', onyomi: 'ケツ / ジ / シ', meaningVi: 'Khiếm (Thiếu / Hút)', meaningEn: 'Lack / Next', chars: ['欠', '次', '資', '姿'] },
  { primitive: '干', onyomi: 'カン / ガン', meaningVi: 'Can (Khô / Thân / Bờ)', meaningEn: 'Dry / Stem / Shore', chars: ['干', '刊', '汗', '幹', '岸'] },
  { primitive: '氏', onyomi: 'シ / テイ', meaningVi: 'Thị (Họ / Thấp)', meaningEn: 'Clan / Low', chars: ['氏', '紙', '低', '底'] },
  { primitive: '京', onyomi: 'キョウ / ケイ', meaningVi: 'Kinh (Kinh đô)', meaningEn: 'Capital / Scene', chars: ['京', '景', '影', '涼'] },
  { primitive: '弟', onyomi: 'テイ / ダイ', meaningVi: 'Đệ (Thứ tự)', meaningEn: 'Junior / Order', chars: ['弟', '第'] },
  { primitive: '昔', onyomi: 'シャク / セキ / サク', meaningVi: 'Tích (Ngày xưa)', meaningEn: 'Past / Borrow', chars: ['昔', '借', '惜', '錯'] },
  { primitive: '里', onyomi: 'リ', meaningVi: 'Lý (Làng / Mạch)', meaningEn: 'Village / Logic', chars: ['里', '理', '裏'] },
  { primitive: '軍', onyomi: 'グン / ウン', meaningVi: 'Quân (Vòng quay)', meaningEn: 'Army / Transport', chars: ['運', '輝'] },
  { primitive: '票', onyomi: 'ヒョウ', meaningVi: 'Phiếu (Biểu thị)', meaningEn: 'Ticket / Mark', chars: ['票', '標', '漂'] },
  { primitive: '曽', onyomi: 'ゾウ / ソウ', meaningVi: 'Tăng (Tầng lớp)', meaningEn: 'Layer / Increase', chars: ['増', '贈', '層'] },
  { primitive: '祭', onyomi: 'サイ / サツ', meaningVi: 'Tế (Lễ / Xét)', meaningEn: 'Ritual / Inspect', chars: ['祭', '察', '際'] },
  { primitive: '責', onyomi: 'セキ / サイ', meaningVi: 'Trách (Tích lũy)', meaningEn: 'Duty / Accumulate', chars: ['責', '積', '績', '債'] },
  { primitive: '辟', onyomi: 'ヘキ / ヒ', meaningVi: 'Tích (Tránh / Vách)', meaningEn: 'Wall / Avoid', chars: ['壁', '避'] },
  { primitive: '番', onyomi: 'バン / ハン / シン', meaningVi: 'Phiên (Lượt / Xét)', meaningEn: 'Turn / Number', chars: ['番', '審', '翻'] },
  { primitive: '重', onyomi: 'ジュウ / ドウ', meaningVi: 'Trọng (Nặng / Động)', meaningEn: 'Heavy / Move', chars: ['重', '動', '働', '種'] },
  { primitive: '成', onyomi: 'セイ / ジョウ', meaningVi: 'Thành (Trở thành)', meaningEn: 'Become / Castle', chars: ['成', '誠', '城'] },
  { primitive: '采', onyomi: 'サイ', meaningVi: 'Thái (Hái / Chọn)', meaningEn: 'Gather / Pick', chars: ['採', '菜'] },
  { primitive: '尚', onyomi: 'ショウ / ジョウ / ドウ', meaningVi: 'Thượng (Cao / Thường)', meaningEn: 'Esteem / Hall', chars: ['堂', '常', '賞'] },
  { primitive: '肖', onyomi: 'ショウ', meaningVi: 'Tiếu (Tan / Tiêu)', meaningEn: 'Resemble / Erase', chars: ['消', '宵'] },
  { primitive: '其', onyomi: 'キ / ゴ', meaningVi: 'Kỳ (Nền / Thời hạn)', meaningEn: 'Base / Period', chars: ['期', '基', '棋'] },
  { primitive: '冓', onyomi: 'コウ', meaningVi: 'Cấu (Dựng / Giảng)', meaningEn: 'Structure / Lecture', chars: ['構', '講', '購'] },
  { primitive: '易', onyomi: 'ジョウ / トウ / ヨウ / ショウ', meaningVi: 'Dương (Ánh sáng / Nơi)', meaningEn: 'Sunny / Place', chars: ['場', '湯', '陽', '傷'] },
  { primitive: '竟', onyomi: 'キョウ / ケイ', meaningVi: 'Cánh (Ranh giới / Gương)', meaningEn: 'Border / Mirror', chars: ['境', '鏡'] },
  { primitive: '兪', onyomi: 'ユ', meaningVi: 'Du (Vận chuyển / Vui)', meaningEn: 'Transport / Joy', chars: ['輸', '愉'] },
  { primitive: '執', onyomi: 'ネツ / セイ', meaningVi: 'Chấp (Nóng / Thế lực)', meaningEn: 'Heat / Force', chars: ['熱', '勢'] },
  { primitive: '韋', onyomi: 'イ / エイ', meaningVi: 'Vi (Vây quanh / Khác)', meaningEn: 'Surround / Differ', chars: ['違', '偉', '衛'] },
  { primitive: '貴', onyomi: 'キ / イ', meaningVi: 'Quý (Để lại / Quý)', meaningEn: 'Valuable / Leave', chars: ['貴', '遺'] },
  { primitive: '高', onyomi: 'コウ', meaningVi: 'Cao (Bản thảo)', meaningEn: 'High / Draft', chars: ['高', '稿'] },
  { primitive: '共', onyomi: 'キョウ / コウ / ク', meaningVi: 'Cộng (Cùng nhau / Cảng)', meaningEn: 'Together / Harbor', chars: ['共', '供', '洪', '港'] },
  { primitive: '朱', onyomi: 'シュ', meaningVi: 'Chu (Đỏ son / Cổ phần)', meaningEn: 'Vermilion / Stock', chars: ['朱', '殊', '株', '珠'] },
  { primitive: '中', onyomi: 'チュウ', meaningVi: 'Trung (Bên trong)', meaningEn: 'Middle / Inside', chars: ['中', '仲', '忠', '虫'] },
  { primitive: '元', onyomi: 'ゲン / ガン', meaningVi: 'Nguyên (Gốc / Sân)', meaningEn: 'Origin / Yard', chars: ['元', '完', '院', '玩'] },
  { primitive: '才', onyomi: 'サイ / ザイ', meaningVi: 'Tài (Chất liệu / Tồn tại)', meaningEn: 'Talent / Material', chars: ['才', '材', '財', '在', '存'] },
  { primitive: '代', onyomi: 'ダイ / タイ', meaningVi: 'Đại (Thay thế / Túi)', meaningEn: 'Substitute / Bag', chars: ['代', '貸', '袋'] },
  { primitive: '艮', onyomi: 'コン / ギン / ガン / タイ', meaningVi: 'Cấn (Gốc / Bền)', meaningEn: 'Root / Firm', chars: ['根', '銀', '限', '眼', '退', '恨'] },
  { primitive: '幵', onyomi: 'ケイ / ケン', meaningVi: 'Kiên (Hình dạng / Nghiên)', meaningEn: 'Shape / Polish', chars: ['形', '研', '刑', '型'] },
  { primitive: '圣', onyomi: 'ケイ / カイ', meaningVi: 'Kinh (Trục / Nhẹ)', meaningEn: 'Pass / Light', chars: ['経', '軽', '径', '怪'] },
  { primitive: '敬', onyomi: 'ケイ / キョウ', meaningVi: 'Kính (Kính trọng / Cảnh)', meaningEn: 'Respect / Alert', chars: ['敬', '警', '驚'] },
  { primitive: '咅', onyomi: 'バイ / ブ', meaningVi: 'Phẫu (Nhân đôi / Bộ)', meaningEn: 'Double / Section', chars: ['倍', '培', '部', '陪'] },
  { primitive: '叚', onyomi: 'カ', meaningVi: 'Giả (Tạm / Rảnh)', meaningEn: 'Borrow / Leisure', chars: ['仮', '暇'] },
  { primitive: '士', onyomi: 'シ', meaningVi: 'Sĩ (Chí hướng / Ghi)', meaningEn: 'Scholar / Intent', chars: ['士', '仕', '志', '誌'] },
  { primitive: '永', onyomi: 'エイ', meaningVi: 'Vĩnh (Dài / Bơi)', meaningEn: 'Eternity / Swim', chars: ['永', '泳', '詠'] },
  { primitive: '昆', onyomi: 'コン', meaningVi: 'Côn (Hòa trộn / Hôn)', meaningEn: 'Blend / Marry', chars: ['混', '婚'] },
  { primitive: '今', onyomi: 'コン / キン / ネン / ガン', meaningVi: 'Kim (Hiện tại / Nghĩ)', meaningEn: 'Now / Thought', chars: ['今', '念', '陰', '含'] },
  { primitive: '先', onyomi: 'セン', meaningVi: 'Tiên (Trước / Rửa)', meaningEn: 'Ahead / Wash', chars: ['先', '洗', '選'] },
  { primitive: '取', onyomi: 'シュ', meaningVi: 'Thủ (Lấy / Thú vị)', meaningEn: 'Take / Interest', chars: ['取', '趣'] },
  { primitive: '由', onyomi: 'ユ / ユウ / チュウ', meaningVi: 'Do (Nguyên do / Dầu)', meaningEn: 'Reason / Fluid', chars: ['由', '油', '抽', '宙'] },
  { primitive: '折', onyomi: 'セツ / テツ', meaningVi: 'Chiết (Bẻ / Triết)', meaningEn: 'Fold / Philosophy', chars: ['折', '哲'] },
  { primitive: '建', onyomi: 'ケン', meaningVi: 'Kiến (Dựng / Khỏe)', meaningEn: 'Build / Robust', chars: ['建', '健', '鍵'] },
  { primitive: '己', onyomi: 'キ', meaningVi: 'Kỷ (Tự thân / Ghi)', meaningEn: 'Self / Record', chars: ['己', '記', '起', '紀'] },
  { primitive: '辰', onyomi: 'シン', meaningVi: 'Thần (Rung động / Chấn)', meaningEn: 'Shake / Quake', chars: ['辰', '振', '震', '唇'] },
  { primitive: '申', onyomi: 'シン', meaningVi: 'Thân (Duỗi / Thần)', meaningEn: 'Extend / Spirit', chars: ['申', '神', '伸', '紳'] },
  { primitive: '求', onyomi: 'キュウ', meaningVi: 'Cầu (Tìm / Bóng)', meaningEn: 'Seek / Sphere', chars: ['求', '球', '救'] },
  { primitive: '戔', onyomi: 'セン / ザン', meaningVi: 'Tiên (Nông / Tiền / Sót)', meaningEn: 'Shallow / Coin', chars: ['浅', '銭', '残', '践'] },
  { primitive: '倉', onyomi: 'ソウ', meaningVi: 'Thương (Kho / Sáng tạo)', meaningEn: 'Storehouse / Create', chars: ['倉', '創'] },
  { primitive: '央', onyomi: 'オウ / エイ', meaningVi: 'Ương (Trung tâm / Chiếu)', meaningEn: 'Center / Reflect', chars: ['央', '映', '英'] },
  { primitive: '加', onyomi: 'カ', meaningVi: 'Gia (Thêm vào / Chúc)', meaningEn: 'Add / Congratulate', chars: ['加', '架', '賀'] },
  { primitive: '至', onyomi: 'シ / チ / トウ', meaningVi: 'Chí (Đến nơi / Phòng)', meaningEn: 'Arrive / Room', chars: ['至', '室', '致', '到'] },
  { primitive: '支', onyomi: 'シ / ギ', meaningVi: 'Chi (Nhánh / Kỹ thuật)', meaningEn: 'Branch / Skill', chars: ['支', '枝', '技'] },
  { primitive: '長', onyomi: 'チョウ', meaningVi: 'Trường (Dài / Giăng)', meaningEn: 'Long / Stretch', chars: ['長', '張', '帳'] },
  { primitive: '朝', onyomi: 'チョウ', meaningVi: 'Triều (Sáng / Thủy triều)', meaningEn: 'Morning / Tide', chars: ['朝', '潮'] },
  { primitive: '皇', onyomi: 'コウ / オウ', meaningVi: 'Hoàng (Vua / Vàng / Ngang)', meaningEn: 'Imperial / Yellow', chars: ['皇', '黄', '横'] },
];

export const STRUCTURAL_NOTES: Record<string, { vi: string; en: string }> = {
  休: { vi: 'Hội ý: Người (亻) tựa lưng vào gốc cây (木) nghỉ ngơi.', en: 'Compound ideograph: Person (亻) resting beside a tree (木).' },
  体: { vi: 'Hội ý: Người (亻) cùng phần gốc (本) tạo thành cơ thể.', en: 'Compound ideograph: Person (亻) + root (本) forming the body.' },
  明: { vi: 'Hội ý: Mặt trời (日) và mặt trăng (月) cùng tỏa sáng.', en: 'Compound ideograph: Sun (日) + moon (月) shining brightly.' },
  好: { vi: 'Hội ý: Người mẹ (女) ôm đứa con (子) — yêu thích, tốt đẹp.', en: 'Compound ideograph: Mother (女) with child (子) — fondness.' },
  男: { vi: 'Hội ý: Sức lực (力) làm việc ngoài ruộng đồng (田).', en: 'Compound ideograph: Strength (力) working the rice field (田).' },
  信: { vi: 'Hội ý: Con người (亻) giữ đúng lời nói (言) — tin cậy.', en: 'Compound ideograph: Person (亻) standing by their word (言).' },
  見: { vi: 'Hội ý: Con mắt (目) gắn trên đôi chân người (儿) — nhìn thấy.', en: 'Ideograph: An eye (目) atop legs (儿) looking out.' },
  聞: { vi: 'Hội ý: Tai (耳) ghé vào cánh cửa (門) lắng nghe.', en: 'Ideograph: Ear (耳) placed at the gate (門) listening.' },
  問: { vi: 'Hội ý: Miệng (口) đứng trước cổng (門) hỏi thăm.', en: 'Ideograph: Mouth (口) at the gate (門) asking.' },
  間: { vi: 'Hội ý: Ánh nắng/trăng (日) lọt qua khe cửa cổng (門).', en: 'Ideograph: Sun/moonlight (日) peeking through a gate (門).' },
  開: { vi: 'Hội ý: Hai tay nhấc then cài ngang mở cánh cổng (門).', en: 'Ideograph: Hands lifting the latch of a gate (門).' },
  閉: { vi: 'Hội ý: Dùng thanh chắn (才) đóng chặt cánh cổng (門).', en: 'Ideograph: Bar/latch (才) shutting the gate (門).' },
  本: { vi: 'Chỉ sự: Cây (木) gạch một nét ngang đánh dấu phần gốc rễ.', en: 'Simple ideograph: Tree (木) with a mark at the root.' },
  末: { vi: 'Chỉ sự: Cây (木) gạch một nét dài đánh dấu phần ngọn/cuối.', en: 'Simple ideograph: Tree (木) with a long top mark at the tip.' },
  未: { vi: 'Tượng hình: Cành non mọc ở ngọn cây chưa trưởng thành hẳn.', en: 'Ideograph: Young upper branches not yet fully grown.' },
  日: { vi: 'Tượng hình: Vầng mặt trời tròn có nhân ở giữa (⊙).', en: 'Pictograph: Solar disk with central dot (⊙).' },
  月: { vi: 'Tượng hình: Vầng trăng lưỡi liềm trên bầu trời đêm.', en: 'Pictograph: Crescent moon.' },
  木: { vi: 'Tượng hình: Thân cây với tán cành phía trên và rễ phía dưới.', en: 'Pictograph: Tree trunk, branches above, roots below.' },
  山: { vi: 'Tượng hình: Ba đỉnh núi nhấp nhô vươn lên.', en: 'Pictograph: Three mountain peaks.' },
  川: { vi: 'Tượng hình: Dòng sông chảy giữa hai bờ.', en: 'Pictograph: Flowing river currents.' },
  火: { vi: 'Tượng hình: Ngọn lửa bùng cháy tỏa tia lửa hai bên.', en: 'Pictograph: Rising flames and sparks.' },
  水: { vi: 'Tượng hình: Dòng nước chính chảy xiết cùng giọt bắn hai bên.', en: 'Pictograph: Main stream and splashing droplets.' },
  人: { vi: 'Tượng hình: Dáng người bước đi nghiêng nhìn từ bên hông.', en: 'Pictograph: Side profile of a standing/walking person.' },
  入: { vi: 'Tượng hình: Mũi tên/lối dẫn đi sâu vào bên trong.', en: 'Pictograph: Wedge entering inward.' },
  口: { vi: 'Tượng hình: Khuôn miệng há mở.', en: 'Pictograph: Open mouth.' },
  目: { vi: 'Tượng hình: Con mắt đặt dọc với con ngươi ở giữa.', en: 'Pictograph: Upright eye with pupil.' },
  手: { vi: 'Tượng hình: Bàn tay năm ngón xòe ra.', en: 'Pictograph: Open hand and five fingers.' },
  心: { vi: 'Tượng hình: Quả tim cùng các mạch máu.', en: 'Pictograph: Human heart.' },
  車: { vi: 'Tượng hình: Chiếc xe ngựa nhìn từ trên xuống với trục và bánh xe.', en: 'Pictograph: Top-down chariot with axle and wheels.' },
  馬: { vi: 'Tượng hình: Đầu ngựa, bờm tung và bốn chân phi.', en: 'Pictograph: Horse head, mane, and four legs.' },
  鳥: { vi: 'Tượng hình: Con chim có mào, mắt, lông đuôi và đôi chân.', en: 'Pictograph: Bird with crest, eye, tail, and claws.' },
  魚: { vi: 'Tượng hình: Đầu cá, thân có vảy và đuôi (4 chấm lửa).', en: 'Pictograph: Fish head, scaled body, and tail.' },
  雨: { vi: 'Tượng hình: Vòm mây trên trời thả các hạt mưa rơi xuống.', en: 'Pictograph: Raindrops falling beneath sky clouds.' },
  電: { vi: 'Hội ý: Mưa giông (雨) kèm tia chớp điện ngoằn ngoèo ở dưới.', en: 'Ideograph: Storm clouds (雨) flashing lightning below.' },
  森: { vi: 'Hội ý: Ba cây (木) tụ lại thành khu rừng rậm.', en: 'Ideograph: Three trees (木) forming a dense forest.' },
  林: { vi: 'Hội ý: Hai cây (木) đứng cạnh nhau thành rừng thưa.', en: 'Ideograph: Two trees (木) forming a grove.' },
  働: { vi: 'Quốc tự (Kokuji): Người (亻) chuyển động (動) để làm việc.', en: 'Kokuji (Made in Japan): Person (亻) + move (動) = work.' },
  歩: { vi: 'Hội ý: Hai bàn chân bước nối tiếp nhau tiến về phía trước.', en: 'Ideograph: Two stepping feet advancing forward.' },
  飲: { vi: 'Hội ý: Thức ăn/uống (飠) kèm người há miệng uống (欠).', en: 'Ideograph: Food/drink (飠) + person opening mouth (欠).' },
  買: { vi: 'Hội ý: Lưới/giỏ (罒) đựng tiền vỏ sò (貝) đi mua hàng.', en: 'Ideograph: Basket (罒) holding shell money (貝) to buy.' },
  売: { vi: 'Hội ý/Tỉnh lược: Từ 賣 (đem hàng hóa đi bán ra ngoài).', en: 'Simplified from 賣 (bringing goods out to sell).' },
  読: { vi: 'Hình thanh + Hội ý: Lời nói (言) + bán/trao đổi (売) → đọc.', en: 'Phono-semantic: Speech (言) + 売 → read aloud.' },
  書: { vi: 'Hội ý: Bàn tay cầm bút (聿) viết lên trên trang nói (曰).', en: 'Ideograph: Brush in hand (聿) writing words (曰).' },
  話: { vi: 'Hình thanh: Lời nói (言) kết hợp lưỡi/hoạt (舌) → trò chuyện.', en: 'Phono-semantic: Speech (言) + tongue (舌) → talk.' },
  語: { vi: 'Hình thanh: Lời nói (言) + thanh phù 吾 (ngô) → ngôn ngữ.', en: 'Phono-semantic: Speech (言) + phonetic 吾 → language.' },
  学: { vi: 'Hội ý: Mái trường che trên đứa trẻ (子) học tri thức.', en: 'Ideograph: School roof sheltering child (子) learning.' },
  国: { vi: 'Hội ý: Biên giới bao quanh (囗) bảo vệ viên ngọc quý (玉).', en: 'Ideograph: Borders (囗) guarding royal jade (玉).' },
  家: { vi: 'Hội ý: Mái nhà (宀) che chở cho vật nuôi (豕) — mái ấm gia đình.', en: 'Ideograph: Roof (宀) sheltering household livestock (豕).' },
  安: { vi: 'Hội ý: Người phụ nữ (女) ở trong mái nhà (宀) yên ổn.', en: 'Ideograph: Woman (女) peacefully under a roof (宀).' },
  字: { vi: 'Hội ý: Sinh sôi con chữ (子) dưới mái nhà (宀).', en: 'Ideograph: Child (子) nurtured under roof (宀) → character.' },
  作: { vi: 'Hình thanh: Người (亻) dùng công cụ 乍 (sạ) chế tác.', en: 'Phono-semantic: Person (亻) + 乍 → craft / make.' },
  昨: { vi: 'Hình thanh: Ngày (日) + thanh phù 乍 (sạ) → ngày hôm qua.', en: 'Phono-semantic: Sun/Day (日) + 乍 → yesterday.' },
  借: { vi: 'Hình thanh: Người (亻) + thanh phù 昔 (tích) → vay mượn.', en: 'Phono-semantic: Person (亻) + 昔 → borrow.' },
  貸: { vi: 'Hình thanh: Thanh phù 代 (đại) + tiền vỏ sò (貝) → cho vay.', en: 'Phono-semantic: Phonetic 代 + shell money (貝) → lend.' },
  晴: { vi: 'Hình thanh: Mặt trời (日) + thanh phù 青 (thanh) → trời nắng đẹp.', en: 'Phono-semantic: Sun (日) + phonetic 青 → clear weather.' },
  情: { vi: 'Hình thanh: Trái tim (忄) + thanh phù 青 (thanh) → tình cảm.', en: 'Phono-semantic: Heart (忄) + phonetic 青 → emotion / feelings.' },
  静: { vi: 'Hình thanh: Thanh phù 青 (thanh) + bộ 争 → yên tĩnh.', en: 'Phono-semantic: Phonetic 青 + 争 → quiet / still.' },
  思: { vi: 'Hội ý: Đầu não (田) kết nối với trái tim (心) → suy nghĩ.', en: 'Ideograph: Mind/head (田) over heart (心) → think.' },
  意: { vi: 'Hội ý: Âm thanh lời nói (音) xuất phát từ tâm (心) → ý nghĩa.', en: 'Ideograph: Sound (音) rising from heart (心) → meaning / intent.' },
  忘: { vi: 'Hình thanh: Thanh phù 亡 (mất) nằm trên tim (心) → quên mất.', en: 'Phono-semantic: Lost (亡) above heart (心) → forget.' },
  忙: { vi: 'Hình thanh: Trái tim (忄) + thanh phù 亡 (vội) → bận rộn.', en: 'Phono-semantic: Heart (忄) + phonetic 亡 → busy.' },
  銀: { vi: 'Hình thanh: Kim loại (金) + thanh phù 艮 (cứng sáng) → bạc / ngân hàng.', en: 'Phono-semantic: Metal (金) + phonetic 艮 → silver / bank.' },
  駅: { vi: 'Hình thanh: Con ngựa (馬) + thanh phù giản lược 尺 (từ 睪) → trạm ga.', en: 'Phono-semantic: Horse (馬) + phonetic proxy 尺 → station.' },
  店: { vi: 'Hình thanh: Mái hiên (广) + thanh phù 占 (chiếm chỗ bày hàng) → cửa hàng.', en: 'Phono-semantic: Shelter (广) + phonetic 占 → shop.' },
  病: { vi: 'Hình thanh: Bộ bệnh tật (疒) + thanh phù 丙 (bính) → ốm đau.', en: 'Phono-semantic: Illness (疒) + phonetic 丙 → sick.' },
  院: { vi: 'Hình thanh: Bậc thềm gò đất (阝) + thanh phù 完 (hoàn chỉnh) → viện.', en: 'Phono-semantic: Mound (阝) + phonetic 完 → institution / hospital.' },
  道: { vi: 'Hội ý: Cái đầu dẫn hướng (首) đi trên bước đường (辶) → con đường.', en: 'Ideograph: Head/guide (首) moving along path (辶) → road / way.' },
  通: { vi: 'Hình thanh: Thanh phù 甬 (thông suốt) + bộ bước đi (辶) → đi qua.', en: 'Phono-semantic: Phonetic 甬 + walk (辶) → commute / pass.' },
  週: { vi: 'Hình thanh: Thanh phù 周 (vòng chu kỳ) + bộ (辶) → tuần lễ.', en: 'Phono-semantic: Cycle 周 + walk (辶) → week.' },
  近: { vi: 'Hình thanh: Thanh phù 斤 (cân) + bộ bước đi (辶) → ở gần.', en: 'Phono-semantic: Phonetic 斤 + walk (辶) → near.' },
  遠: { vi: 'Hình thanh: Thanh phù 袁 (viên) + bộ bước đi (辶) → ở xa.', en: 'Phono-semantic: Phonetic 袁 + walk (辶) → far.' },
  進: { vi: 'Hội ý: Chim bay thẳng (隹) cùng bước chân (辶) → tiến lên.', en: 'Ideograph: Bird flying ahead (隹) + walk (辶) → advance.' },
  帰: { vi: 'Hội ý: Quét dọn (ヨ) trở về nơi trú ngụ dưới mái (巾) → trở về.', en: 'Ideograph: Returning home to sweep and rest → return.' },
  校: { vi: 'Hình thanh: Gỗ xây dựng (木) + thanh phù 交 (giao lưu) → trường học.', en: 'Phono-semantic: Wood (木) + phonetic 交 → school.' },
  会: { vi: 'Hội ý: Mái tụ họp (人) kết nối hơi thở/lời nói (云) → gặp gỡ.', en: 'Ideograph: Roof uniting people (人) + 雲 → meet.' },
  社: { vi: 'Hội ý: Thần linh (礻) phù hộ cho mảnh đất (土) → xã hội / công ty.', en: 'Ideograph: Altar/spirit (礻) + earth (土) → shrine / company.' },
  名: { vi: 'Hội ý: Buổi tối (夕) gọi to bằng miệng (口) để xưng tên.', en: 'Ideograph: Calling out with mouth (口) in the dark (夕) → name.' },
  半: { vi: 'Chỉ sự: Con bò (牛) bị tách đôi (八) thành một nửa.', en: 'Ideograph: Splitting an ox/item into two halves.' },
  分: { vi: 'Hội ý: Dùng dao (刀) chia tách làm hai (八) → chia phần / phút.', en: 'Ideograph: Blade (刀) dividing into parts (八) → divide / minute.' },
  切: { vi: 'Hình thanh: Thanh phù 七 (thất) + con dao (刀) → cắt đứt.', en: 'Phono-semantic: Phonetic 七 + blade (刀) → cut.' },
  財: { vi: 'Hình thanh: Tiền vỏ sò (貝) + thanh phù 才 (tài) → tài sản.', en: 'Phono-semantic: Shell money (貝) + phonetic 才 → wealth.' },
  建: { vi: 'Hội ý: Bút/khuôn (聿) dựng nền trên bước đi (廴) → xây dựng.', en: 'Ideograph: Drafting/upright brush (聿) + stride (廴) → build.' },
  健: { vi: 'Hình thanh: Người (亻) + thanh phù 建 (kiến) → khỏe mạnh.', en: 'Phono-semantic: Person (亻) + phonetic 建 → healthy.' },
  研: { vi: 'Hình thanh: Hòn đá (石) + thanh phù 幵 (kiên) → mài giũa nghiên cứu.', en: 'Phono-semantic: Stone (石) + phonetic 幵 → grind / research.' },
  軽: { vi: 'Hình thanh: Xe cộ (車) + thanh phù 圣 (kinh) → nhẹ nhàng.', en: 'Phono-semantic: Vehicle (車) + phonetic 圣 → light weight.' },
  経: { vi: 'Hình thanh: Sợi chỉ dệt (糸) + thanh phù 圣 (kinh) → trải qua / kinh tế.', en: 'Phono-semantic: Thread (糸) + phonetic 圣 → pass through / economy.' },
  警: { vi: 'Hình thanh: Thanh phù 敬 (cảnh giác) + lời nói (言) → cảnh báo.', en: 'Phono-semantic: Phonetic 敬 + speech (言) → warn / police.' },
  驚: { vi: 'Hình thanh: Thanh phù 敬 (kính) + con ngựa (馬) → giật mình kinh ngạc.', en: 'Phono-semantic: Phonetic 敬 + horse (馬) → startled.' },
  泳: { vi: 'Hình thanh: Dòng nước (氵) + thanh phù 永 (vĩnh) → bơi lội.', en: 'Phono-semantic: Water (氵) + phonetic 永 → swim.' },
  洗: { vi: 'Hình thanh: Dòng nước (氵) + thanh phù 先 (tiên) → rửa sạch.', en: 'Phono-semantic: Water (氵) + phonetic 先 → wash.' },
  選: { vi: 'Hình thanh: Thanh phù 巽/先 + bộ bước đi (辶) → tuyển chọn.', en: 'Phono-semantic: Phonetic + walk (辶) → choose / select.' },
  婚: { vi: 'Hình thanh: Phụ nữ (女) + thanh phù 昏 (hoàng hôn) → kết hôn.', en: 'Phono-semantic: Woman (女) + dusk/phonetic 昏 → marry.' },
  混: { vi: 'Hình thanh: Dòng nước (氵) + thanh phù 昆 (côn) → pha trộn.', en: 'Phono-semantic: Water (氵) + phonetic 昆 → mix.' },
  仮: { vi: 'Hình thanh: Người (亻) + thanh phù 反 (tỉnh lược từ 假) → tạm thời.', en: 'Phono-semantic: Person (亻) + proxy 反 → temporary.' },
  暇: { vi: 'Hình thanh: Thời gian (日) + thanh phù 叚 (giả) → rảnh rỗi.', en: 'Phono-semantic: Sun/time (日) + phonetic 叚 → free time.' },
  春: { vi: 'Hội ý: Mầm cây (艸) vươn lên dưới ánh mặt trời (日) mùa xuân.', en: 'Ideograph: Sprouts emerging under the spring sun (日).' },
  秋: { vi: 'Hội ý: Lúa chín (禾) gặp nắng lửa (火) vào mùa thu.', en: 'Ideograph: Grain (禾) ripened by fire/sun (火) in autumn.' },
  冬: { vi: 'Tượng hình: Dây thừng buộc cuối mùa kết hợp hai chấm băng lạnh (冫).', en: 'Ideograph: End of cycle knotted over ice (冫) → winter.' },
  朝: { vi: 'Hội ý: Mặt trời mọc qua cỏ (十日十) khi mặt trăng (月) chưa lặn → buổi sáng.', en: 'Ideograph: Sun rising through mist while moon (月) fades → morning.' },
  昼: { vi: 'Hội ý: Bút/khuôn (尺) đo bóng mặt trời (日) trên đường chân trời (一) → ban ngày.', en: 'Ideograph: Sun (日) above horizon line (一) → daytime.' },
  夜: { vi: 'Hình thanh: Mái nhà (亠) + người (亻) + buổi tối (夕) → ban đêm.', en: 'Phono-semantic: Roof/person + dusk (夕) → night.' },
  雪: { vi: 'Hội ý: Mưa lạnh trên trời (雨) gom lại được bằng tay (ヨ) → tuyết.', en: 'Ideograph: Rain (雨) you can sweep/hold with hand (ヨ) → snow.' },
  花: { vi: 'Hình thanh: Thảo mộc (艹) + thanh phù 化 (biến hóa nở rộ) → hoa.', en: 'Phono-semantic: Grass (艹) + phonetic 化 → flower.' },
  茶: { vi: 'Hình thanh: Lá cây (艹) + người (人) + cây (木) → cây trà.', en: 'Phono-semantic: Leaf (艹) + person + tree (木) → tea.' },
  薬: { vi: 'Hình thanh: Thảo dược (艹) + thanh phù 楽 (dễ chịu) → thuốc.', en: 'Phono-semantic: Herb (艹) + phonetic 楽 → medicine.' },
  紙: { vi: 'Hình thanh: Sợi tơ (糸) + thanh phù 氏 (thị) → tờ giấy.', en: 'Phono-semantic: Thread (糸) + phonetic 氏 → paper.' },
  記: { vi: 'Hình thanh: Lời nói (言) + thanh phù 己 (kỷ) → ghi chép.', en: 'Phono-semantic: Speech (言) + phonetic 己 → record.' },
  答: { vi: 'Hình thanh: Thẻ tre (竹) + thanh phù 合 (hợp khớp) → trả lời.', en: 'Phono-semantic: Bamboo (竹) + phonetic 合 → answer.' },
  喜: { vi: 'Hội ý: Tiếng trống lễ (壴) cùng tiếng cười miệng (口) → vui mừng.', en: 'Ideograph: Drum + smiling mouth (口) → joy / rejoice.' },
  悲: { vi: 'Hình thanh: Trái ngược (非) đè lên trái tim (心) → buồn bã.', en: 'Phono-semantic: Negation (非) over heart (心) → sad.' },
  笑: { vi: 'Hội ý: Cành tre (竹) lay động uốn cong (夭) như người cười.', en: 'Ideograph: Bamboo (竹) swaying like a laughing face → laugh.' },
  泣: { vi: 'Hình thanh: Giọt nước mắt (氵) + người đứng (立) → khóc.', en: 'Phono-semantic: Water/tears (氵) + stand (立) → cry.' },
  増: { vi: 'Hình thanh: Đất đắp thêm (土) + thanh phù 曽 (tầng lớp) → tăng thêm.', en: 'Phono-semantic: Earth (土) + phonetic 曽 → increase.' },
  減: { vi: 'Hình thanh: Nước rút đi (氵) + thanh phù 咸 (cùng) → giảm đi.', en: 'Phono-semantic: Water (氵) + phonetic 咸 → decrease.' },
  残: { vi: 'Hình thanh: Xương gãy (歹) + thanh phù 戔 (nhỏ) → còn sót lại.', en: 'Phono-semantic: Remains (歹) + phonetic 戔 → remain.' },
  続: { vi: 'Hình thanh: Sợi dây nối (糸) + thanh phù 売 (giản lược) → tiếp tục.', en: 'Phono-semantic: Thread (糸) + 売 → continue.' },
};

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
    tipVi: '日 (Nhật - 1 ngang giữa), 曰 (Viết - dẹt ngang hơn), 目 (Mục - 2 ngang giữa), 白 (Bạch - có phẩy trên đỉnh), 自 (Tự - phẩy trên + 2 ngang).',
    tipEn: '日 (1 inner bar), 曰 (wider/flatter), 目 (2 inner bars), 白 (top flick + 1 bar), 自 (top flick + 2 bars).',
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

// Official standard JLPT level mapping for Kanji introduced earlier in Minna no Nihongo
const OFFICIAL_JLPT_OVERRIDES: Record<string, JlptLevel> = {
  // True JLPT N4 among Minna L01-25
  楽: 'N4', 歌: 'N4', 音: 'N4', 広: 'N4', 待: 'N4', 持: 'N4', 開: 'N4', 閉: 'N4',
  歩: 'N4', 帰: 'N4', 売: 'N4', 買: 'N4', 町: 'N4', 世: 'N4', 界: 'N4', 思: 'N4',
  意: 'N4', 問: 'N4', 題: 'N4', 病: 'N4', 院: 'N4', 薬: 'N4', 研: 'N4', 究: 'N4',
  住: 'N4', 作: 'N4', 知: 'N4', 写: 'N4', 真: 'N4', 発: 'N4', 明: 'N4', 図: 'N4',
  曜: 'N4', 貸: 'N4', 早: 'N4', 夏: 'N4', 秋: 'N4', 冬: 'N4', 春: 'N4', 暖: 'N4',
  朝: 'N4', 昼: 'N4', 夜: 'N4', 家: 'N4', 族: 'N4', 兄: 'N4', 姉: 'N4', 弟: 'N4',
  妹: 'N4', 夫: 'N4', 妻: 'N4', 強: 'N4', 弱: 'N4', 軽: 'N4', 重: 'N4', 遠: 'N4',
  近: 'N4', 運: 'N4', 転: 'N4', 乗: 'N4', 降: 'N4', 終: 'N4', 始: 'N4', 急: 'N4',
  送: 'N4', 届: 'N4', 着: 'N4', 切: 'N4', 払: 'N4', 返: 'N4', 教: 'N4', 習: 'N4',
  漢: 'N4', 字: 'N4', 文: 'N4', 通: 'N4', 道: 'N4', 駅: 'N4', 店: 'N4', 場: 'N4',
  所: 'N4', 風: 'N4', 味: 'N4', 料: 'N4', 理: 'N4', 肉: 'N4', 魚: 'N4', 茶: 'N4',
  紙: 'N4', 映: 'N4', 画: 'N4', 旅: 'N4', 海: 'N4', 泳: 'N4', 飯: 'N4', 館: 'N4',
  体: 'N4', 聞: 'N4', 力: 'N4', 多: 'N4', 昨: 'N4', 借: 'N4', 動: 'N4', 鳥: 'N4',
  // True JLPT N3 among Minna L01-50
  果: 'N3', 案: 'N3', 橋: 'N3', 駐: 'N3', 費: 'N3', 季: 'N3', 節: 'N3', 遊: 'N3',
  望: 'N3', 訪: 'N3', 準: 'N3', 備: 'N3', 順: 'N3', 職: 'N3', 商: 'N3', 暮: 'N3',
  健: 'N3', 忘: 'N3', 残: 'N3', 欠: 'N3', 延: 'N3', 痛: 'N3', 弾: 'N3', 集: 'N3',
  洗: 'N3', 絵: 'N3', 趣: 'N3', 登: 'N3', 泊: 'N3', 眠: 'N3', 度: 'N3', 昔: 'N3',
  歴: 'N3', 史: 'N3', 調: 'N3', 修: 'N3', 要: 'N3', 葉: 'N3', 勝: 'N3', 負: 'N3',
  論: 'N3', 探: 'N3', 服: 'N3', 定: 'N3', 記: 'N3', 渡: 'N3', 曲: 'N3', 途: 'N3',
  達: 'N3', 逃: 'N3', 連: 'N3', 説: 'N3', 直: 'N3', 導: 'N3', 援: 'N3', 福: 'N3',
  取: 'N3', 努: 'N3', 成: 'N3', 演: 'N3', 在: 'N3', 訳: 'N3', 捨: 'N3', 詳: 'N3',
  告: 'N3', 飼: 'N3', 夢: 'N3', 技: 'N3', 造: 'N3', 製: 'N3', 奏: 'N3', 常: 'N3',
  営: 'N3', 労: 'N3', 益: 'N3', 窓: 'N3', 壊: 'N3', 違: 'N3', 損: 'N3', 退: 'N3',
  並: 'N3', 補: 'N3', 企: 'N3', 志: 'N3', 策: 'N3', 功: 'N3', 敗: 'N3', 格: 'N3',
  康: 'N3', 禁: 'N3', 規: 'N3', 則: 'N3', 磨: 'N3', 矢: 'N3', 印: 'N3', 訓: 'N3',
  編: 'N3', 咲: 'N3', 島: 'N3', 港: 'N3', 経: 'N3', 済: 'N3', 率: 'N3', 慣: 'N3',
  輸: 'N3', 増: 'N3', 減: 'N3', 養: 'N3', 戦: 'N3', 領: 'N3', 育: 'N3', 驚: 'N3',
  怒: 'N3', 恐: 'N3', 測: 'N3', 確: 'N3', 査: 'N3', 検: 'N3', 疑: 'N3', 祝: 'N3',
  招: 'N3', 袋: 'N3', 包: 'N3', 貴: 'N3', 譲: 'N3', 護: 'N3', 将: 'N3', 貯: 'N3',
  混: 'N3', 資: 'N3', 貿: 'N3', 易: 'N3', 倒: 'N3', 危: 'N3', 険: 'N3',
  量: 'N3', 倍: 'N3', 割: 'N3', 髪: 'N3', 極: 'N3', 苦: 'N3', 悩: 'N3', 警: 'N3',
  察: 'N3', 誤: 'N3', 鳴: 'N3', 災: 'N3', 震: 'N3', 避: 'N3', 焼: 'N3', 宅: 'N3',
  配: 'N3', 交: 'N3', 番: 'N3', 証: 'N3', 推: 'N3', 判: 'N3', 報: 'N3', 臭: 'N3',
  婚: 'N3', 恋: 'N3', 騒: 'N3', 響: 'N3', 許: 'N3', 厳: 'N3', 務: 'N3', 承: 'N3',
  担: 'N3', 拝: 'N3', 課: 'N3', 授: 'N3', 申: 'N3', 存: 'N3', 敬: 'N3', 謝: 'N3',
  願: 'N3', 応: 'N3', 期: 'N3', 働: 'N3', 沢: 'N3', 点: 'N3', 石: 'N3', 各: 'N3',
  // True JLPT N2/N1 among earlier Minna units
  札: 'N2', 歳: 'N2', 誌: 'N2', 寂: 'N2', 芸: 'N2', 僕: 'N2', 暇: 'N2',
  仲: 'N2', 互: 'N2', 眼: 'N2', 紹: 'N2', 頑: 'N2', 喫: 'N2', 召: 'N2', 券: 'N2',
  尋: 'N2', 鍵: 'N2', 漏: 'N2', 削: 'N2', 壁: 'N2', 貼: 'N2', 掛: 'N2', 蓄: 'N2',
  診: 'N2', 療: 'N2', 戒: 'N2', 罰: 'N2', 律: 'N2', 錬: 'N2', 培: 'N2', 褒: 'N2',
  叱: 'N1', 頼: 'N2', 汚: 'N2', 踏: 'N2', 盗: 'N2', 創: 'N2', 憶: 'N2', 懐: 'N2',
  憧: 'N1', 孫: 'N2', 沸: 'N2', 兆: 'N2', 象: 'N2', 漂: 'N2', 濃: 'N2', 薄: 'N2',
  塾: 'N2', 雇: 'N2', 催: 'N2', 伺: 'N2', 契: 'N2', 択: 'N2', 占: 'N2', 街: 'N2',
  未: 'N2', 末: 'N2', 干: 'N2', 徴: 'N2', 微: 'N2',
  曰: 'N1', 烏: 'N1',
};

export interface ExtendedKanjiDef {
  char: string;
  officialJlpt: JlptLevel;
  strokes: number;
  radical: string;
  meaningVi: string;
  meaningEn: string;
  onyomi: string;
  kunyomi: string;
  mnemonicVi: string;
  mnemonicEn: string;
  compounds: {
    word: string;
    reading: string;
    romaji: string;
    meaningVi: string;
    meaningEn: string;
  }[];
}

export const EXTENDED_CONFUSABLE_ENTRIES: ExtendedKanjiDef[] = [
  {
    char: '特', officialJlpt: 'N4', strokes: 10, radical: '牛',
    meaningVi: 'Đặc biệt (ĐẶC)', meaningEn: 'Special / Distinct',
    onyomi: 'トク', kunyomi: '—',
    mnemonicVi: 'Con bò quý (牛) hiến lễ tại chùa (寺) tạo nên điều đặc biệt.',
    mnemonicEn: 'A prized ox (牛) at the temple (寺) marks something special.',
    compounds: [
      { word: '特別', reading: 'とくべつ', romaji: 'tokubetsu', meaningVi: 'Đặc biệt', meaningEn: 'Special' },
      { word: '特徴', reading: 'とくちょう', romaji: 'tokuchō', meaningVi: 'Đặc trưng', meaningEn: 'Feature / Trait' },
    ],
  },
  {
    char: '沢', officialJlpt: 'N2', strokes: 7, radical: '氵',
    meaningVi: 'Nhiều, đầm lầy (TRẠCH)', meaningEn: 'Abundant / Swamp',
    onyomi: 'タク', kunyomi: 'さわ',
    mnemonicVi: 'Nước (氵) dâng tràn đo bằng thước (尺, giản lược của 睪) thành đầm nhiều nước.',
    mnemonicEn: 'Water (氵) + 尺 (simplified 睪) — abundant marsh water.',
    compounds: [
      { word: '沢山', reading: 'たくさん', romaji: 'takusan', meaningVi: 'Rất nhiều', meaningEn: 'Many / A lot' },
      { word: '光沢', reading: 'こうたく', romaji: 'kōtaku', meaningVi: 'Độ bóng sáng', meaningEn: 'Luster / Gloss' },
    ],
  },
  {
    char: '択', officialJlpt: 'N2', strokes: 7, radical: '扌',
    meaningVi: 'Lựa chọn (TRẠCH)', meaningEn: 'Select / Choose',
    onyomi: 'タク', kunyomi: 'えら.ぶ',
    mnemonicVi: 'Bàn tay (扌) cầm nhấc ra (尺 từ 睪) để lựa chọn.',
    mnemonicEn: 'Hand (扌) picking out with 尺 (simplified 睪) to select.',
    compounds: [
      { word: '選択', reading: 'せんたく', romaji: 'sentaku', meaningVi: 'Sự lựa chọn', meaningEn: 'Selection / Choice' },
      { word: '選択肢', reading: 'せんたくし', romaji: 'sentakushi', meaningVi: 'Phương án lựa chọn', meaningEn: 'Choices / Options' },
    ],
  },
  {
    char: '飯', officialJlpt: 'N4', strokes: 12, radical: '食',
    meaningVi: 'Cơm, bữa ăn (PHẠN)', meaningEn: 'Cooked rice / Meal',
    onyomi: 'ハン', kunyomi: 'めし',
    mnemonicVi: 'Đồ ăn (飠) kèm thanh phù 反 (ハン) tạo nên cơm bữa hằng ngày.',
    mnemonicEn: 'Food radical (飠) + phonetic 反 (han) for daily cooked rice.',
    compounds: [
      { word: 'ご飯', reading: 'ごはん', romaji: 'gohan', meaningVi: 'Cơm / Bữa ăn', meaningEn: 'Cooked rice / Meal' },
      { word: '朝ご飯', reading: 'あさごはん', romaji: 'asagohan', meaningVi: 'Bữa sáng', meaningEn: 'Breakfast' },
    ],
  },
  {
    char: '館', officialJlpt: 'N4', strokes: 16, radical: '食',
    meaningVi: 'Tòa nhà, quán (QUÁN)', meaningEn: 'Public building / Hall',
    onyomi: 'カン', kunyomi: 'やかた',
    mnemonicVi: 'Quán xá đãi cơm khách (飠) của cơ quan (官 カン).',
    mnemonicEn: 'Provision hall (飠) run by officials (官 kan) — museum/hall.',
    compounds: [
      { word: '図書館', reading: 'としょかん', romaji: 'toshokan', meaningVi: 'Thư viện', meaningEn: 'Library' },
      { word: '美術館', reading: 'びじゅつかん', romaji: 'bijutsukan', meaningVi: 'Bảo tàng mỹ thuật', meaningEn: 'Art museum' },
    ],
  },
  {
    char: '点', officialJlpt: 'N3', strokes: 9, radical: '火',
    meaningVi: 'Điểm số, chấm (ĐIỂM)', meaningEn: 'Point / Mark / Light',
    onyomi: 'テン', kunyomi: 'つ.ける',
    mnemonicVi: 'Dùng ngọn lửa 4 chấm (灬) đốt lên thành đốm sáng/điểm (占 テン).',
    mnemonicEn: 'Four flame dots (灬) beneath 占 marking a point or lighting a lamp.',
    compounds: [
      { word: '点数', reading: 'てんすう', romaji: 'tensū', meaningVi: 'Điểm số', meaningEn: 'Score / Points' },
      { word: '交差点', reading: 'こうさてん', romaji: 'kōsaten', meaningVi: 'Ngã tư giao lộ', meaningEn: 'Intersection' },
    ],
  },
  {
    char: '占', officialJlpt: 'N2', strokes: 5, radical: '卜',
    meaningVi: 'Chiếm giữ, xem bói (CHIẾM)', meaningEn: 'Occupy / Fortune-tell',
    onyomi: 'セン', kunyomi: 'し.める・うらな.う',
    mnemonicVi: 'Nét bói (卜) đặt trên miệng (口) — đọc quẻ và chiếm vị trí.',
    mnemonicEn: 'Divination crack (卜) above mouth (口) — prophesy and occupy.',
    compounds: [
      { word: '占める', reading: 'しめる', romaji: 'shimeru', meaningVi: 'Chiếm tỷ lệ / Giữ chỗ', meaningEn: 'Occupy / Account for' },
      { word: '占い', reading: 'うらない', romaji: 'uranai', meaningVi: 'Bói toán', meaningEn: 'Fortune-telling' },
    ],
  },
  {
    char: '街', officialJlpt: 'N2', strokes: 12, radical: '行',
    meaningVi: 'Khu phố, đường phố (NHAI)', meaningEn: 'Street / Town quarter',
    onyomi: 'ガイ・カイ', kunyomi: 'まち',
    mnemonicVi: 'Ngã tư đường (行) kẹp hai khối đất xây dựng (圭) tạo nên dãy phố.',
    mnemonicEn: 'Street crossroads (行) lined with stacked earth blocks (圭) forming a district.',
    compounds: [
      { word: '商店街', reading: 'しょうてんがい', romaji: 'shōtengai', meaningVi: 'Phố mua sắm', meaningEn: 'Shopping street' },
      { word: '市街', reading: 'しがい', romaji: 'shigai', meaningVi: 'Nội thành / Khu phố', meaningEn: 'Urban street area' },
    ],
  },
  {
    char: '曰', officialJlpt: 'N1', strokes: 4, radical: '曰',
    meaningVi: 'Nói rằng (VIẾT)', meaningEn: 'Sayeth / Declare',
    onyomi: 'エツ', kunyomi: 'いわ.く',
    mnemonicVi: 'Hình dáng miệng mở rộng nằm ngang hơi dẹt (khác chữ 日 thẳng đứng) với hơi thở phát ra.',
    mnemonicEn: 'Wider mouth frame (flatter than 日) emitting speech.',
    compounds: [
      { word: '曰く', reading: 'いわく', romaji: 'iwaku', meaningVi: 'Theo lời nói / Nghe nói có duyên cớ', meaningEn: 'According to / Story behind' },
    ],
  },
  {
    char: '目', officialJlpt: 'N5', strokes: 5, radical: '目',
    meaningVi: 'Con mắt, mục (MỤC)', meaningEn: 'Eye / Item / Ordinal',
    onyomi: 'モク・ボク', kunyomi: 'め・ま',
    mnemonicVi: 'Tượng hình con mắt xoay đứng với hai nét ngang phân chia con ngươi.',
    mnemonicEn: 'Upright eye pictograph with two inner bars.',
    compounds: [
      { word: '目的', reading: 'もくてき', romaji: 'mokuteki', meaningVi: 'Mục đích', meaningEn: 'Purpose / Goal' },
      { word: '一番目', reading: 'いちばんめ', romaji: 'ichibanme', meaningVi: 'Thứ nhất', meaningEn: 'First item' },
    ],
  },
  {
    char: '八', officialJlpt: 'N5', strokes: 2, radical: '八',
    meaningVi: 'Số tám (BÁT)', meaningEn: 'Eight',
    onyomi: 'ハチ', kunyomi: 'や・や.つ・よう',
    mnemonicVi: 'Hai nét tách rời sang hai bên biểu thị sự phân chia số 8.',
    mnemonicEn: 'Two separated diverging strokes representing eight.',
    compounds: [
      { word: '八日', reading: 'ようか', romaji: 'yōka', meaningVi: 'Ngày mùng 8 / 8 ngày', meaningEn: '8th day / 8 days' },
      { word: '八月', reading: 'はちがつ', romaji: 'hachigatsu', meaningVi: 'Tháng 8', meaningEn: 'August' },
    ],
  },
  {
    char: '土', officialJlpt: 'N5', strokes: 3, radical: '土',
    meaningVi: 'Đất, thổ (THỔ)', meaningEn: 'Earth / Soil',
    onyomi: 'ド・ト', kunyomi: 'つち',
    mnemonicVi: 'Cọc/mầm cây cắm trên mặt đất vững chắc — nét đáy DÀI hơn nét trên.',
    mnemonicEn: 'Soil mound on solid ground — bottom stroke longer than top.',
    compounds: [
      { word: '土曜日', reading: 'どようび', romaji: 'doyōbi', meaningVi: 'Thứ Bảy', meaningEn: 'Saturday' },
      { word: 'お土産', reading: 'おみやげ', romaji: 'omiyage', meaningVi: 'Quà lưu niệm / Đặc sản', meaningEn: 'Souvenir' },
    ],
  },
  {
    char: '士', officialJlpt: 'N3', strokes: 3, radical: '士',
    meaningVi: 'Kẻ sĩ, học giả (SĨ)', meaningEn: 'Scholar / Samurai / Specialist',
    onyomi: 'シ', kunyomi: 'さむらい',
    mnemonicVi: 'Chiến binh/học giả vai rộng — nét ngang TRÊN dài hơn nét đáy.',
    mnemonicEn: 'Broad-shouldered scholar/warrior — top bar longer than bottom.',
    compounds: [
      { word: '弁護士', reading: 'べんごし', romaji: 'bengoshi', meaningVi: 'Luật sư', meaningEn: 'Lawyer' },
      { word: '修士', reading: 'しゅうし', romaji: 'shūshi', meaningVi: 'Thạc sĩ', meaningEn: 'Master’s degree' },
    ],
  },
  {
    char: '未', officialJlpt: 'N2', strokes: 5, radical: '木',
    meaningVi: 'Chưa, tương lai (VỊ)', meaningEn: 'Not yet / Un-',
    onyomi: 'ミ・ビ', kunyomi: 'いま.だ・ま.だ',
    mnemonicVi: 'Cây (木) có cành non ngắn mọc trên đỉnh — chưa lớn hết (nét trên NGẮN).',
    mnemonicEn: 'Tree (木) with short upper sprout — not yet mature (shorter top bar).',
    compounds: [
      { word: '未来', reading: 'みらい', romaji: 'mirai', meaningVi: 'Tương lai', meaningEn: 'Future' },
      { word: '未満', reading: 'みまん', romaji: 'miman', meaningVi: 'Dưới mức / Chưa đầy', meaningEn: 'Under / Less than' },
    ],
  },
  {
    char: '末', officialJlpt: 'N2', strokes: 5, radical: '木',
    meaningVi: 'Cuối, ngọn (MẠT)', meaningEn: 'End / Tip',
    onyomi: 'マツ・バツ', kunyomi: 'すえ',
    mnemonicVi: 'Cây (木) có nét dài chỉ vào phần ngọn/cuối ở trên đỉnh (nét trên DÀI).',
    mnemonicEn: 'Tree (木) marking the outermost tip/end (longer top bar).',
    compounds: [
      { word: '週末', reading: 'しゅうまつ', romaji: 'shūmatsu', meaningVi: 'Cuối tuần', meaningEn: 'Weekend' },
      { word: '月末', reading: 'げつまつ', romaji: 'getsumatsu', meaningVi: 'Cuối tháng', meaningEn: 'End of month' },
    ],
  },
  {
    char: '千', officialJlpt: 'N5', strokes: 3, radical: '十',
    meaningVi: 'Một nghìn (THIÊN)', meaningEn: 'Thousand',
    onyomi: 'セン', kunyomi: 'ち',
    mnemonicVi: 'Chữ 人 phẩy chéo nằm trên chữ 十 (mười) — một nghìn (nét đầu PHẨY).',
    mnemonicEn: 'Slanted flick atop 十 — one thousand (top flick, not flat).',
    compounds: [
      { word: '千円', reading: 'せんえん', romaji: 'sen-en', meaningVi: 'Một nghìn yên', meaningEn: '1,000 yen' },
      { word: '千葉県', reading: 'ちばけん', romaji: 'Chiba-ken', meaningVi: 'Tỉnh Chiba', meaningEn: 'Chiba Prefecture' },
    ],
  },
  {
    char: '干', officialJlpt: 'N2', strokes: 3, radical: '干',
    meaningVi: 'Khô ráo, phơi (CAN)', meaningEn: 'Dry / Parched',
    onyomi: 'カン', kunyomi: 'ほ.す・ひ.る',
    mnemonicVi: 'Thanh gỗ phơi đồ phẳng ngang (nét đầu NGANG thẳng, không phẩy).',
    mnemonicEn: 'Flat drying pole (starts flat horizontally, unlike 千).',
    compounds: [
      { word: '干す', reading: 'ほす', romaji: 'hosu', meaningVi: 'Phơi khô', meaningEn: 'Air / Dry in the sun' },
      { word: '若干', reading: 'じゃっかん', romaji: 'jakkan', meaningVi: 'Một ít / Đôi chút', meaningEn: 'Some / Slightly' },
    ],
  },
  {
    char: '石', officialJlpt: 'N3', strokes: 5, radical: '石',
    meaningVi: 'Hòn đá (THẠCH)', meaningEn: 'Stone / Rock',
    onyomi: 'セキ・シャク・コク', kunyomi: 'いし',
    mnemonicVi: 'Tảng đá vuông (口) nằm dưới sườn vách đá (厂) — không nhô đỉnh.',
    mnemonicEn: 'Boulder (口) beneath a cliff ledge (厂) — top stays flat.',
    compounds: [
      { word: '石鹸', reading: 'せっけん', romaji: 'sekken', meaningVi: 'Xà phòng', meaningEn: 'Soap' },
      { word: '石油', reading: 'せきゆ', romaji: 'sekiyu', meaningVi: 'Dầu mỏ', meaningEn: 'Petroleum / Oil' },
    ],
  },
  {
    char: '犬', officialJlpt: 'N4', strokes: 4, radical: '犬',
    meaningVi: 'Con chó (KHUYỂN)', meaningEn: 'Dog',
    onyomi: 'ケン', kunyomi: 'いぬ',
    mnemonicVi: 'Như chữ 大 nhưng thêm dấu chấm tai ở góc trên bên phải.',
    mnemonicEn: 'Like 大 with a raised ear dot on the top-right.',
    compounds: [
      { word: '犬', reading: 'いぬ', romaji: 'inu', meaningVi: 'Con chó', meaningEn: 'Dog' },
      { word: '番犬', reading: 'ばんけん', romaji: 'banken', meaningVi: 'Chó giữ nhà', meaningEn: 'Watchdog' },
    ],
  },
  {
    char: '牛', officialJlpt: 'N4', strokes: 4, radical: '牛',
    meaningVi: 'Con bò (NGƯU)', meaningEn: 'Cow / Cattle',
    onyomi: 'ギュウ', kunyomi: 'うし',
    mnemonicVi: 'Cặp sừng bò nhô cao nên nét dọc đâm XUYÊN qua đỉnh nét ngang.',
    mnemonicEn: 'Horns rise up so the vertical spine pierces the top horizontal bar.',
    compounds: [
      { word: '牛乳', reading: 'ぎゅうにゅう', romaji: 'gyūnyū', meaningVi: 'Sữa bò', meaningEn: 'Cow milk' },
      { word: '牛肉', reading: 'ぎゅうにく', romaji: 'gyūniku', meaningVi: 'Thịt bò', meaningEn: 'Beef' },
    ],
  },
  {
    char: '午', officialJlpt: 'N5', strokes: 4, radical: '十',
    meaningVi: 'Buổi trưa (NGỌ)', meaningEn: 'Noon / Midday',
    onyomi: 'ゴ', kunyomi: 'うま',
    mnemonicVi: 'Cây chày giã gạo hướng xuống — nét dọc DỪNG lại dưới nét ngang trên.',
    mnemonicEn: 'Pestle pointing down — vertical line stops under the top bar.',
    compounds: [
      { word: '午前', reading: 'ごぜん', romaji: 'gozen', meaningVi: 'Buổi sáng (AM)', meaningEn: 'Morning / AM' },
      { word: '午後', reading: 'ごご', romaji: 'gogo', meaningVi: 'Buổi chiều (PM)', meaningEn: 'Afternoon / PM' },
    ],
  },
  {
    char: '聞', officialJlpt: 'N5', strokes: 14, radical: '耳',
    meaningVi: 'Nghe, hỏi (VĂN)', meaningEn: 'Hear / Listen / Ask',
    onyomi: 'ブン・モン', kunyomi: 'き.く・き.こえる',
    mnemonicVi: 'Đặt tai (耳) kề khe cửa cổng (門) để nghe ngóng tin tức.',
    mnemonicEn: 'Ear (耳) pressed against the gate (門) to hear.',
    compounds: [
      { word: '新聞', reading: 'しんぶん', romaji: 'shinbun', meaningVi: 'Báo chí', meaningEn: 'Newspaper' },
      { word: '聞く', reading: 'きく', romaji: 'kiku', meaningVi: 'Nghe / Hỏi', meaningEn: 'To listen / ask' },
    ],
  },
  {
    char: '体', officialJlpt: 'N4', strokes: 7, radical: '亻',
    meaningVi: 'Cơ thể (THỂ)', meaningEn: 'Body / Substance',
    onyomi: 'タイ・テイ', kunyomi: 'からだ',
    mnemonicVi: 'Người (亻) và gốc rễ (本 — có nét gạch chân) tạo thành thân thể.',
    mnemonicEn: 'Person (亻) + root (本 with bottom crossbar) forming the body.',
    compounds: [
      { word: '体', reading: 'からだ', romaji: 'karada', meaningVi: 'Cơ thể', meaningEn: 'Body' },
      { word: '体育', reading: 'たいいく', romaji: 'taiiku', meaningVi: 'Thể dục', meaningEn: 'Physical education' },
    ],
  },
  {
    char: '力', officialJlpt: 'N4', strokes: 2, radical: '力',
    meaningVi: 'Sức lực (LỰC)', meaningEn: 'Power / Strength',
    onyomi: 'リョク・リキ', kunyomi: 'ちから',
    mnemonicVi: 'Cánh tay gồng cơ bắp — nét phẩy đâm xuyên lên phía trên vai (khác 刀).',
    mnemonicEn: 'Flexed arm muscle — diagonal stroke pierces above the shoulder bar.',
    compounds: [
      { word: '努力', reading: 'どりょく', romaji: 'doryoku', meaningVi: 'Nỗ lực', meaningEn: 'Effort' },
      { word: '能力', reading: 'のうりょく', romaji: 'nōryoku', meaningVi: 'Năng lực', meaningEn: 'Ability' },
    ],
  },
  {
    char: '刀', officialJlpt: 'N3', strokes: 2, radical: '刀',
    meaningVi: 'Thanh đao (ĐAO)', meaningEn: 'Sword / Blade',
    onyomi: 'トウ', kunyomi: 'かたな',
    mnemonicVi: 'Lưỡi kiếm sắc gọn, sống lưng phẳng nên nét phẩy không nhô khỏi đỉnh.',
    mnemonicEn: 'Curved blade with a flush spine (unlike 力).',
    compounds: [
      { word: '刀', reading: 'かたな', romaji: 'katana', meaningVi: 'Kiếm Nhật', meaningEn: 'Japanese sword' },
    ],
  },
  {
    char: '九', officialJlpt: 'N5', strokes: 2, radical: '乙',
    meaningVi: 'Số chín (CỬU)', meaningEn: 'Nine',
    onyomi: 'キュウ・ク', kunyomi: 'ここの・ここの.つ',
    mnemonicVi: 'Nét phẩy trước rồi nét ngang gập cong dài hất móc lên ở đáy.',
    mnemonicEn: 'Cross-slash followed by sweeping bottom curve with upward hook.',
    compounds: [
      { word: '九月', reading: 'くがつ', romaji: 'kugatsu', meaningVi: 'Tháng 9', meaningEn: 'September' },
      { word: '九日', reading: 'ここのか', romaji: 'kokonoka', meaningVi: 'Ngày mùng 9 / 9 ngày', meaningEn: '9th day / 9 days' },
    ],
  },
  {
    char: '万', officialJlpt: 'N5', strokes: 3, radical: '一',
    meaningVi: 'Mười nghìn, vạn (VẠN)', meaningEn: 'Ten thousand',
    onyomi: 'マン・バン', kunyomi: 'よろず',
    mnemonicVi: '3 nét: ngang trên, ngang gập móc rồi phẩy — KHÔNG có chấm đỉnh như 方.',
    mnemonicEn: '3 strokes with a flat top bar — no top dot (unlike 方).',
    compounds: [
      { word: '一万', reading: 'いちまん', romaji: 'ichiman', meaningVi: 'Mười nghìn (10.000)', meaningEn: 'Ten thousand' },
      { word: '万一', reading: 'まんいち', romaji: 'man-ichi', meaningVi: 'Vạn nhất / Nhỡ may', meaningEn: 'By any chance' },
    ],
  },
  {
    char: '方', officialJlpt: 'N4', strokes: 4, radical: '方',
    meaningVi: 'Phương hướng, cách, vị (PHƯƠNG)', meaningEn: 'Direction / Method / Person',
    onyomi: 'ホウ', kunyomi: 'かた',
    mnemonicVi: 'Có chấm mũ trên nóc (4 nét) chỉ kim chỉ hướng la bàn.',
    mnemonicEn: 'Top pointer dot above horizontal bar (4 strokes) showing direction.',
    compounds: [
      { word: '方法', reading: 'ほうほう', romaji: 'hōhō', meaningVi: 'Phương pháp', meaningEn: 'Method / Way' },
      { word: '夕方', reading: 'ゆうがた', romaji: 'yūgata', meaningVi: 'Chiều tối', meaningEn: 'Evening' },
    ],
  },
  {
    char: '各', officialJlpt: 'N3', strokes: 6, radical: '口',
    meaningVi: 'Mỗi, từng (CÁC)', meaningEn: 'Each / Every',
    onyomi: 'カク', kunyomi: 'おのおの',
    mnemonicVi: 'Bàn chân từ trên đi xuống (夂) tới từng cửa miệng/hộ (口).',
    mnemonicEn: 'Stepping foot (夂) arriving at each household (口).',
    compounds: [
      { word: '各地', reading: 'かくち', romaji: 'kakuchi', meaningVi: 'Các địa phương', meaningEn: 'Every region' },
      { word: '各自', reading: 'かくじ', romaji: 'kakuji', meaningVi: 'Từng cá nhân', meaningEn: 'Each individual' },
    ],
  },
  {
    char: '多', officialJlpt: 'N4', strokes: 6, radical: '夕',
    meaningVi: 'Nhiều (ĐA)', meaningEn: 'Many / Much',
    onyomi: 'タ', kunyomi: 'おお.い',
    mnemonicVi: 'Hai chữ 夕 (chiều tối) xếp chồng — hết đêm này tới đêm khác là rất nhiều.',
    mnemonicEn: 'Two 夕 (evenings) stacked together signifying abundance.',
    compounds: [
      { word: '多い', reading: 'おおい', romaji: 'ōi', meaningVi: 'Nhiều', meaningEn: 'Many / Frequent' },
      { word: '多分', reading: 'たぶん', romaji: 'tabun', meaningVi: 'Có lẽ / Chắc là', meaningEn: 'Probably' },
    ],
  },
  {
    char: '期', officialJlpt: 'N3', strokes: 12, radical: '月',
    meaningVi: 'Kỳ hạn, giai đoạn (KỲ)', meaningEn: 'Period / Term / Expect',
    onyomi: 'キ・ゴ', kunyomi: '—',
    mnemonicVi: 'Thanh phù 其 (kỳ) ghép cùng bộ Nguyệt (月 - tuần trăng) tính kỳ hạn.',
    mnemonicEn: 'Phonetic 其 + moon (月) measuring a cycle or term.',
    compounds: [
      { word: '期間', reading: 'きかん', romaji: 'kikan', meaningVi: 'Khoảng thời gian', meaningEn: 'Period / Duration' },
      { word: '期待', reading: 'きたい', romaji: 'kitai', meaningVi: 'Kỳ vọng', meaningEn: 'Expectation' },
    ],
  },
  {
    char: '昨', officialJlpt: 'N4', strokes: 9, radical: '日',
    meaningVi: 'Hôm qua, vừa qua (TẠC)', meaningEn: 'Yesterday / Last',
    onyomi: 'サク', kunyomi: '—',
    mnemonicVi: 'Ngày (日) + thanh phù 乍 (tạm/qua) — ngày vừa qua tức hôm qua.',
    mnemonicEn: 'Day (日) + phonetic 乍 — the day just passed.',
    compounds: [
      { word: '昨日', reading: 'きのう・さくじつ', romaji: 'kinō / sakujitsu', meaningVi: 'Hôm qua (Jukujikun)', meaningEn: 'Yesterday' },
      { word: '昨年', reading: 'さくねん', romaji: 'sakunen', meaningVi: 'Năm ngoái (trang trọng)', meaningEn: 'Last year (formal)' },
    ],
  },
  {
    char: '借', officialJlpt: 'N4', strokes: 10, radical: '亻',
    meaningVi: 'Vay, mượn (TÁ)', meaningEn: 'Borrow / Rent',
    onyomi: 'シャク', kunyomi: 'か.りる',
    mnemonicVi: 'Người (亻) mượn đồ từ ngày xưa (昔 tích) để dùng tạm.',
    mnemonicEn: 'Person (亻) + 昔 — borrowing from another.',
    compounds: [
      { word: '借りる', reading: 'かりる', romaji: 'kariru', meaningVi: 'Mượn / Thuê', meaningEn: 'To borrow / rent' },
      { word: '借金', reading: 'しゃっきん', romaji: 'shakkin', meaningVi: 'Khoản nợ', meaningEn: 'Debt / Loan' },
    ],
  },
  {
    char: '動', officialJlpt: 'N4', strokes: 11, radical: '力',
    meaningVi: 'Chuyển động, di chuyển (ĐỘNG)', meaningEn: 'Move / Motion',
    onyomi: 'ドウ', kunyomi: 'うご.く・うご.かす',
    mnemonicVi: 'Dùng sức lực (力) đẩy vật nặng (重) cho nó chuyển động.',
    mnemonicEn: 'Applying force (力) to something heavy (重) sets it in motion.',
    compounds: [
      { word: '動く', reading: 'うごく', romaji: 'ugoku', meaningVi: 'Chuyển động', meaningEn: 'To move' },
      { word: '自動車', reading: 'じどうしゃ', romaji: 'jidōsha', meaningVi: 'Ô tô', meaningEn: 'Automobile' },
    ],
  },
  {
    char: '働', officialJlpt: 'N4', strokes: 13, radical: '亻',
    meaningVi: 'Làm việc, lao động (ĐỘNG)', meaningEn: 'Work / Labor',
    onyomi: 'ドウ', kunyomi: 'はたら.く',
    mnemonicVi: 'Chữ Quốc tự Nhật Bản: Con người (亻) vận động (動) để lao động.',
    mnemonicEn: 'Japanese Kokuji: Person (亻) + motion (動) = work.',
    compounds: [
      { word: '働く', reading: 'はたらく', romaji: 'hataraku', meaningVi: 'Làm việc', meaningEn: 'To work' },
      { word: '労働', reading: 'ろうどう', romaji: 'rōdō', meaningVi: 'Lao động', meaningEn: 'Labor' },
    ],
  },
  {
    char: '微', officialJlpt: 'N2', strokes: 13, radical: '彳',
    meaningVi: 'Nhỏ bé, vi mô (VI)', meaningEn: 'Delicate / Minute / Faint',
    onyomi: 'ビ', kunyomi: 'かす.か',
    mnemonicVi: 'Đi khẽ (彳) qua ngọn núi nhỏ (山 + 兀) kèm gậy (攵) — rất tinh vi.',
    mnemonicEn: 'Subtle step (彳) + 山 + 兀 + 攵 — minute and delicate.',
    compounds: [
      { word: '微笑む', reading: 'ほほえむ', romaji: 'hohoemu', meaningVi: 'Mỉm cười nhẹ', meaningEn: 'To smile gently' },
      { word: '微妙', reading: 'びみょう', romaji: 'bimyō', meaningVi: 'Tế nhị / Khó nói', meaningEn: 'Subtle / Tricky' },
    ],
  },
  {
    char: '徴', officialJlpt: 'N2', strokes: 14, radical: '彳',
    meaningVi: 'Dấu hiệu, thu thập (TRƯNG)', meaningEn: 'Sign / Symptom / Collect',
    onyomi: 'チョウ', kunyomi: 'しるし',
    mnemonicVi: 'Phần giữa là 山 + 王 (khác 兀 của 微) — dấu hiệu vương giả.',
    mnemonicEn: 'Middle has 山 + 王 (instead of 兀 in 微) — distinct sign/levy.',
    compounds: [
      { word: '特徴', reading: 'とくちょう', romaji: 'tokuchō', meaningVi: 'Đặc trưng', meaningEn: 'Characteristic' },
      { word: '象徴', reading: 'しょうちょう', romaji: 'shōchō', meaningVi: 'Biểu tượng', meaningEn: 'Symbol' },
    ],
  },
  {
    char: '鳥', officialJlpt: 'N4', strokes: 11, radical: '鳥',
    meaningVi: 'Con chim (ĐIỂU)', meaningEn: 'Bird',
    onyomi: 'チョウ', kunyomi: 'とり',
    mnemonicVi: 'Tượng hình con chim có mào, con mắt ngang trong đầu và 4 chấm móng.',
    mnemonicEn: 'Pictograph of a bird with crest, eye bar, and four talons.',
    compounds: [
      { word: '小鳥', reading: 'ことり', romaji: 'kotori', meaningVi: 'Chim nhỏ', meaningEn: 'Small bird' },
      { word: '焼き鳥', reading: 'やきとり', romaji: 'yakitori', meaningVi: 'Gà xiên nướng', meaningEn: 'Grilled chicken skewers' },
    ],
  },
  {
    char: '烏', officialJlpt: 'N1', strokes: 10, radical: '灬',
    meaningVi: 'Con quạ, đen tuyền (Ô)', meaningEn: 'Crow / Jet-black',
    onyomi: 'ウ・オ', kunyomi: 'からす・いずく.んぞ',
    mnemonicVi: 'Giống hệt chữ 鳥 nhưng THIẾU mất nét mắt vì lông quạ đen kịt không nhìn rõ mắt.',
    mnemonicEn: 'Like 鳥 minus the eye stroke because a crow is pitch black.',
    compounds: [
      { word: '烏龍茶', reading: 'うーろんちゃ', romaji: 'ūroncha', meaningVi: 'Trà Ô Long', meaningEn: 'Oolong tea' },
    ],
  },
  {
    char: '鳴', officialJlpt: 'N3', strokes: 14, radical: '鳥',
    meaningVi: 'Kêu, hót, vang (MINH)', meaningEn: 'Chirp / Cry / Ring',
    onyomi: 'メイ', kunyomi: 'な.く・な.る・な.らす',
    mnemonicVi: 'Cái miệng (口) của con chim (鳥) cất tiếng hót vang.',
    mnemonicEn: 'Mouth (口) + bird (鳥) chirping aloud.',
    compounds: [
      { word: '鳴く', reading: 'なく', romaji: 'naku', meaningVi: 'Kêu / Hót (động vật)', meaningEn: 'To chirp / cry (animal)' },
      { word: '鳴る', reading: 'なる', romaji: 'naru', meaningVi: 'Kêu vang (chuông, sấm)', meaningEn: 'To ring / sound' },
    ],
  },
  {
    char: '遠', officialJlpt: 'N4', strokes: 13, radical: '辶',
    meaningVi: 'Xa xôi (VIỄN)', meaningEn: 'Far / Distant',
    onyomi: 'エン・オン', kunyomi: 'とお.い',
    mnemonicVi: 'Bước đường dài (辶) đi qua vùng áo dài rộng (袁) — đường xa.',
    mnemonicEn: 'Long road (辶) stretching toward the distance (袁).',
    compounds: [
      { word: '遠い', reading: 'とおい', romaji: 'tōi', meaningVi: 'Xa xôi', meaningEn: 'Far' },
      { word: '遠慮', reading: 'えんりょ', romaji: 'enryo', meaningVi: 'Ngần ngại / Giữ kẽ', meaningEn: 'Restraint / Hesitation' },
    ],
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

export interface KanjiLessonAppearance {
  lesson: number;
  jlpt: JlptLevel;
}

export interface KanjiVocabLink {
  word: string;
  reading: string;
  romaji: string;
  meaningEn: string;
  meaningVi: string;
  pitchType?: string;
  pos?: string;
  lesson: number;
  isJukujikun?: boolean;
  hasRendaku?: boolean;
  okuriganaSplit?: { stem: string; okurigana: string };
}

export interface UnifiedKanjiEntry {
  char: string;
  lesson: number;
  appearances: KanjiLessonAppearance[];
  jlpt: JlptLevel;
  officialJlpt: JlptLevel;
  strokes: number;
  radical: string;
  radicalNormalized: string;
  radicalLabelEn: string;
  radicalLabelVi: string;
  radicalNumber?: number;
  radicalStrokes?: number;
  radicalPrimaryPosition?: HenTsukuriPosition;
  meaningEn: string;
  meaningVi: string;
  shortMeaningVi: string;
  shortMeaningEn: string;
  hanViet: string;
  onyomi: string;
  kunyomi: string;
  mnemonicEn: string;
  mnemonicVi: string;
  structuralNoteVi?: string;
  structuralNoteEn?: string;
  compounds: {
    word: string;
    reading: string;
    romaji: string;
    meaningEn: string;
    meaningVi: string;
    breakdownEn?: string;
    breakdownVi?: string;
  }[];
  vocabLinks: KanjiVocabLink[];
  coreItem?: KanjiItem;
  kyujitai?: string;
  ancientSvg?: AncientScriptSvgData;
  phoneticFamily?: PhoneticFamily;
  balanceTipVi: string;
  balanceTipEn: string;
  confusables: ConfusableGroup[];
  isHydratedFromLesson: boolean;
  isExtendedConfusable?: boolean;
  sourceTier?: 'curriculum' | 'joyo_extended';
  grade?: number;
  frequency?: number;
  radicalPosition?: HenTsukuriPosition;
  kvgComponents?: { g: string; orig?: string; pos?: string; rad?: string }[];
  vocabPackId?: JoyoVocabPackId;
}

export interface KanjiSrsStatusMeta {
  status: 'mastered' | 'due' | 'learning' | 'unqueued';
  card: SrsCardRecord | null;
  intervalDays: number;
  reps: number;
  lapses: number;
  dueInDays: number | null;
  overdueDays: number;
  recallPct: number | null;
}

/**
 * Parses Vietnamese Kanji meanings from mixed formats ("Nghĩa (HÁN VIỆT)" or "Hán Việt (Nghĩa)")
 * into uniform `"Nghĩa Việt (HÁN VIỆT)"` alongside crisp `shortMeaningVi` & uppercase `hanViet`.
 */
export function parseVietnameseKanjiMeaning(raw: string): {
  normalizedVi: string;
  shortMeaningVi: string;
  hanViet: string;
} {
  const cleaned = (raw || '').trim();
  if (!cleaned) {
    return { normalizedVi: '', shortMeaningVi: '', hanViet: '' };
  }

  // Match "Body (UPPER_HV)" pattern
  const upperTrailingMatch = cleaned.match(/^(.+?)\s*\(([A-ZÀ-Ỹ0-9\s/]+)\)\s*$/);
  if (upperTrailingMatch) {
    const body = upperTrailingMatch[1].trim();
    const hv = upperTrailingMatch[2].trim();
    const short = body.split(/[\/,;；]/)[0]?.trim() || body;
    return {
      normalizedVi: `${body} (${hv})`,
      shortMeaningVi: short,
      hanViet: hv,
    };
  }

  // Match "Hán Việt (Nghĩa giải thích)" pattern
  const leadingHvMatch = cleaned.match(/^([^(（]+?)\s*[\(（]([^)）]+)[\)）]\s*$/);
  if (leadingHvMatch) {
    const firstPart = leadingHvMatch[1].trim();
    const inside = leadingHvMatch[2].trim();
    // Single/double Sino-Vietnamese token before parentheses
    const wordCount = firstPart.split(/\s+/).length;
    if (wordCount <= 3 && !firstPart.includes(',') && !firstPart.includes('/')) {
      const hv = firstPart.toUpperCase();
      const body = inside.charAt(0).toUpperCase() + inside.slice(1);
      const short = body.split(/[\/,;；]/)[0]?.trim() || body;
      return {
        normalizedVi: `${body} (${hv})`,
        shortMeaningVi: short,
        hanViet: hv,
      };
    }
    const short = firstPart.split(/[\/,;；]/)[0]?.trim() || firstPart;
    return {
      normalizedVi: cleaned,
      shortMeaningVi: short,
      hanViet: '',
    };
  }

  const short = cleaned.split(/[\/,;；]/)[0]?.trim() || cleaned;
  return {
    normalizedVi: cleaned,
    shortMeaningVi: short,
    hanViet: '',
  };
}

export function formatShortKanjiMeaning(raw: string): string {
  if (!raw) return '';
  const parsed = parseVietnameseKanjiMeaning(raw);
  if (parsed.shortMeaningVi) {
    return parsed.shortMeaningVi;
  }
  const noParens = raw.replace(/\s*\([^)]*\)/g, '').replace(/\s*（[^）]*）/g, '').trim();
  const base = noParens || raw.trim();
  return base.split(/[\/,;；]/)[0]?.trim() || base;
}

/**
 * O(1) index of Kanji-type SRS cards (`kind === 'kanji'`).
 * Never collides with single-Kanji vocabulary cards (`kind === 'vocab'`).
 */
export function buildKanjiSrsIndex(srsCards: SrsCardRecord[]): Map<string, SrsCardRecord> {
  const index = new Map<string, SrsCardRecord>();
  for (const card of srsCards) {
    if (card.kind !== 'kanji') continue;
    if (!index.has(card.front)) {
      index.set(card.front, card);
    }
  }
  return index;
}

export function getKanjiSrsStatus(
  char: string,
  srsCardsOrIndex: SrsCardRecord[] | Map<string, SrsCardRecord>,
  nowMs: number = Date.now()
): KanjiSrsStatusMeta {
  const card =
    srsCardsOrIndex instanceof Map
      ? srsCardsOrIndex.get(char) ?? null
      : srsCardsOrIndex.find((c) => c.kind === 'kanji' && c.front === char) ?? null;

  if (!card) {
    return {
      status: 'unqueued',
      card: null,
      intervalDays: 0,
      reps: 0,
      lapses: 0,
      dueInDays: null,
      overdueDays: 0,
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

  const DAY_MS = 86_400_000;
  const diffDays = Math.ceil((card.dueAt - nowMs) / DAY_MS);
  const scheduledMs = Math.max(1, card.intervalDays || 1) * DAY_MS;
  const elapsedMs = card.lastReviewedAt > 0 ? Math.max(0, nowMs - card.lastReviewedAt) : 0;
  const overdueMs = card.dueAt > 0 ? Math.max(0, nowMs - card.dueAt) : 0;
  const overdueDays = Math.floor(overdueMs / DAY_MS);
  const overdueRatio = card.lastReviewedAt > 0 ? Math.max(0, (elapsedMs - scheduledMs) / scheduledMs) : 0;

  const stabilityBonus = Math.min(26, card.reps * 5 + Math.round((card.easeFactor - 2.3) * 12));
  const decayPenalty = Math.round(overdueRatio * 34) + (card.lapses || 0) * 7;
  const baseRecall = card.reps === 0 && card.lastReviewedAt === 0 ? 52 : 68 + stabilityBonus - decayPenalty;
  const recallPct = Math.max(12, Math.min(99, baseRecall));

  return {
    status,
    card,
    intervalDays: card.intervalDays || 1,
    reps: card.reps || 0,
    lapses: card.lapses || 0,
    dueInDays: Math.max(0, diffDays),
    overdueDays,
    recallPct,
  };
}

/**
 * Splits a single verb/adjective Kanji+kana word into stem & okurigana (e.g. `食べる` -> `食` + `べる`),
 * and detects potential Jukujikun or Rendaku voicing shifts.
 */
export function analyzeCompoundReadingTraits(
  word: string,
  reading: string,
  kanjiEntry?: UnifiedKanjiEntry
): {
  isJukujikun: boolean;
  hasRendaku: boolean;
  okuriganaSplit?: { stem: string; okurigana: string };
} {
  const okuriMatch = word.match(/^([\u4e00-\u9faf々]+)([\u3040-\u309f]+)$/);
  const okuriganaSplit = okuriMatch
    ? { stem: okuriMatch[1], okurigana: okuriMatch[2] }
    : undefined;

  // Classic N5-N1 Jukujikun & Ateji highlights
  const KNOWN_JUKUJIKUN = new Set([
    '今日', '明日', '昨日', '今年', '去年', '大人', '一人', '二人', '二十歳',
    '土産', 'お土産', '眼鏡', '時計', '田舎', '梅雨', '紅葉', '相撲', '海老',
    '友達', '風邪', '八百屋', '迷子', '七夕', '大和', '素人', '玄人', '為替',
    '流石', '真面目', '五月雨', '乳母車', '凸凹', '烏龍茶',
  ]);
  const isJukujikun = KNOWN_JUKUJIKUN.has(word);

  // Check if non-initial Kanji shows Rendaku (voicing of ka/sa/ta/ha -> ga/za/da/ba)
  let hasRendaku = false;
  if (kanjiEntry && word.length >= 2 && !word.startsWith(kanjiEntry.char) && !okuriganaSplit) {
    const cleanReading = reading.replace(/\s+/g, '');
    const onTokens = kanjiEntry.onyomi
      .split(/[・/\s]+/)
      .map((s) => s.replace(/[^\u30a0-\u30ff]/g, ''))
      .filter(Boolean);
    const kunTokens = kanjiEntry.kunyomi
      .split(/[・/\s]+/)
      .map((s) => s.split('.')[0].replace(/[^\u3040-\u309f]/g, ''))
      .filter(Boolean);
    const VOICED_PAIRS: Record<string, string[]> = {
      か: ['が'], き: ['ぎ'], く: ['ぐ'], け: ['げ'], こ: ['ご'],
      さ: ['ざ'], し: ['じ'], す: ['ず'], せ: ['ぜ'], そ: ['ぞ'],
      た: ['だ'], ち: ['ぢ'], つ: ['づ'], て: ['で'], と: ['ど'],
      は: ['ば', 'ぱ'], ひ: ['び', 'ぴ'], ふ: ['ぶ', 'ぷ'], へ: ['べ', 'ぺ'], ほ: ['ぼ', 'ぽ'],
      カ: ['ガ'], キ: ['ギ'], ク: ['グ'], ケ: ['ゲ'], コ: ['ゴ'],
      サ: ['ザ'], シ: ['ジ'], ス: ['ズ'], セ: ['ゼ'], ソ: ['ゾ'],
      タ: ['ダ'], チ: ['ヂ'], ツ: ['ヅ'], テ: ['デ'], ト: ['ド'],
      ハ: ['バ', 'パ'], ヒ: ['ビ', 'ピ'], フ: ['ブ', 'プ'], ヘ: ['ベ', 'ペ'], ホ: ['ボ', 'ポ'],
    };
    const kataToHira = (str: string) =>
      str.replace(/[\u30a1-\u30f6]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60));
    for (const tok of [...onTokens, ...kunTokens]) {
      const hira = kataToHira(tok);
      const first = hira[0];
      const voicedHeads = VOICED_PAIRS[first];
      if (voicedHeads && hira.length >= 1) {
        for (const vh of voicedHeads) {
          const voicedTok = vh + hira.slice(1);
          if (cleanReading.endsWith(voicedTok) || cleanReading.includes(voicedTok)) {
            hasRendaku = true;
            break;
          }
        }
      }
      if (hasRendaku) break;
    }
  }

  return { isJukujikun, hasRendaku, okuriganaSplit };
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
    case '肉':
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

// Build map of all curriculum appearances (L01-L102) per Kanji char
const APPEARANCES_BY_CHAR = new Map<string, KanjiLessonAppearance[]>();
for (const entry of SEARCH_KANJI_ENTRIES) {
  const ch = entry.sourceId;
  if (!ch) continue;
  const list = APPEARANCES_BY_CHAR.get(ch) ?? [];
  if (!list.some((a) => a.lesson === entry.lesson)) {
    list.push({ lesson: entry.lesson, jlpt: entry.jlpt });
  }
  APPEARANCES_BY_CHAR.set(ch, list);
}

interface JoyoMasterMetaPatch {
  g?: number;
  f?: number;
  rp?: HenTsukuriPosition;
  c?: { g: string; orig?: string; pos?: string; rad?: string }[];
}

interface JoyoMasterExtendedRow {
  c: string;
  jlpt: JlptLevel;
  s: number;
  r: string;
  rn: number;
  on: string;
  kun: string;
  en: string;
  vi: string;
  hv: string;
  vp: JoyoVocabPackId;
  kyu?: string;
}

const JOYO_MASTER = joyoMasterRaw as {
  version: string;
  totalJoyo: number;
  extendedCount: number;
  metaPatches: Record<string, JoyoMasterMetaPatch>;
  extendedEntries: JoyoMasterExtendedRow[];
};

const CURRICULUM_HV_FALLBACK: Record<string, string> = {
  '会': 'HỘI',
  '店': 'ĐIẾM',
  '時': 'THỜI',
  '行': 'HÀNH',
  '駅': 'DỊCH',
  '食': 'THỰC',
  '勝': 'THẮNG',
  '付': 'PHÓ',
  '伺': 'TỨ',
};

let cachedBaseCatalog: UnifiedKanjiEntry[] | null = null;
let cachedBaseCharMap: Map<string, UnifiedKanjiEntry> | null = null;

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
    const radFam = KANGXI_BY_KEY.get(radicalNormalized);
    const phoneticFamily = PHONETIC_FAMILIES.find((f) => f.chars.includes(ch));
    const confusables = CONFUSABLE_GROUPS.filter((g) => g.chars.includes(ch));
    const balance = deriveBalanceTip(ch, radicalNormalized, core);
    const parsedVi = parseVietnameseKanjiMeaning(core?.meaningVi ?? entry.meaningVi);
    const shortEn = (core?.meaning ?? entry.meaningEn).split(/[\/,;]/)[0]?.trim() || entry.meaningEn;
    const appearances = APPEARANCES_BY_CHAR.get(ch) ?? [{ lesson: entry.lesson, jlpt: entry.jlpt }];
    const officialJlpt = OFFICIAL_JLPT_OVERRIDES[ch] ?? entry.jlpt;
    const structNote = STRUCTURAL_NOTES[ch];
    const patch = JOYO_MASTER.metaPatches[ch];

    byChar.set(ch, {
      char: ch,
      lesson: entry.lesson,
      appearances,
      jlpt: entry.jlpt,
      officialJlpt,
      strokes: core?.strokes ?? strokes,
      radical: core ? `${core.radical} (${core.radicalMeaning})` : radical,
      radicalNormalized,
      radicalLabelEn: radFam?.labelEn ?? (core?.radicalMeaning || radical || 'Radical'),
      radicalLabelVi: radFam?.labelVi ?? (core?.radicalMeaningVi || radical || 'Bộ thủ'),
      radicalNumber: core?.radicalNumber ?? radFam?.number,
      radicalStrokes: radFam?.strokes,
      radicalPrimaryPosition: patch?.rp ?? radFam?.primaryPosition,
      radicalPosition: patch?.rp ?? radFam?.primaryPosition,
      grade: patch?.g,
      frequency: patch?.f,
      kvgComponents: patch?.c,
      meaningEn: core?.meaning ?? entry.meaningEn,
      meaningVi: parsedVi.normalizedVi,
      shortMeaningVi: parsedVi.shortMeaningVi,
      shortMeaningEn: shortEn,
      hanViet: parsedVi.hanViet || CURRICULUM_HV_FALLBACK[ch] || '',
      onyomi: core?.onyomi.kana ?? onyomi,
      kunyomi: core?.kunyomi.kana ?? kunyomi,
      mnemonicEn: core?.mnemonicBody ?? `${entry.meaningEn} — taught in Lesson ${entry.lesson}.`,
      mnemonicVi: core?.mnemonicBodyVi ?? `${parsedVi.normalizedVi} — thuộc Bài ${entry.lesson}.`,
      structuralNoteVi: structNote?.vi,
      structuralNoteEn: structNote?.en,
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
      vocabLinks: [],
      coreItem: core,
      kyujitai: KYUJITAI_MAP[ch],
      ancientSvg: CORE_ANCIENT_SVGS[ch],
      phoneticFamily,
      balanceTipVi: balance.vi,
      balanceTipEn: balance.en,
      confusables,
      isHydratedFromLesson: Boolean(core),
      sourceTier: 'curriculum',
    });
  }

  // Ensure all 6 core showcase Kanji exist
  for (const core of KANJI_ITEMS) {
    if (!byChar.has(core.char)) {
      const radicalNormalized = normalizeRadicalKey(core.radical);
      const radFam = KANGXI_BY_KEY.get(radicalNormalized);
      const balance = deriveBalanceTip(core.char, radicalNormalized, core);
      const parsedVi = parseVietnameseKanjiMeaning(core.meaningVi ?? core.meaning);
      const shortEn = core.meaning.split(/[\/,;]/)[0]?.trim() || core.meaning;
      const structNote = STRUCTURAL_NOTES[core.char];
      const patch = JOYO_MASTER.metaPatches[core.char];
      byChar.set(core.char, {
        char: core.char,
        lesson: 4,
        appearances: [{ lesson: 4, jlpt: core.jlpt }],
        jlpt: core.jlpt,
        officialJlpt: OFFICIAL_JLPT_OVERRIDES[core.char] ?? core.jlpt,
        strokes: core.strokes,
        radical: `${core.radical} (${core.radicalMeaning})`,
        radicalNormalized,
        radicalLabelEn: radFam?.labelEn ?? core.radicalMeaning,
        radicalLabelVi: radFam?.labelVi ?? (core.radicalMeaningVi ?? core.radicalMeaning),
        radicalNumber: core.radicalNumber,
        radicalStrokes: radFam?.strokes,
        radicalPrimaryPosition: patch?.rp ?? radFam?.primaryPosition,
        radicalPosition: patch?.rp ?? radFam?.primaryPosition,
        grade: patch?.g,
        frequency: patch?.f,
        kvgComponents: patch?.c,
        meaningEn: core.meaning,
        meaningVi: parsedVi.normalizedVi,
        shortMeaningVi: parsedVi.shortMeaningVi,
        shortMeaningEn: shortEn,
        hanViet: parsedVi.hanViet,
        onyomi: core.onyomi.kana,
        kunyomi: core.kunyomi.kana,
        mnemonicEn: core.mnemonicBody,
        mnemonicVi: core.mnemonicBodyVi ?? core.mnemonicBody,
        structuralNoteVi: structNote?.vi,
        structuralNoteEn: structNote?.en,
        compounds: core.compounds.map((c) => ({
          word: c.word,
          reading: c.reading,
          romaji: c.romaji,
          meaningEn: c.meaning,
          meaningVi: c.meaningVi ?? c.meaning,
          breakdownEn: c.breakdown,
          breakdownVi: c.breakdownVi,
        })),
        vocabLinks: [],
        coreItem: core,
        kyujitai: KYUJITAI_MAP[core.char],
        ancientSvg: CORE_ANCIENT_SVGS[core.char],
        phoneticFamily: PHONETIC_FAMILIES.find((f) => f.chars.includes(core.char)),
        balanceTipVi: balance.vi,
        balanceTipEn: balance.en,
        confusables: CONFUSABLE_GROUPS.filter((g) => g.chars.includes(core.char)),
        isHydratedFromLesson: true,
        sourceTier: 'curriculum',
      });
    }
  }

  // Merge all 41 extended confusable twin Kanji (covered by lib/kanjivg-extended.json)
  for (const ext of EXTENDED_CONFUSABLE_ENTRIES) {
    if (byChar.has(ext.char)) continue;
    const radicalNormalized = normalizeRadicalKey(ext.radical);
    const radFam = KANGXI_BY_KEY.get(radicalNormalized);
    const balance = deriveBalanceTip(ext.char, radicalNormalized);
    const parsedVi = parseVietnameseKanjiMeaning(ext.meaningVi);
    const shortEn = ext.meaningEn.split(/[\/,;]/)[0]?.trim() || ext.meaningEn;
    const structNote = STRUCTURAL_NOTES[ext.char];
    const patch = JOYO_MASTER.metaPatches[ext.char];
    byChar.set(ext.char, {
      char: ext.char,
      lesson: 0,
      appearances: [],
      jlpt: ext.officialJlpt,
      officialJlpt: ext.officialJlpt,
      strokes: ext.strokes,
      radical: ext.radical,
      radicalNormalized,
      radicalLabelEn: radFam?.labelEn ?? ext.radical,
      radicalLabelVi: radFam?.labelVi ?? ext.radical,
      radicalNumber: radFam?.number,
      radicalStrokes: radFam?.strokes,
      radicalPrimaryPosition: patch?.rp ?? radFam?.primaryPosition,
      radicalPosition: patch?.rp ?? radFam?.primaryPosition,
      grade: patch?.g,
      frequency: patch?.f,
      kvgComponents: patch?.c,
      meaningEn: ext.meaningEn,
      meaningVi: parsedVi.normalizedVi,
      shortMeaningVi: parsedVi.shortMeaningVi,
      shortMeaningEn: shortEn,
      hanViet: parsedVi.hanViet || CURRICULUM_HV_FALLBACK[ext.char] || '',
      onyomi: ext.onyomi,
      kunyomi: ext.kunyomi,
      mnemonicEn: ext.mnemonicEn,
      mnemonicVi: ext.mnemonicVi,
      structuralNoteVi: structNote?.vi,
      structuralNoteEn: structNote?.en,
      compounds: ext.compounds,
      vocabLinks: [],
      kyujitai: KYUJITAI_MAP[ext.char],
      phoneticFamily: PHONETIC_FAMILIES.find((f) => f.chars.includes(ext.char)),
      balanceTipVi: balance.vi,
      balanceTipEn: balance.en,
      confusables: CONFUSABLE_GROUPS.filter((g) => g.chars.includes(ext.char)),
      isHydratedFromLesson: true,
      isExtendedConfusable: true,
      sourceTier: 'curriculum',
    });
  }

  // Merge remaining ~1,525 Master Jōyō Kanji to complete full 2,136 Jōyō coverage
  for (const ext of JOYO_MASTER.extendedEntries) {
    if (byChar.has(ext.c)) continue;
    const radicalNormalized = normalizeRadicalKey(ext.r) || ext.r;
    const radFam = KANGXI_BY_KEY.get(radicalNormalized);
    const balance = deriveBalanceTip(ext.c, radicalNormalized);
    const parsedVi = parseVietnameseKanjiMeaning(ext.vi);
    const shortEn = ext.en.split(/[\/,;]/)[0]?.trim() || ext.en;
    const structNote = STRUCTURAL_NOTES[ext.c];
    const patch = JOYO_MASTER.metaPatches[ext.c];
    const gradeLabelVi = patch?.g
      ? ` · Lớp ${patch.g === 8 ? 'THCS' : patch.g}`
      : '';
    const gradeLabelEn =
      patch?.g ? ` · Grade ${patch.g === 8 ? 'S' : patch.g}` : '';
    const freqLabel = patch?.f ? ` · #${patch.f}` : '';

    byChar.set(ext.c, {
      char: ext.c,
      lesson: 0,
      appearances: [],
      jlpt: ext.jlpt,
      officialJlpt: ext.jlpt,
      strokes: ext.s,
      radical: radFam ? `${radFam.key} (${radFam.hanViet})` : ext.r,
      radicalNormalized,
      radicalLabelEn: radFam?.labelEn ?? ext.r,
      radicalLabelVi: radFam?.labelVi ?? ext.r,
      radicalNumber: ext.rn ?? radFam?.number,
      radicalStrokes: radFam?.strokes,
      radicalPrimaryPosition: patch?.rp ?? radFam?.primaryPosition,
      radicalPosition: patch?.rp ?? radFam?.primaryPosition,
      grade: patch?.g,
      frequency: patch?.f,
      kvgComponents: patch?.c,
      meaningEn: ext.en,
      meaningVi: parsedVi.normalizedVi || ext.vi,
      shortMeaningVi: parsedVi.shortMeaningVi || ext.vi,
      shortMeaningEn: shortEn,
      hanViet: ext.hv || parsedVi.hanViet,
      onyomi: ext.on,
      kunyomi: ext.kun,
      mnemonicEn: `Jōyō ${ext.jlpt}${gradeLabelEn}${freqLabel} (${radFam?.labelEn ?? ext.r}): ${ext.en}.`,
      mnemonicVi: `Jōyō ${ext.jlpt}${gradeLabelVi}${freqLabel} (Bộ ${radFam?.labelVi ?? ext.r}): ${parsedVi.normalizedVi || ext.vi}.`,
      structuralNoteVi: structNote?.vi,
      structuralNoteEn: structNote?.en,
      compounds: [],
      vocabLinks: [],
      kyujitai: ext.kyu ?? KYUJITAI_MAP[ext.c],
      phoneticFamily: PHONETIC_FAMILIES.find((f) => f.chars.includes(ext.c)),
      balanceTipVi: balance.vi,
      balanceTipEn: balance.en,
      confusables: CONFUSABLE_GROUPS.filter((g) => g.chars.includes(ext.c)),
      isHydratedFromLesson: true,
      sourceTier: 'joyo_extended',
      vocabPackId: ext.vp,
    });
  }

  cachedBaseCharMap = byChar;
  cachedBaseCatalog = Array.from(byChar.values());
  return cachedBaseCatalog;
}

export function buildMergedKanjiCatalog(
  hydratedPacks: MinnaLessonPack[] = [],
  joyoVocabVersion: number = 0
): UnifiedKanjiEntry[] {
  const base = buildBaseKanjiCatalog();
  if (hydratedPacks.length === 0 && joyoVocabVersion === 0 && getJoyoVocabVersion() === 0) {
    return base;
  }
  const minnaMap = new Map<string, MinnaKanjiEntry>();
  const vocabByKanjiChar = new Map<string, MinnaVocabEntry[]>();

  for (const pack of hydratedPacks) {
    for (const k of pack.kanji) {
      if (!minnaMap.has(k.char)) {
        minnaMap.set(k.char, k);
      }
    }
    for (const v of pack.vocab) {
      const chars = v.word.match(KANJI_REGEX);
      if (!chars) continue;
      const seenInWord = new Set<string>();
      for (const ch of chars) {
        if (seenInWord.has(ch)) continue;
        seenInWord.add(ch);
        const list = vocabByKanjiChar.get(ch) ?? [];
        if (!list.some((x) => x.word === v.word)) {
          list.push(v);
          vocabByKanjiChar.set(ch, list);
        }
      }
    }
  }

  return base.map((item) => {
    const mk = minnaMap.get(item.char);
    const matchingVocab = vocabByKanjiChar.get(item.char) ?? [];
    const lazyJoyoCompounds = getCachedJoyoCompounds(item.char);

    const baseCompounds = mk
      ? item.coreItem && item.coreItem.compounds.length > 0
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
          }))
      : item.compounds;

    const mergedCompounds =
      baseCompounds.length > 0
        ? baseCompounds
        : lazyJoyoCompounds.map((jc) => ({
            word: jc.word,
            reading: jc.reading,
            romaji: jc.romaji,
            meaningEn: jc.meaningEn,
            meaningVi: jc.meaningVi,
          }));

    const existingCompoundWords = new Set(mergedCompounds.map((c) => c.word));
    const vocabLinks: KanjiVocabLink[] = matchingVocab
      .filter((v) => !existingCompoundWords.has(v.word) || Boolean(v.pitchType))
      .slice(0, 12)
      .map((v) => {
        const traits = analyzeCompoundReadingTraits(v.word, v.reading, item);
        return {
          word: v.word,
          reading: v.reading,
          romaji: v.romaji,
          meaningEn: v.meaningEn,
          meaningVi: v.meaningVi,
          pitchType: v.pitchType,
          pos: v.pos,
          lesson: v.lesson,
          isJukujikun: traits.isJukujikun,
          hasRendaku: traits.hasRendaku,
          okuriganaSplit: traits.okuriganaSplit,
        };
      });

    if (!mk && vocabLinks.length === 0 && mergedCompounds === item.compounds) {
      return item;
    }

    return {
      ...item,
      radical: item.coreItem ? item.radical : mk?.radical ?? item.radical,
      radicalLabelVi: item.coreItem
        ? item.radicalLabelVi
        : mk?.radicalVi || item.radicalLabelVi,
      onyomi: item.coreItem ? item.onyomi : mk?.onyomi || item.onyomi,
      kunyomi: item.coreItem ? item.kunyomi : mk?.kunyomi || item.kunyomi,
      mnemonicEn: item.coreItem ? item.mnemonicEn : mk?.mnemonic || item.mnemonicEn,
      mnemonicVi: item.coreItem
        ? item.mnemonicVi
        : mk?.mnemonicVi || mk?.mnemonic || item.mnemonicVi,
      compounds: mergedCompounds,
      vocabLinks,
      isHydratedFromLesson: Boolean(mk) || item.isHydratedFromLesson,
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

export interface KanjiConfusablePeer {
  char: string;
  entry?: UnifiedKanjiEntry;
  meaningVi: string;
  meaningEn: string;
  shortMeaningVi: string;
  shortMeaningEn: string;
  tipVi: string;
  tipEn: string;
}

export interface KanjiAntonymPeer {
  entry: UnifiedKanjiEntry;
  noteVi: string;
  noteEn: string;
}

export interface KanjiComponentPeer {
  entry: UnifiedKanjiEntry;
  sharedComponents: KanjiComponentNode[];
}

export interface KanjiDecompositionBranch {
  component: KanjiComponentNode;
  peers: UnifiedKanjiEntry[];
}

export type MindmapRelationKind =
  | 'confusable'
  | 'antonym'
  | 'phonetic'
  | 'compound'
  | 'component'
  | 'radical';

export interface KanjiMindmapNodeDetail {
  char: string;
  entry?: UnifiedKanjiEntry;
  kinds: MindmapRelationKind[];
  primaryKind: MindmapRelationKind;
  compounds: KanjiCompoundBridge[];
  confusableTipsVi: string[];
  confusableTipsEn: string[];
  antonymNotesVi: string[];
  antonymNotesEn: string[];
  sharedComponents: KanjiComponentNode[];
}

export interface KanjiMindmapData {
  center: UnifiedKanjiEntry;
  radicalPeers: UnifiedKanjiEntry[];
  phoneticPeers: UnifiedKanjiEntry[];
  compoundBridges: {
    partner: UnifiedKanjiEntry;
    compounds: KanjiCompoundBridge[];
  }[];
  confusablePeers: KanjiConfusablePeer[];
  antonymPeers: KanjiAntonymPeer[];
  componentPeers: KanjiComponentPeer[];
  centerComponents: KanjiComponentNode[];
  decompositionTree: KanjiDecompositionBranch[];
  relationsByChar: Record<string, KanjiMindmapNodeDetail>;
}

const KANJI_REGEX = /[\u4e00-\u9faf]/g;
const MINDMAP_JLPT_RANK: Record<JlptLevel, number> = { N5: 1, N4: 2, N3: 3, N2: 4, N1: 5 };
const RELATION_PRIORITY: MindmapRelationKind[] = [
  'confusable',
  'antonym',
  'phonetic',
  'compound',
  'component',
  'radical',
];
const COMPONENT_CACHE = new WeakMap<UnifiedKanjiEntry, KanjiComponentNode[]>();

export function resolveKanjiMeaningSnippet(
  ch: string
): { vi: string; en: string } | undefined {
  if (!cachedBaseCharMap) {
    buildBaseKanjiCatalog();
  }
  const hit = cachedBaseCharMap?.get(ch);
  if (!hit) return undefined;
  return {
    vi: hit.shortMeaningVi || hit.meaningVi,
    en: hit.shortMeaningEn || hit.meaningEn,
  };
}

function getCachedComponents(entry: UnifiedKanjiEntry): KanjiComponentNode[] {
  const cached = COMPONENT_CACHE.get(entry);
  if (cached) return cached;
  const comps = extractKanjiComponents(
    entry,
    STRUCTURAL_NOTES[entry.char],
    resolveKanjiMeaningSnippet
  );
  COMPONENT_CACHE.set(entry, comps);
  return comps;
}

function compareMindmapPeers(center: UnifiedKanjiEntry) {
  const cRank = MINDMAP_JLPT_RANK[center.officialJlpt];
  return (a: UnifiedKanjiEntry, b: UnifiedKanjiEntry) => {
    const diffA = Math.abs(MINDMAP_JLPT_RANK[a.officialJlpt] - cRank);
    const diffB = Math.abs(MINDMAP_JLPT_RANK[b.officialJlpt] - cRank);
    if (diffA !== diffB) return diffA - diffB;
    const rankA = MINDMAP_JLPT_RANK[a.officialJlpt];
    const rankB = MINDMAP_JLPT_RANK[b.officialJlpt];
    if (rankA !== rankB) return rankA - rankB;
    const lA = a.lesson >= 1 ? a.lesson : 999;
    const lB = b.lesson >= 1 ? b.lesson : 999;
    return lA - lB;
  };
}

export function buildKanjiMindmapForChar(
  targetChar: string,
  catalog: UnifiedKanjiEntry[]
): KanjiMindmapData | null {
  const byChar = new Map(catalog.map((c) => [c.char, c]));
  const center = byChar.get(targetChar) ?? catalog[0];
  if (!center) return null;

  const peerComparator = compareMindmapPeers(center);

  // 1. Shared radical peers (full list sorted by JLPT & lesson proximity)
  const radicalPeers = catalog
    .filter(
      (c) => c.char !== center.char && c.radicalNormalized === center.radicalNormalized
    )
    .sort(peerComparator);

  // 2. Phonetic series peers (full list sorted by JLPT & lesson proximity)
  const phoneticChars = new Set<string>(center.phoneticFamily?.chars ?? []);
  const phoneticPeers = catalog
    .filter((c) => c.char !== center.char && phoneticChars.has(c.char))
    .sort(peerComparator);

  // 3. Compound bridges: search compounds & vocabLinks across catalog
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

  for (const comp of [...center.compounds, ...center.vocabLinks]) {
    const matches = comp.word.match(KANJI_REGEX) ?? [];
    for (const m of matches) {
      addBridge(m, comp.word, comp.reading, comp.romaji, comp.meaningEn, comp.meaningVi);
    }
  }

  for (const other of catalog) {
    if (other.char === center.char) continue;
    for (const comp of [...other.compounds, ...other.vocabLinks]) {
      if (comp.word.includes(center.char)) {
        const matches = comp.word.match(KANJI_REGEX) ?? [];
        for (const m of matches) {
          addBridge(m, comp.word, comp.reading, comp.romaji, comp.meaningEn, comp.meaningVi);
        }
      }
    }
  }

  const compoundBridges = Array.from(bridgeMap.entries())
    .map(([pChar, compounds]) => {
      const sortedCompounds = [...compounds].sort((a, b) => a.word.length - b.word.length);
      return {
        partner: byChar.get(pChar)!,
        compounds: sortedCompounds,
      };
    })
    .filter((x) => Boolean(x.partner))
    .sort((a, b) => {
      const lenDiff = (a.compounds[0]?.word.length ?? 9) - (b.compounds[0]?.word.length ?? 9);
      if (lenDiff !== 0) return lenDiff;
      const countDiff = b.compounds.length - a.compounds.length;
      if (countDiff !== 0) return countDiff;
      return peerComparator(a.partner, b.partner);
    });

  // 4. Confusable peers
  const confusablePeers: KanjiConfusablePeer[] = [];
  const seenConf = new Set<string>();
  for (const grp of center.confusables) {
    for (const ch of grp.chars) {
      if (ch !== center.char && !seenConf.has(ch)) {
        const found = byChar.get(ch);
        if (found) {
          seenConf.add(ch);
          confusablePeers.push({
            char: ch,
            entry: found,
            meaningVi: found.meaningVi,
            meaningEn: found.meaningEn,
            shortMeaningVi: found.shortMeaningVi,
            shortMeaningEn: found.shortMeaningEn,
            tipVi: grp.tipVi,
            tipEn: grp.tipEn,
          });
        }
      }
    }
  }

  // 5. Antonym pairs within active pool
  const antonymDefs = getAntonymsForChar(center.char);
  const antonymPeers: KanjiAntonymPeer[] = [];
  for (const def of antonymDefs) {
    const found = byChar.get(def.char);
    if (found && found.char !== center.char) {
      antonymPeers.push({
        entry: found,
        noteVi: def.noteVi,
        noteEn: def.noteEn,
      });
    }
  }
  antonymPeers.sort((a, b) => peerComparator(a.entry, b.entry));

  // 6. Component decomposition tree & cross-radical shared component peers
  const centerComponents = getCachedComponents(center);
  const centerCompKeys = new Set(centerComponents.map((c) => c.normalizedKey));
  const peersByCompKey = new Map<string, UnifiedKanjiEntry[]>();
  for (const key of centerCompKeys) {
    peersByCompKey.set(key, []);
  }

  const compPeerMap = new Map<
    string,
    { entry: UnifiedKanjiEntry; shared: KanjiComponentNode[] }
  >();

  for (const other of catalog) {
    if (other.char === center.char) continue;
    const otherComps = getCachedComponents(other);
    const sharedForThisPeer: KanjiComponentNode[] = [];

    for (const cNode of centerComponents) {
      if (otherComps.some((oc) => oc.normalizedKey === cNode.normalizedKey)) {
        peersByCompKey.get(cNode.normalizedKey)?.push(other);
        sharedForThisPeer.push(cNode);
      }
    }

    if (sharedForThisPeer.length > 0) {
      const hasDistinctComponentSignal = sharedForThisPeer.some(
        (sc) =>
          sc.normalizedKey !== center.radicalNormalized ||
          other.radicalNormalized !== center.radicalNormalized
      );
      if (hasDistinctComponentSignal) {
        compPeerMap.set(other.char, {
          entry: other,
          shared: sharedForThisPeer,
        });
      }
    }
  }

  const decompositionTree: KanjiDecompositionBranch[] = centerComponents.map(
    (component) => ({
      component,
      peers: (peersByCompKey.get(component.normalizedKey) ?? []).sort(
        peerComparator
      ),
    })
  );

  const componentPeers: KanjiComponentPeer[] = Array.from(compPeerMap.values())
    .map((v) => ({ entry: v.entry, sharedComponents: v.shared }))
    .sort((a, b) => {
      const sharedDiff = b.sharedComponents.length - a.sharedComponents.length;
      if (sharedDiff !== 0) return sharedDiff;
      return peerComparator(a.entry, b.entry);
    });

  // 7. Deduplicated multi-relation index per neighbor char
  const relationsByChar: Record<string, KanjiMindmapNodeDetail> = {};
  const ensureNodeDetail = (char: string, entry?: UnifiedKanjiEntry): KanjiMindmapNodeDetail => {
    if (!relationsByChar[char]) {
      relationsByChar[char] = {
        char,
        entry: entry ?? byChar.get(char),
        kinds: [],
        primaryKind: 'radical',
        compounds: [],
        confusableTipsVi: [],
        confusableTipsEn: [],
        antonymNotesVi: [],
        antonymNotesEn: [],
        sharedComponents: [],
      };
    } else if (entry && !relationsByChar[char].entry) {
      relationsByChar[char].entry = entry;
    }
    return relationsByChar[char];
  };

  for (const cp of confusablePeers) {
    const det = ensureNodeDetail(cp.char, cp.entry);
    if (!det.kinds.includes('confusable')) det.kinds.push('confusable');
    if (cp.tipVi && !det.confusableTipsVi.includes(cp.tipVi)) det.confusableTipsVi.push(cp.tipVi);
    if (cp.tipEn && !det.confusableTipsEn.includes(cp.tipEn)) det.confusableTipsEn.push(cp.tipEn);
  }

  for (const ant of antonymPeers) {
    const det = ensureNodeDetail(ant.entry.char, ant.entry);
    if (!det.kinds.includes('antonym')) det.kinds.push('antonym');
    if (ant.noteVi && !det.antonymNotesVi.includes(ant.noteVi)) det.antonymNotesVi.push(ant.noteVi);
    if (ant.noteEn && !det.antonymNotesEn.includes(ant.noteEn)) det.antonymNotesEn.push(ant.noteEn);
  }

  for (const peer of phoneticPeers) {
    const det = ensureNodeDetail(peer.char, peer);
    if (!det.kinds.includes('phonetic')) det.kinds.push('phonetic');
  }

  for (const bridge of compoundBridges) {
    const det = ensureNodeDetail(bridge.partner.char, bridge.partner);
    if (!det.kinds.includes('compound')) det.kinds.push('compound');
    det.compounds = bridge.compounds;
  }

  for (const cpPeer of componentPeers) {
    const det = ensureNodeDetail(cpPeer.entry.char, cpPeer.entry);
    if (!det.kinds.includes('component')) det.kinds.push('component');
    det.sharedComponents = cpPeer.sharedComponents;
  }

  for (const peer of radicalPeers) {
    const det = ensureNodeDetail(peer.char, peer);
    if (!det.kinds.includes('radical')) det.kinds.push('radical');
  }

  for (const det of Object.values(relationsByChar)) {
    det.kinds.sort(
      (a, b) => RELATION_PRIORITY.indexOf(a) - RELATION_PRIORITY.indexOf(b)
    );
    det.primaryKind = det.kinds[0] ?? 'radical';
  }

  return {
    center,
    radicalPeers,
    phoneticPeers,
    compoundBridges,
    confusablePeers,
    antonymPeers,
    componentPeers,
    centerComponents,
    decompositionTree,
    relationsByChar,
  };
}
