export type HenTsukuriPosition =
  | 'hen'
  | 'tsukuri'
  | 'kanmuri'
  | 'ashi'
  | 'tare'
  | 'nyou'
  | 'kamae'
  | 'independent';

export interface VariantPlacement {
  form: string;
  position: HenTsukuriPosition;
  noteVi: string;
  noteEn: string;
}

export interface KangxiRadicalMeta {
  key: string;
  glyph: string;
  number: number;
  strokes: number;
  hanViet: string;
  labelVi: string;
  labelEn: string;
  meaningVi: string;
  meaningEn: string;
  mnemonicVi: string;
  mnemonicEn: string;
  variants: string[];
  primaryPosition: HenTsukuriPosition;
  positions: HenTsukuriPosition[];
  variantPlacements?: VariantPlacement[];
}

export interface HenTsukuriCategoryMeta {
  id: HenTsukuriPosition;
  kanji: string;
  romaji: string;
  labelVi: string;
  labelEn: string;
  descVi: string;
  descEn: string;
}

export const HEN_TSUKURI_META: HenTsukuriCategoryMeta[] = [
  {
    id: 'hen',
    kanji: '偏',
    romaji: 'Hen',
    labelVi: 'Hen (偏 · Bên trái)',
    labelEn: 'Hen (偏 · Left)',
    descVi: 'Đứng phía bên trái chữ, thường mang gợi ý về ngữ nghĩa (như 亻, 氵, 扌, 木, 言).',
    descEn: 'Sits on the left side, usually supplying the semantic domain (e.g. 亻, 氵, 扌, 木).',
  },
  {
    id: 'tsukuri',
    kanji: '旁',
    romaji: 'Tsukuri',
    labelVi: 'Tsukuri (旁 · Bên phải)',
    labelEn: 'Tsukuri (旁 · Right)',
    descVi: 'Đứng phía bên phải chữ, hay mang tín hiệu âm On hoặc động tác (như 刂, 攵, 頁, 欠).',
    descEn: 'Sits on the right side, often carrying phonetic or action cues (e.g. 刂, 攵, 頁).',
  },
  {
    id: 'kanmuri',
    kanji: '冠',
    romaji: 'Kanmuri',
    labelVi: 'Kanmuri (冠 · Trên đầu)',
    labelEn: 'Kanmuri (冠 · Top)',
    descVi: 'Đội ở phía trên như chiếc mũ (như 艹, 宀, 竹, 雨, 穴).',
    descEn: 'Crowns the top of the character like a cap or roof (e.g. 艹, 宀, 竹, 雨).',
  },
  {
    id: 'ashi',
    kanji: '脚',
    romaji: 'Ashi',
    labelVi: 'Ashi (脚 · Dưới chân)',
    labelEn: 'Ashi (脚 · Bottom)',
    descVi: 'Làm chân đế ở phía dưới chữ (như 心, 灬, 皿, 貝, 儿).',
    descEn: 'Supports the bottom of the character like feet or a base (e.g. 心, 灬, 皿, 貝).',
  },
  {
    id: 'tare',
    kanji: '垂',
    romaji: 'Tare',
    labelVi: 'Tare (垂 · Mái che)',
    labelEn: 'Tare (垂 · Top-Left Hang)',
    descVi: 'Che phủ cạnh trên và cạnh trái như mái hiên hoặc vách núi (như 广, 疒, 尸, 厂).',
    descEn: 'Hangs over the top and left edges like eaves or a cliff (e.g. 广, 疒, 尸, 厂).',
  },
  {
    id: 'nyou',
    kanji: '繞',
    romaji: 'Nyou',
    labelVi: 'Nyou (繞 · Bao dưới-trái)',
    labelEn: 'Nyou (繞 · Bottom-Left Wrap)',
    descVi: 'Ôm dọc cạnh trái và trải dài dưới đáy chữ (như 辶, 廴, 走, 鬼).',
    descEn: 'Wraps along the left and stretches underneath the right part (e.g. 辶, 廴, 走).',
  },
  {
    id: 'kamae',
    kanji: '構',
    romaji: 'Kamae',
    labelVi: 'Kamae (構 · Bao khung)',
    labelEn: 'Kamae (構 · Enclosure)',
    descVi: 'Đóng khung 3 hoặc 4 mặt bao lấy phần lõi bên trong (như 囗, 門, 匚, 冂, 行).',
    descEn: 'Encloses the core on three or four sides like a frame or gate (e.g. 囗, 門, 匚, 冂).',
  },
  {
    id: 'independent',
    kanji: '独体',
    romaji: 'Dokutai',
    labelVi: 'Độc thể / Linh hoạt',
    labelEn: 'Standalone / Flexible',
    descVi: 'Bộ thủ thường tự đứng thành một chữ độc lập hoặc xuất hiện linh hoạt ở nhiều vị trí.',
    descEn: 'Radicals that frequently stand alone as whole Kanji or appear across multiple positions.',
  },
];

type CompactTuple = [
  number: number,
  key: string,
  strokes: number,
  hanViet: string,
  meaningVi: string,
  meaningEn: string,
  primaryPosition: HenTsukuriPosition,
  variants?: string[],
  positions?: HenTsukuriPosition[],
];

interface RichOverride {
  glyph?: string;
  mnemonicVi: string;
  mnemonicEn: string;
  variantPlacements?: VariantPlacement[];
}

const RICH_RADICAL_OVERRIDES: Record<string, RichOverride> = {
  人: {
    glyph: '人・亻',
    mnemonicVi: 'Hình dáng người đứng nghiêng hoặc bước đi. Khi làm bộ bên trái biến thành Nhân đứng (亻), biểu thị con người, nghề nghiệp, hành vi xã hội.',
    mnemonicEn: 'Depicts a standing human figure. Compresses into 亻 on the left (Hen) to mark people, roles, or human actions.',
    variantPlacements: [
      { form: '亻', position: 'hen', noteVi: 'Nhân đứng — luôn đứng bên trái (休, 作, 住)', noteEn: 'Left side (Hen) in human-action Kanji' },
      { form: '人', position: 'independent', noteVi: 'Dạng gốc — đứng độc lập hoặc giữ vai trò chính', noteEn: 'Standalone or full form' },
      { form: '𠆢', position: 'kanmuri', noteVi: 'Nhân nón — đội trên đầu như mái che (会, 今, 合)', noteEn: 'Top roof-like cap (Kanmuri)' },
    ],
  },
  水: {
    glyph: '水・氵',
    mnemonicVi: 'Dòng nước chảy xiết ở giữa hai bờ. Dạng biến thể 3 chấm thủy (氵) cực kỳ phổ biến ở bên trái, gắn với sông, biển, chất lỏng, tẩy rửa.',
    mnemonicEn: 'A flowing stream. Compresses into the 3-drop left radical 氵, marking liquids, rivers, seas, and washing.',
    variantPlacements: [
      { form: '氵', position: 'hen', noteVi: 'Chấm thủy — luôn đứng bên trái (海, 泳, 演, 消)', noteEn: '3 water drops on the left (Hen)' },
      { form: '水', position: 'independent', noteVi: 'Dạng gốc — đứng độc lập hoặc nằm dưới (氷, 泉)', noteEn: 'Standalone or bottom form' },
      { form: '氺', position: 'ashi', noteVi: 'Thủy đáy — đứng ở chân chữ (求, 泰)', noteEn: 'Bottom variant (Ashi)' },
    ],
  },
  心: {
    glyph: '心・忄',
    mnemonicVi: 'Quả tim và thế giới nội tâm. Dạng gốc 心 hay làm đế phía dưới (思, 忘, 感), còn dạng đứng 忄 nằm bên trái (忙, 情, 懐).',
    mnemonicEn: 'The heart and inner emotion. Base form 心 sits at the bottom (Ashi), while upright 忄 sits on the left (Hen).',
    variantPlacements: [
      { form: '忄', position: 'hen', noteVi: 'Tâm đứng — luôn đứng bên trái (情, 忙, 懐)', noteEn: 'Upright heart on the left (Hen)' },
      { form: '心', position: 'ashi', noteVi: 'Tâm đáy — nằm phía dưới (思, 感, 忘, 意)', noteEn: 'Full heart at the bottom (Ashi)' },
      { form: '⺗', position: 'ashi', noteVi: 'Tâm dưới thu gọn (慕, 恭)', noteEn: 'Compact bottom heart (Ashi)' },
    ],
  },
  手: {
    glyph: '手・扌',
    mnemonicVi: 'Bàn tay xòe năm ngón. Biến thể Tài gảy (扌) nằm bên trái đại diện cho hầu hết động tác cầm, nắm, đẩy, kéo, ném.',
    mnemonicEn: 'An open hand. Compresses into 扌 on the left (Hen) across nearly all hand-action verbs.',
    variantPlacements: [
      { form: '扌', position: 'hen', noteVi: 'Tài gảy — luôn đứng bên trái (持, 払, 押, 探)', noteEn: 'Left-side hand (Hen)' },
      { form: '手', position: 'ashi', noteVi: 'Dạng gốc — đứng độc lập hoặc làm đế dưới (手, 挙)', noteEn: 'Standalone or bottom (Ashi)' },
    ],
  },
  刀: {
    glyph: '刀・刂',
    mnemonicVi: 'Lưỡi dao sắc bén. Dạng gốc 刀 hay nằm dưới (切, 分), còn dạng Đao đứng (刂) nằm bên phải chỉ hành động cắt, tách, phán quyết.',
    mnemonicEn: 'A sharp blade. Base 刀 often sits below or standalone, while 刂 stands on the right (Tsukuri) for cutting or dividing.',
    variantPlacements: [
      { form: '刂', position: 'tsukuri', noteVi: 'Đao đứng — luôn đứng bên phải (利, 別, 割, 削)', noteEn: 'Standing blade on the right (Tsukuri)' },
      { form: '刀', position: 'ashi', noteVi: 'Dạng gốc — đứng độc lập hoặc dưới (分, 切)', noteEn: 'Standalone or bottom form' },
    ],
  },
  火: {
    glyph: '火・灬',
    mnemonicVi: 'Ngọn lửa bùng cháy. Đứng bên trái vẫn giữ dạng 火 (焼, 煙), còn khi làm đế dưới thường biến thành 4 chấm hỏa 灬 (熱, 無, 点, 黒).',
    mnemonicEn: 'Leaping flames. Keeps 火 on the left (Hen), and flattens into 4 fire dots 灬 at the bottom (Ashi).',
    variantPlacements: [
      { form: '火', position: 'hen', noteVi: 'Hỏa trái — nằm bên trái (焼, 煙, 灯)', noteEn: 'Left-side fire (Hen)' },
      { form: '灬', position: 'ashi', noteVi: 'Hỏa 4 chấm — nằm dưới đáy (熱, 点, 黒, 無)', noteEn: '4-dot flame base (Ashi)' },
    ],
  },
  言: {
    glyph: '言',
    mnemonicVi: 'Sóng âm phát ra từ miệng (口). Đứng bên trái hầu hết các chữ về ngôn ngữ, hội thoại, thuyết phục, ghi chép (語, 話, 読, 記).',
    mnemonicEn: 'Sound waves rising from a mouth (口). Anchors the left side of speech, reading, and record Kanji.',
    variantPlacements: [
      { form: '言', position: 'hen', noteVi: 'Ngôn trái — phổ biến nhất (語, 話, 訳, 証)', noteEn: 'Left side (Hen) in speech Kanji' },
      { form: '言', position: 'ashi', noteVi: 'Ngôn dưới — nằm đáy (警, 誓)', noteEn: 'Bottom position in select Kanji' },
    ],
  },
  木: {
    glyph: '木',
    mnemonicVi: 'Thân cây có cành vươn lên và rễ cắm đất. Gặp nhiều ở bên trái (vật liệu gỗ, tên cây: 校, 机, 林) hoặc dưới đáy (楽, 集).',
    mnemonicEn: 'A tree with trunk, branches, and roots. Appears on the left for wood/trees or at the bottom as a base.',
    variantPlacements: [
      { form: '木', position: 'hen', noteVi: 'Mộc trái — bên trái (校, 机, 桜, 構)', noteEn: 'Left side (Hen)' },
      { form: '木', position: 'ashi', noteVi: 'Mộc dưới — phần đế (集, 楽, 案)', noteEn: 'Bottom base (Ashi)' },
    ],
  },
  辶: {
    glyph: '辶・⻌',
    mnemonicVi: 'Bộ Quai xước (bước đi trên đường). Luôn ôm cạnh trái và kéo đuôi đỡ phía dưới; trong thứ tự viết nét Nhật, bộ này luôn viết SAU CÙNG.',
    mnemonicEn: 'Road & walking motion. Always wraps bottom-left (Nyou) and is always written LAST in Japanese stroke order.',
    variantPlacements: [
      { form: '辶', position: 'nyou', noteVi: 'Quai xước — bao góc dưới-trái, viết sau cùng (道, 週, 運, 進)', noteEn: 'Bottom-left Nyou wrap, written last' },
      { form: '⻌', position: 'nyou', noteVi: 'Biến thể 1 chấm in chuẩn JIS', noteEn: 'JIS single-dot printed variant' },
    ],
  },
  艹: {
    glyph: '艹・艸',
    mnemonicVi: 'Hai mầm cỏ mọc song song từ đất. Luôn đội trên đầu (Kanmuri), liên quan tới thực vật, hoa lá, thuốc men (花, 茶, 薬, 葉).',
    mnemonicEn: 'Twin sprouts rising from soil. Always crowns the top (Kanmuri) for plants, flowers, tea, and herbs.',
    variantPlacements: [
      { form: '艹', position: 'kanmuri', noteVi: 'Thảo đầu — luôn đội trên đầu (花, 茶, 薬, 若)', noteEn: 'Always sits on top (Kanmuri)' },
    ],
  },
  宀: {
    glyph: '宀',
    mnemonicVi: 'Mái nhà có ống khói/đỉnh nóc che chở bên dưới. Gắn với gia đình, phòng ốc, sự yên ổn (家, 安, 室, 定, 宿).',
    mnemonicEn: 'A house roof sheltering what lies beneath. Always tops Kanji for home, rooms, safety, and stability.',
    variantPlacements: [
      { form: '宀', position: 'kanmuri', noteVi: 'Miên đầu — luôn che trên đầu (家, 安, 定, 室)', noteEn: 'Always crowns the top (Kanmuri)' },
    ],
  },
  广: {
    glyph: '广',
    mnemonicVi: 'Mái hiên nghiêng vươn ra từ vách nhà. Luôn ở góc trên-trái (Tare), chỉ công trình, cửa hàng, không gian rộng (店, 広, 度, 庁).',
    mnemonicEn: 'Slanted building eaves. Hangs over top-left (Tare) for shops, halls, and wide spaces.',
    variantPlacements: [
      { form: '广', position: 'tare', noteVi: 'Nghiễm mái — che trên-trái (店, 広, 度, 庁)', noteEn: 'Top-left Tare shelter' },
    ],
  },
  疒: {
    glyph: '疒',
    mnemonicVi: 'Người tựa giường bệnh. Luôn che góc trên-trái (Tare), xuất hiện trong hầu hết chữ chỉ bệnh tật và triệu chứng (病, 痛, 症, 療).',
    mnemonicEn: 'A person leaning on a sickbed. Always hangs top-left (Tare) for illness, pain, and symptoms.',
    variantPlacements: [
      { form: '疒', position: 'tare', noteVi: 'Nạch mái — che trên-trái (病, 痛, 症, 療)', noteEn: 'Always top-left Tare' },
    ],
  },
  囗: {
    glyph: '囗',
    mnemonicVi: 'Bức tường thành bao kín bốn bề. Luôn đóng khung ngoài (Kamae), chỉ quốc gia, khu vực, vòng tròn, sự vây hãm (国, 園, 図, 囲, 困).',
    mnemonicEn: 'Walled perimeter enclosing the interior. Always forms a 4-sided Kamae enclosure; bottom closing stroke comes last.',
    variantPlacements: [
      { form: '囗', position: 'kamae', noteVi: 'Vi khung — bao quanh 4 mặt, đóng đáy sau cùng (国, 図, 困)', noteEn: '4-sided Kamae frame, closed last' },
    ],
  },
  門: {
    glyph: '門',
    mnemonicVi: 'Hai cánh cổng lớn đối xứng. Ôm từ trên xuống hai bên (Kamae) chỉ cửa ngõ, khoảng không, đóng mở (開, 閉, 間, 関, 聞).',
    mnemonicEn: 'Double courtyard gate. Encloses top and both sides (Kamae) for gates, intervals, opening, and closing.',
    variantPlacements: [
      { form: '門', position: 'kamae', noteVi: 'Môn khung — bao 3 mặt trên-trái-phải (開, 閉, 間, 閣)', noteEn: '3-sided Kamae gate enclosure' },
    ],
  },
  阝: {
    glyph: '阝',
    mnemonicVi: 'Cùng một nét 阝 nhưng mang 2 gốc khác nhau: đứng TRÁI (Hen) là Bộ Phụ (gò đất/bậc thang: 階, 院, 降); đứng PHẢI (Tsukuri) là Bộ Ấp (đô thị/vùng đất: 都, 郡, 部).',
    mnemonicEn: 'Shares one shape 阝 for two Kangxi radicals: on the LEFT (#170 Mound: 階, 院) vs on the RIGHT (#163 City/District: 都, 部).',
    variantPlacements: [
      { form: '阝 (trái)', position: 'hen', noteVi: 'Bộ Phụ #170 — gò đất/bậc (階, 院, 降, 陽)', noteEn: 'Left = Mound #170 (steps/slope)' },
      { form: '阝 (phải)', position: 'tsukuri', noteVi: 'Bộ Ấp #163 — thành ấp/vùng (都, 部, 郵)', noteEn: 'Right = City #163 (town/district)' },
    ],
  },
  礻: {
    glyph: '示・礻',
    mnemonicVi: 'Bàn thờ tế lễ trời đất. Biến thể Thị đứng (礻) nằm bên trái các chữ liên quan đến thần linh, lễ nghi, phúc lành, cấm kỵ (社, 福, 礼, 神).',
    mnemonicEn: 'Altar table for rituals. Compresses to 礻 on the left for shrines, blessings, ceremony, and reverence.',
    variantPlacements: [
      { form: '礻', position: 'hen', noteVi: 'Thị đứng — nằm bên trái (社, 福, 礼, 神)', noteEn: 'Left side (Hen) in ritual Kanji' },
      { form: '示', position: 'ashi', noteVi: 'Dạng gốc — đứng độc lập hoặc dưới đáy (示, 禁, 票)', noteEn: 'Standalone or bottom (Ashi)' },
    ],
  },
  衣: {
    glyph: '衣・衤',
    mnemonicVi: 'Áo choàng có cổ và vạt. Đứng bên trái hóa thành 衤 (2 chấm, khác với 礻 1 chấm) trong 補, 被; dạng gốc 衣 hay nằm dưới trong 製, 装, 袋.',
    mnemonicEn: 'A collared garment. Becomes 衤 (with 2 side strokes vs 1 in 礻) on the left (Hen), or sits at bottom/split in 製, 装.',
    variantPlacements: [
      { form: '衤', position: 'hen', noteVi: 'Y đứng — nằm bên trái, chú ý 2 nét phẩy (補, 被, 初)', noteEn: 'Left side (Hen) — note 2 dots vs 1 in 礻' },
      { form: '衣', position: 'ashi', noteVi: 'Dạng gốc — nằm dưới hoặc tách trên-dưới (製, 袋, 表)', noteEn: 'Bottom or split top-bottom form' },
    ],
  },
  食: {
    glyph: '食・飠',
    mnemonicVi: 'Nắp đậy trên bát ngũ cốc. Khi đứng bên trái thu gọn thành 飠 (飲, 飯, 館, 養 phần trên) gắn với ăn uống và nuôi dưỡng.',
    mnemonicEn: 'A covered bowl of grain. Compresses into 飠 on the left (Hen) for eating, drinking, and nourishment.',
    variantPlacements: [
      { form: '飠', position: 'hen', noteVi: 'Thực trái — đứng bên trái (飲, 飯, 館, 飼)', noteEn: 'Left-side food radical (Hen)' },
      { form: '食', position: 'ashi', noteVi: 'Dạng gốc — đứng độc lập hoặc đáy (食, 養)', noteEn: 'Standalone or bottom form' },
    ],
  },
  金: {
    glyph: '金・釒',
    mnemonicVi: 'Mỏ quặng ẩn trong lòng đất dưới mái che. Thường đứng bên trái chỉ kim loại, công cụ, tiền tệ (銀, 鉄, 銭, 鍵, 錬).',
    mnemonicEn: 'Ore nuggets buried in earth under shelter. Usually sits on the left (Hen) for metals, tools, and money.',
    variantPlacements: [
      { form: '金', position: 'hen', noteVi: 'Kim trái — bên trái (銀, 鉄, 鍵, 錬)', noteEn: 'Left side (Hen) for metals & money' },
      { form: '金', position: 'ashi', noteVi: 'Kim đáy — đứng độc lập hoặc dưới (金, 鑑)', noteEn: 'Standalone or bottom form' },
    ],
  },
  貝: {
    glyph: '貝',
    mnemonicVi: 'Vỏ sò từng dùng làm tiền tệ cổ đại. Nằm bên trái hoặc dưới đáy các chữ về mua bán, tài chính, giá trị (買, 売, 費, 貸, 財, 貨).',
    mnemonicEn: 'Cowrie shell used as ancient currency. Marks buying, selling, fees, wealth, and value.',
    variantPlacements: [
      { form: '貝', position: 'ashi', noteVi: 'Bối đáy — dưới đáy (買, 費, 貨, 貧)', noteEn: 'Bottom position (Ashi)' },
      { form: '貝', position: 'hen', noteVi: 'Bối trái — bên trái (財, 貯, 販, 貼)', noteEn: 'Left side (Hen)' },
    ],
  },
  攵: {
    glyph: '攵・攴',
    mnemonicVi: 'Bàn tay cầm que gõ nhẹ thúc đẩy hành động. Luôn nằm bên phải (Tsukuri) trong 教, 政, 改, 放, 敗, 数.',
    mnemonicEn: 'A hand holding a rod to tap or prompt action. Always stands on the right (Tsukuri) in action Kanji.',
    variantPlacements: [
      { form: '攵', position: 'tsukuri', noteVi: 'Phộc phải — luôn đứng bên phải (教, 改, 放, 数)', noteEn: 'Always right side (Tsukuri)' },
    ],
  },
  頁: {
    glyph: '頁',
    mnemonicVi: 'Cái đầu người (đầu + mắt + chân). Luôn đứng bên phải (Tsukuri) trong các chữ liên quan đến đầu mặt, đề mục, thứ tự (頭, 題, 顔, 順, 頼).',
    mnemonicEn: 'A human head. Always stands on the right (Tsukuri) for head, face, topics, and order.',
    variantPlacements: [
      { form: '頁', position: 'tsukuri', noteVi: 'Hiệt phải — luôn đứng bên phải (頭, 題, 順, 頼)', noteEn: 'Always right side (Tsukuri)' },
    ],
  },
  竹: {
    glyph: '竹・⺮',
    mnemonicVi: 'Hai khóm lá tre rủ xuống. Khi đội trên đầu biến thành ⺮ (Kanmuri), gắn với đồ dùng bằng tre, sách vở, tính toán (筆, 笑, 答, 箱, 算).',
    mnemonicEn: 'Two bamboo clusters. Compresses onto the top (Kanmuri) as ⺮ for bamboo tools, brushes, baskets, and counting.',
    variantPlacements: [
      { form: '⺮', position: 'kanmuri', noteVi: 'Trúc đầu — đội trên đầu (筆, 答, 策, 節)', noteEn: 'Top position (Kanmuri)' },
    ],
  },
  雨: {
    glyph: '雨',
    mnemonicVi: 'Hạt mưa rơi từ đám mây dưới bầu trời. Thường dẹt lại làm mũ trên đầu (Kanmuri) cho thời tiết, sấm chớp, tuyết rơi (電, 雪, 雲, 震, 露).',
    mnemonicEn: 'Raindrops falling beneath sky and clouds. Crowns the top (Kanmuri) for weather, lightning, and snow.',
    variantPlacements: [
      { form: '雨', position: 'kanmuri', noteVi: 'Vũ đầu — đội trên đầu (電, 雪, 震, 雲)', noteEn: 'Top weather crown (Kanmuri)' },
    ],
  },
  月: {
    glyph: '月',
    mnemonicVi: 'Vầng trăng khuyết (chỉ thời gian, tháng: 明, 期, 朝, 望) và cũng là biến thể phổ biến của Bộ Nhục 肉 (cơ thể người: 腕, 腹, 脳).',
    mnemonicEn: 'Crescent moon for time/months (明, 期), and also the standard compressed shape of Meat/Body #130 (腕, 脳).',
  },
  肉: {
    glyph: '肉・⺝',
    mnemonicVi: 'Thớ thịt và cơ quan cơ thể. Trong chữ ghép thường biến thành hình chữ 月 nằm bên trái (Nhục nguyệt: 脳, 腹, 腕, 臓).',
    mnemonicEn: 'Flesh and organs. Usually written identically to 月 on the left side of body-part Kanji (脳, 腹, 臓).',
  },
};

// All 214 Kangxi Radicals: [number, key, strokes, hanViet, meaningVi, meaningEn, primaryPosition, variants?, positions?]
const KANGXI_TUPLES: CompactTuple[] = [
  // 1 stroke (1–6)
  [1, '一', 1, 'Nhất', 'Số một, đường ngang', 'One / Horizontal', 'independent', ['一'], ['independent', 'kanmuri', 'ashi']],
  [2, '丨', 1, 'Cổn', 'Nét sổ thẳng đứng', 'Line / Vertical', 'independent'],
  [3, '丶', 1, 'Chủ', 'Điểm chấm, ngọn đèn', 'Dot', 'independent'],
  [4, '丿', 1, 'Phiệt', 'Nét phẩy chéo trái', 'Slash / Left sweep', 'independent'],
  [5, '乙', 1, 'Ất', 'Vị trí thứ hai, uốn lượn', 'Second / Hooked bend', 'nyou', ['乙', '乚', '乛'], ['nyou', 'ashi', 'independent']],
  [6, '亅', 1, 'Quyết', 'Nét sổ có móc', 'Hook', 'tsukuri', ['亅'], ['tsukuri', 'independent']],

  // 2 strokes (7–29)
  [7, '二', 2, 'Nhị', 'Số hai, trời và đất', 'Two', 'independent', ['二'], ['independent', 'ashi']],
  [8, '亠', 2, 'Đầu', 'Nắp đậy phía trên', 'Lid / Cover', 'kanmuri'],
  [9, '人', 2, 'Nhân', 'Con người', 'Person / Human', 'hen', ['人', '亻', '𠆢'], ['hen', 'kanmuri', 'independent']],
  [10, '儿', 2, 'Nhi', 'Đôi chân người, trẻ nhỏ', 'Legs / Child', 'ashi'],
  [11, '入', 2, 'Nhập', 'Đi vào bên trong', 'Enter', 'independent'],
  [12, '八', 2, 'Bát', 'Số tám, chia tách', 'Eight / Divide', 'ashi', ['八', '丷'], ['ashi', 'kanmuri', 'independent']],
  [13, '冂', 2, 'Quynh', 'Khung biên giới mở đáy', 'Wide / Border box', 'kamae'],
  [14, '冖', 2, 'Mịch', 'Khăn trùm che phủ', 'Cover', 'kanmuri'],
  [15, '冫', 2, 'Băng', 'Nước đá giá lạnh (2 chấm)', 'Ice', 'hen'],
  [16, '几', 2, 'Kỷ', 'Cái bàn thấp, ghế tựa', 'Small table', 'kamae', ['几'], ['kamae', 'tsukuri', 'independent']],
  [17, '凵', 2, 'Khảm', 'Hố há miệng, vật chứa', 'Open box / Pit', 'kamae', ['凵'], ['kamae', 'ashi']],
  [18, '刀', 2, 'Đao', 'Con dao, cắt tách', 'Knife / Blade', 'tsukuri', ['刀', '刂', '⺈'], ['tsukuri', 'ashi', 'independent']],
  [19, '力', 2, 'Lực', 'Sức mạnh, cơ bắp', 'Power / Strength', 'tsukuri', ['力'], ['tsukuri', 'ashi', 'independent']],
  [20, '勹', 2, 'Bao', 'Bao bọc, ôm lấy', 'Wrap', 'kamae'],
  [21, '匕', 2, 'Chủy', 'Cái thìa, dao găm', 'Spoon', 'tsukuri', ['匕'], ['tsukuri', 'ashi', 'independent']],
  [22, '匚', 2, 'Phương', 'Hộp mở sang phải', 'Right-open box', 'kamae'],
  [23, '匸', 2, 'Hệ', 'Chỗ che giấu kín', 'Hiding enclosure', 'kamae'],
  [24, '十', 2, 'Thập', 'Số mười, giao cắt', 'Ten / Cross', 'independent', ['十'], ['independent', 'hen', 'ashi']],
  [25, '卜', 2, 'Bốc', 'Xem bói, khe nứt mai rùa', 'Divination', 'tsukuri', ['卜'], ['tsukuri', 'kanmuri', 'independent']],
  [26, '卩', 2, 'Tiết', 'Tín phù, ấn triện quỳ', 'Seal / Kneeling', 'tsukuri', ['卩', '㔾'], ['tsukuri', 'ashi']],
  [27, '厂', 2, 'Hán', 'Vách đá nhô ra', 'Cliff', 'tare'],
  [28, '厶', 2, 'Tư', 'Riêng tư, cuộn tròn', 'Private', 'ashi', ['厶'], ['ashi', 'independent']],
  [29, '又', 2, 'Hựu', 'Bàn tay phải, lặp lại', 'Right hand / Again', 'tsukuri', ['又'], ['tsukuri', 'ashi', 'independent']],

  // 3 strokes (30–60)
  [30, '口', 3, 'Khẩu', 'Miệng, cửa ngõ, lời nói', 'Mouth / Opening', 'hen', ['口'], ['hen', 'ashi', 'independent']],
  [31, '囗', 3, 'Vi', 'Vây quanh, biên giới', 'Enclosure', 'kamae'],
  [32, '土', 3, 'Thổ', 'Đất đai, mặt đất', 'Earth / Soil', 'hen', ['土'], ['hen', 'ashi', 'independent']],
  [33, '士', 3, 'Sĩ', 'Kẻ sĩ, học giả', 'Scholar / Samurai', 'kanmuri', ['士'], ['kanmuri', 'independent']],
  [34, '夂', 3, 'Truy', 'Bước chân theo sau', 'Go / Follow', 'kanmuri', ['夂'], ['kanmuri', 'ashi']],
  [35, '夊', 3, 'Tuy', 'Bước đi chậm chạp', 'Go slowly', 'ashi'],
  [36, '夕', 3, 'Tịch', 'Buổi chiều tối, trăng non', 'Evening', 'independent', ['夕'], ['independent', 'hen', 'ashi']],
  [37, '大', 3, 'Đại', 'To lớn, người dang tay', 'Big / Great', 'kanmuri', ['大'], ['kanmuri', 'ashi', 'independent']],
  [38, '女', 3, 'Nữ', 'Phụ nữ, mẹ con', 'Woman / Female', 'hen', ['女'], ['hen', 'ashi', 'independent']],
  [39, '子', 3, 'Tử', 'Con cái, trẻ em', 'Child', 'hen', ['子'], ['hen', 'ashi', 'independent']],
  [40, '宀', 3, 'Miên', 'Mái nhà che chở', 'Roof', 'kanmuri'],
  [41, '寸', 3, 'Thốn', 'Đơn vị tấc, bàn tay đo', 'Inch / Measure', 'tsukuri', ['寸'], ['tsukuri', 'ashi', 'independent']],
  [42, '小', 3, 'Tiểu', 'Nhỏ bé, hạt cát', 'Small / Little', 'kanmuri', ['小', '⺌', '⺍'], ['kanmuri', 'ashi', 'independent']],
  [43, '尢', 3, 'Uông', 'Chân yếu, khập khiễng', 'Lame / Bent leg', 'nyou', ['尢', '尣']],
  [44, '尸', 3, 'Thi', 'Thân thể, mái che', 'Corpse / Awning', 'tare'],
  [45, '屮', 3, 'Triệt', 'Mầm non nhú lên', 'Sprout', 'kanmuri', ['屮'], ['kanmuri', 'independent']],
  [46, '山', 3, 'Sơn', 'Ngọn núi ba đỉnh', 'Mountain', 'hen', ['山'], ['hen', 'kanmuri', 'independent']],
  [47, '巛', 3, 'Xuyên', 'Dòng sông chảy', 'River / Stream', 'kanmuri', ['巛', '川'], ['kanmuri', 'independent']],
  [48, '工', 3, 'Công', 'Công việc, thước thợ', 'Work / Craft', 'hen', ['工'], ['hen', 'ashi', 'independent']],
  [49, '己', 3, 'Kỷ', 'Bản thân, đã xong', 'Oneself', 'ashi', ['己', '已', '巳'], ['ashi', 'independent']],
  [50, '巾', 3, 'Cân', 'Khăn vải, tấm rèm', 'Turban / Cloth', 'hen', ['巾'], ['hen', 'ashi', 'independent']],
  [51, '干', 3, 'Can', 'Can thiệp, khô ráo, lá chắn', 'Dry / Shield', 'independent', ['干'], ['independent', 'tsukuri']],
  [52, '幺', 3, 'Yêu', 'Sợi tơ nhỏ, non trẻ', 'Short thread / Tiny', 'hen', ['幺'], ['hen', 'kanmuri']],
  [53, '广', 3, 'Nghiễm', 'Mái hiên nhà rộng', 'Dotted cliff / Shelter', 'tare'],
  [54, '廴', 3, 'Dẫn', 'Bước dài kéo giãn', 'Long stride', 'nyou'],
  [55, '廾', 3, 'Củng', 'Hai tay nâng lên', 'Two hands', 'ashi'],
  [56, '弋', 3, 'Dặc', 'Mũi tên buộc dây, cái cọc', 'Shoot / Stake', 'kamae'],
  [57, '弓', 3, 'Cung', 'Cây cung uốn cong', 'Bow', 'hen', ['弓'], ['hen', 'independent']],
  [58, '彐', 3, 'Kệ', 'Đầu con nhím / mõm thú', 'Snout', 'kanmuri', ['彐', '彑'], ['kanmuri', 'tsukuri']],
  [59, '彡', 3, 'Sam', 'Lông tơ, nét trang trí', 'Bristle / Hair', 'tsukuri'],
  [60, '彳', 3, 'Xích', 'Bước chân trái, con đường', 'Step / Walk', 'hen'],

  // 4 strokes (61–94)
  [61, '心', 4, 'Tâm', 'Trái tim, cảm xúc, tư duy', 'Heart / Mind', 'ashi', ['心', '忄', '⺗'], ['ashi', 'hen', 'independent']],
  [62, '戈', 4, 'Qua', 'Cây qua, binh khí cổ', 'Halberd / Spear', 'tsukuri', ['戈'], ['tsukuri', 'kamae', 'independent']],
  [63, '戸', 4, 'Hộ', 'Cánh cửa đơn, hộ gia đình', 'Door / Household', 'tare', ['戸', '戶', '户'], ['tare', 'hen', 'independent']],
  [64, '手', 4, 'Thủ', 'Bàn tay, hành động cầm nắm', 'Hand / Action', 'hen', ['手', '扌', '龵'], ['hen', 'ashi', 'independent']],
  [65, '支', 4, 'Chi', 'Nhánh cây, chống đỡ', 'Branch / Support', 'tsukuri', ['支'], ['tsukuri', 'independent']],
  [66, '攵', 4, 'Phộc', 'Cầm gậy đánh nhẹ, tác động', 'Strike / Tap', 'tsukuri', ['攵', '攴'], ['tsukuri']],
  [67, '文', 4, 'Văn', 'Hoa văn, văn chương, chữ viết', 'Script / Culture', 'independent', ['文'], ['independent', 'kanmuri']],
  [68, '斗', 4, 'Đẩu', 'Cái đấu đong thóc', 'Dipper / Measure', 'tsukuri', ['斗'], ['tsukuri', 'independent']],
  [69, '斤', 4, 'Cân', 'Cái rìu chặt gỗ, đơn vị cân', 'Axe / Weight', 'tsukuri', ['斤'], ['tsukuri', 'independent']],
  [70, '方', 4, 'Phương', 'Hướng, phương pháp, vuông', 'Square / Direction', 'hen', ['方'], ['hen', 'independent']],
  [71, '无', 4, 'Vô', 'Không có, nghẹn hơi', 'Not / Nothing', 'tsukuri', ['无', '旡'], ['tsukuri', 'independent']],
  [72, '日', 4, 'Nhật', 'Mặt trời, ánh sáng, ngày', 'Sun / Day', 'hen', ['日'], ['hen', 'kanmuri', 'ashi', 'independent']],
  [73, '曰', 4, 'Viết', 'Lời nói, thốt ra', 'Say', 'kanmuri', ['曰'], ['kanmuri', 'ashi', 'independent']],
  [74, '月', 4, 'Nguyệt', 'Mặt trăng, tháng, thời gian', 'Moon / Month', 'hen', ['月'], ['hen', 'tsukuri', 'ashi', 'independent']],
  [75, '木', 4, 'Mộc', 'Cây cối, chất liệu gỗ', 'Tree / Wood', 'hen', ['木'], ['hen', 'ashi', 'kanmuri', 'independent']],
  [76, '欠', 4, 'Khiếm', 'Há miệng ngáp, thiếu hụt', 'Yawn / Lack', 'tsukuri', ['欠'], ['tsukuri', 'independent']],
  [77, '止', 4, 'Chỉ', 'Dừng lại, dấu bàn chân', 'Stop / Footstep', 'ashi', ['止'], ['ashi', 'hen', 'independent']],
  [78, '歹', 4, 'Đãi', 'Xương tàn, cái chết, còn sót', 'Death / Bone', 'hen'],
  [79, '殳', 4, 'Thù', 'Cây gậy binh khí, đánh đập', 'Weapon / Action', 'tsukuri'],
  [80, '毋', 4, 'Vô / Mẫu', 'Chớ đừng, người mẹ', 'Do not / Mother', 'independent', ['毋', '母', '⺟']],
  [81, '比', 4, 'Tỷ', 'So sánh, sóng đôi', 'Compare', 'independent'],
  [82, '毛', 4, 'Mao', 'Lông tóc, sợi len', 'Hair / Fur', 'nyou', ['毛'], ['nyou', 'ashi', 'independent']],
  [83, '氏', 4, 'Thị', 'Dòng họ, gia tộc', 'Clan / Family', 'independent'],
  [84, '气', 4, 'Khí', 'Hơi bốc lên, không khí', 'Steam / Air', 'kamae'],
  [85, '水', 4, 'Thủy', 'Nước, dòng chảy, chất lỏng', 'Water / Liquid', 'hen', ['水', '氵', '氺'], ['hen', 'ashi', 'independent']],
  [86, '火', 4, 'Hỏa', 'Ngọn lửa, sức nóng, nấu nướng', 'Fire / Heat', 'hen', ['火', '灬'], ['hen', 'ashi', 'independent']],
  [87, '爪', 4, 'Trảo', 'Móng vuốt cầm nắm', 'Claw', 'kanmuri', ['爪', '爫'], ['kanmuri', 'independent']],
  [88, '父', 4, 'Phụ', 'Người cha (tay cầm rìu đá)', 'Father', 'kanmuri', ['父'], ['kanmuri', 'independent']],
  [89, '爻', 4, 'Hào', 'Nét giao nhau trong quẻ Dịch', 'Trigram / Cross', 'independent'],
  [90, '爿', 4, 'Tường', 'Tấm ván giường bên trái', 'Split wood', 'hen', ['爿', '丬']],
  [91, '片', 4, 'Phiến', 'Mảnh ván mỏng, một phía', 'Slice / Half', 'hen', ['片'], ['hen', 'independent']],
  [92, '牙', 4, 'Nha', 'Răng nanh thú', 'Fang / Tooth', 'independent'],
  [93, '牛', 4, 'Ngưu', 'Con trâu, con bò', 'Cow / Ox', 'hen', ['牛', '牜'], ['hen', 'ashi', 'independent']],
  [94, '犬', 4, 'Khuyển', 'Con chó, thú bốn chân', 'Dog / Beast', 'hen', ['犬', '犭'], ['hen', 'tsukuri', 'independent']],

  // 5 strokes (95–117)
  [95, '玄', 5, 'Huyền', 'Sâu thẳm, huyền bí, đen sẫm', 'Mysterious / Deep', 'independent'],
  [96, '玉', 5, 'Ngọc', 'Viên ngọc quý, vua chúa', 'Jade / Gem', 'hen', ['玉', '王'], ['hen', 'independent']],
  [97, '瓜', 5, 'Qua', 'Quả dưa dây leo', 'Melon', 'independent'],
  [98, '瓦', 5, 'Ngõa', 'Ngói đất nung, đồ gốm', 'Tile / Ceramic', 'tsukuri', ['瓦'], ['tsukuri', 'ashi', 'independent']],
  [99, '甘', 5, 'Cam', 'Vị ngọt, ngon lành', 'Sweet', 'independent'],
  [100, '生', 5, 'Sinh', 'Mầm sống, sinh trưởng', 'Life / Birth', 'independent'],
  [101, '用', 5, 'Dụng', 'Sử dụng, công dụng', 'Use', 'independent'],
  [102, '田', 5, 'Điền', 'Ruộng đồng chia ô', 'Rice field', 'hen', ['田'], ['hen', 'kanmuri', 'ashi', 'independent']],
  [103, '疋', 5, 'Sơ / Thất', 'Đầu gối, tấm vải cuộn', 'Bolt of cloth', 'ashi', ['疋', '⺪'], ['ashi', 'hen', 'independent']],
  [104, '疒', 5, 'Nạch', 'Bệnh tật, nằm giường bệnh', 'Sickness', 'tare'],
  [105, '癶', 5, 'Bát', 'Hai bàn chân bước phát ra', 'Dotted tent / Footsteps', 'kanmuri'],
  [106, '白', 5, 'Bạch', 'Màu trắng, tinh khiết, sáng', 'White / Clear', 'hen', ['白'], ['hen', 'kanmuri', 'independent']],
  [107, '皮', 5, 'Bì', 'Lớp da thú, vỏ ngoài', 'Skin / Hide', 'tsukuri', ['皮'], ['tsukuri', 'independent']],
  [108, '皿', 5, 'Mãnh', 'Cái đĩa, bát đựng đồ', 'Dish / Plate', 'ashi'],
  [109, '目', 5, 'Mục', 'Con mắt, nhìn, đề mục', 'Eye', 'hen', ['目', '⺫'], ['hen', 'ashi', 'independent']],
  [110, '矛', 5, 'Mâu', 'Ngọn giáo dài', 'Spear', 'hen', ['矛'], ['hen', 'independent']],
  [111, '矢', 5, 'Thỉ', 'Mũi tên bay thẳng', 'Arrow', 'hen', ['矢'], ['hen', 'ashi', 'independent']],
  [112, '石', 5, 'Thạch', 'Hòn đá, khoáng sản', 'Stone / Rock', 'hen', ['石'], ['hen', 'ashi', 'independent']],
  [113, '礻', 5, 'Thị', 'Bàn thờ thần linh, lễ nghi', 'Spirit / Altar', 'hen', ['示', '礻'], ['hen', 'ashi']],
  [114, '禸', 5, 'Nhựu', 'Dấu chân thú', 'Track / Footprint', 'ashi'],
  [115, '禾', 5, 'Hòa', 'Cây lúa trĩu bông', 'Grain / Rice plant', 'hen', ['禾'], ['hen', 'kanmuri', 'independent']],
  [116, '穴', 5, 'Huyệt', 'Hang động, lỗ hổng', 'Cave / Hole', 'kanmuri'],
  [117, '立', 5, 'Lập', 'Đứng thẳng, thiết lập', 'Stand / Establish', 'hen', ['立'], ['hen', 'kanmuri', 'independent']],

  // 6 strokes (118–146)
  [118, '竹', 6, 'Trúc', 'Cây tre nứa, sách thẻ tre', 'Bamboo', 'kanmuri', ['竹', '⺮'], ['kanmuri', 'independent']],
  [119, '米', 6, 'Mễ', 'Hạt gạo, lương thực', 'Rice / Grain', 'hen', ['米'], ['hen', 'ashi', 'independent']],
  [120, '糸', 6, 'Mịch', 'Sợi tơ, dây nối, kết cấu', 'Silk / Thread', 'hen', ['糸', '糹'], ['hen', 'ashi', 'independent']],
  [121, '缶', 6, 'Phẫu', 'Vò gốm đựng rượu', 'Jar / Pot', 'hen', ['缶'], ['hen', 'ashi', 'independent']],
  [122, '罒', 6, 'Võng', 'Tấm lưới bắt cá, bủa vây', 'Net', 'kanmuri', ['网', '罒', '⺲', '罓']],
  [123, '羊', 6, 'Dương', 'Con cừu, dê, tốt đẹp', 'Sheep', 'kanmuri', ['羊', '⺷', '𦍌'], ['kanmuri', 'hen', 'independent']],
  [124, '羽', 6, 'Vũ', 'Lông vũ, đôi cánh chim', 'Feather / Wing', 'kanmuri', ['羽'], ['kanmuri', 'tsukuri', 'independent']],
  [125, '老', 6, 'Lão', 'Người già lớn tuổi', 'Old', 'tare', ['老', '耂'], ['tare', 'kanmuri', 'independent']],
  [126, '而', 6, 'Nhi', 'Bộ râu cằm, chịu đựng', 'Beard / And', 'ashi', ['而'], ['ashi', 'independent']],
  [127, '耒', 6, 'Lỗi', 'Cái cày ruộng', 'Plow', 'hen'],
  [128, '耳', 6, 'Nhĩ', 'Đôi tai, lắng nghe', 'Ear', 'hen', ['耳'], ['hen', 'ashi', 'independent']],
  [129, '聿', 6, 'Duật', 'Cây bút lông vẽ', 'Brush', 'ashi', ['聿', '肀']],
  [130, '肉', 6, 'Nhục', 'Thịt, cơ quan cơ thể', 'Meat / Flesh', 'hen', ['肉', '⺝'], ['hen', 'ashi', 'independent']],
  [131, '臣', 6, 'Thần', 'Bề tôi cúi đầu', 'Minister / Subject', 'hen', ['臣'], ['hen', 'independent']],
  [132, '自', 6, 'Tự', 'Cái mũi, tự thân mình', 'Self / Nose', 'kanmuri', ['自'], ['kanmuri', 'independent']],
  [133, '至', 6, 'Chí', 'Đạt tới, đi đến đích', 'Arrive / Reach', 'hen', ['至'], ['hen', 'ashi', 'independent']],
  [134, '臼', 6, 'Cữu', 'Cối giã gạo', 'Mortar', 'kanmuri', ['臼'], ['kanmuri', 'independent']],
  [135, '舌', 6, 'Thiệt', 'Cái lưỡi trong miệng', 'Tongue', 'hen', ['舌'], ['hen', 'independent']],
  [136, '舛', 6, 'Suyễn', 'Hai bàn chân đối nghịch', 'Oppose / Dance', 'ashi', ['舛'], ['ashi', 'independent']],
  [137, '舟', 6, 'Chu', 'Con thuyền', 'Boat / Ship', 'hen', ['舟'], ['hen', 'independent']],
  [138, '艮', 6, 'Cấn', 'Quay đầu nhìn lại, giới hạn', 'Stopping / Still', 'tsukuri', ['艮'], ['tsukuri', 'independent']],
  [139, '色', 6, 'Sắc', 'Màu sắc, sắc thái', 'Color', 'tsukuri', ['色'], ['tsukuri', 'independent']],
  [140, '艹', 6, 'Thảo', 'Cỏ cây, hoa lá, thảo mộc', 'Grass / Plant', 'kanmuri', ['艹', '艸', '⺾']],
  [141, '虍', 6, 'Hô', 'Vằn hổ dữ', 'Tiger stripes', 'tare'],
  [142, '虫', 6, 'Trùng', 'Sâu bọ, côn trùng, loài bò sát', 'Insect', 'hen', ['虫'], ['hen', 'ashi', 'independent']],
  [143, '血', 6, 'Huyết', 'Máu trong chén tế', 'Blood', 'hen', ['血'], ['hen', 'independent']],
  [144, '行', 6, 'Hành', 'Ngã tư đường phố, đi lại', 'Go / Crossroads', 'kamae', ['行'], ['kamae', 'independent']],
  [145, '衣', 6, 'Y', 'Quần áo, che phủ', 'Clothes / Garment', 'hen', ['衣', '衤'], ['hen', 'ashi', 'independent']],
  [146, '襾', 6, 'Á / Tây', 'Nắp đậy / Hướng tây', 'Cover / West', 'kanmuri', ['襾', '西', '覀'], ['kanmuri', 'independent']],

  // 7 strokes (147–166)
  [147, '見', 7, 'Kiến', 'Mắt nhìn thấy, quan sát', 'See / Look', 'tsukuri', ['見'], ['tsukuri', 'ashi', 'independent']],
  [148, '角', 7, 'Giác', 'Cái sừng, góc cạnh', 'Horn / Angle', 'hen', ['角'], ['hen', 'independent']],
  [149, '言', 7, 'Ngôn', 'Lời nói, ngôn ngữ', 'Speech / Word', 'hen', ['言', '訁'], ['hen', 'ashi', 'independent']],
  [150, '谷', 7, 'Cốc', 'Thung lũng khe núi', 'Valley', 'independent', ['谷'], ['independent', 'hen']],
  [151, '豆', 7, 'Đậu', 'Hạt đậu, chén tế chân cao', 'Bean', 'hen', ['豆'], ['hen', 'ashi', 'independent']],
  [152, '豕', 7, 'Thỉ', 'Con lợn', 'Pig / Hog', 'ashi', ['豕'], ['ashi', 'tsukuri', 'independent']],
  [153, '豸', 7, 'Trãi', 'Loài thú xương sống dài', 'Badger / Beast', 'hen'],
  [154, '貝', 7, 'Bối', 'Vỏ sò, tiền bạc, giá trị', 'Shell / Money', 'ashi', ['貝'], ['ashi', 'hen', 'independent']],
  [155, '赤', 7, 'Xích', 'Màu đỏ rực', 'Red', 'hen', ['赤'], ['hen', 'independent']],
  [156, '走', 7, 'Tẩu', 'Chạy nhanh', 'Run', 'nyou', ['走'], ['nyou', 'independent']],
  [157, '足', 7, 'Túc', 'Bàn chân, bước đi, đầy đủ', 'Foot / Sufficient', 'hen', ['足', '⻊'], ['hen', 'ashi', 'independent']],
  [158, '身', 7, 'Thân', 'Thân thể, bản thân', 'Body', 'hen', ['身'], ['hen', 'independent']],
  [159, '車', 7, 'Xa', 'Xe cộ, bánh xe', 'Vehicle / Cart', 'hen', ['車'], ['hen', 'ashi', 'independent']],
  [160, '辛', 7, 'Tân', 'Vị cay, vất vả, tội lỗi', 'Bitter / Spicy', 'tsukuri', ['辛'], ['tsukuri', 'independent']],
  [161, '辰', 7, 'Thần', 'Chi Thìn, cày xới, thời khắc', 'Morning / Dragon', 'independent', ['辰'], ['independent', 'ashi']],
  [162, '辶', 7, 'Sước', 'Bước đi trên đường', 'Walk / Road', 'nyou', ['辶', '⻌', '辵', '⻍']],
  [163, '邑', 7, 'Ấp', 'Vùng đất, đô thị (dạng 阝 phải)', 'City / District', 'tsukuri', ['邑']],
  [164, '酉', 7, 'Dậu', 'Bình rượu, lên men', 'Wine jar / Alcohol', 'hen', ['酉'], ['hen', 'ashi', 'independent']],
  [165, '釆', 7, 'Biện', 'Dấu chân thú, phân biệt', 'Distinguish', 'hen', ['釆'], ['hen', 'kanmuri']],
  [166, '里', 7, 'Lý', 'Làng quê, dặm đo đường', 'Village / Mile', 'hen', ['里'], ['hen', 'ashi', 'independent']],

  // 8 strokes (167–175)
  [167, '金', 8, 'Kim', 'Kim loại, vàng bạc, tiền tệ', 'Metal / Gold', 'hen', ['金', '釒'], ['hen', 'ashi', 'independent']],
  [168, '長', 8, 'Trường / Trưởng', 'Dài lâu, người đứng đầu', 'Long / Leader', 'independent', ['長', '镸']],
  [169, '門', 8, 'Môn', 'Cánh cổng hai cánh', 'Gate / Door', 'kamae'],
  [170, '阝', 8, 'Phụ / Ấp', 'Gò đất / Đô thị (trái Phụ, phải Ấp)', 'Mound / City', 'hen', ['阝', '阜', '⻖'], ['hen', 'tsukuri']],
  [171, '隶', 8, 'Đãi', 'Nắm bắt, lệ thuộc', 'Slave / Capture', 'tsukuri'],
  [172, '隹', 8, 'Chuy', 'Con chim đuôi ngắn', 'Short-tailed bird', 'tsukuri', ['隹'], ['tsukuri', 'ashi', 'independent']],
  [173, '雨', 8, 'Vũ', 'Mưa rơi, hiện tượng thời tiết', 'Rain / Weather', 'kanmuri', ['雨', '⻗'], ['kanmuri', 'independent']],
  [174, '青', 8, 'Thanh', 'Màu xanh trong, thanh xuân', 'Blue / Green', 'independent', ['青', '靑'], ['independent', 'hen', 'tsukuri']],
  [175, '非', 8, 'Phi', 'Hai cánh trái ngược, sai trái', 'Wrong / Not', 'independent', ['非'], ['independent', 'kanmuri', 'ashi']],

  // 9 strokes (176–186)
  [176, '面', 9, 'Diện', 'Khuôn mặt, bề mặt', 'Face / Surface', 'independent'],
  [177, '革', 9, 'Cách', 'Da thú thuộc, cải cách', 'Leather / Reform', 'hen', ['革'], ['hen', 'independent']],
  [178, '韋', 9, 'Vi', 'Da thuộc mềm, vây quanh', 'Tanned leather', 'hen', ['韋'], ['hen', 'independent']],
  [179, '韭', 9, 'Cửu', 'Cây hẹ', 'Leek', 'independent'],
  [180, '音', 9, 'Âm', 'Âm thanh, tiếng vang', 'Sound / Tone', 'hen', ['音'], ['hen', 'ashi', 'independent']],
  [181, '頁', 9, 'Hiệt', 'Cái đầu, trang giấy', 'Head / Page', 'tsukuri'],
  [182, '風', 9, 'Phong', 'Gió thổi, phong cách', 'Wind', 'nyou', ['風'], ['nyou', 'independent']],
  [183, '飛', 9, 'Phi', 'Bay lượn trên không', 'Fly', 'independent'],
  [184, '食', 9, 'Thực', 'Ăn uống, đồ ăn', 'Food / Eat', 'hen', ['食', '飠', '⻟'], ['hen', 'ashi', 'independent']],
  [185, '首', 9, 'Thủ', 'Cái đầu, đứng đầu', 'Head / Neck', 'independent'],
  [186, '香', 9, 'Hương', 'Mùi thơm ngát', 'Fragrant / Scent', 'hen', ['香'], ['hen', 'independent']],

  // 10 strokes (187–194)
  [187, '馬', 10, 'Mã', 'Con ngựa, chạy nhanh', 'Horse', 'hen', ['馬'], ['hen', 'ashi', 'independent']],
  [188, '骨', 10, 'Cốt', 'Xương cốt, khung sườn', 'Bone', 'hen', ['骨'], ['hen', 'independent']],
  [189, '高', 10, 'Cao', 'Lầu cao, đỉnh cao', 'Tall / High', 'independent'],
  [190, '髟', 10, 'Bưu / Tiêu', 'Mái tóc dài', 'Long hair', 'kanmuri'],
  [191, '鬥', 10, 'Đấu', 'Hai người giao đấu', 'Fight', 'kamae'],
  [192, '鬯', 10, 'Sưởng', 'Rượu nghệ tế lễ', 'Sacrificial wine', 'independent'],
  [193, '鬲', 10, 'Cách / Lịch', 'Vạc ba chân', 'Tripod cauldron', 'independent'],
  [194, '鬼', 10, 'Quỷ', 'Hồn ma, tinh quái', 'Ghost / Spirit', 'nyou', ['鬼'], ['nyou', 'tsukuri', 'independent']],

  // 11 strokes (195–200)
  [195, '魚', 11, 'Ngư', 'Con cá, hải sản', 'Fish', 'hen', ['魚'], ['hen', 'ashi', 'independent']],
  [196, '鳥', 11, 'Điểu', 'Con chim', 'Bird', 'tsukuri', ['鳥'], ['tsukuri', 'ashi', 'independent']],
  [197, '鹵', 11, 'Lỗ', 'Đất mặn, muối thô', 'Salt / Alkali', 'hen', ['鹵'], ['hen', 'independent']],
  [198, '鹿', 11, 'Lộc', 'Con hươu nai', 'Deer', 'tare', ['鹿'], ['tare', 'independent']],
  [199, '麦', 11, 'Mạch', 'Lúa mì, lúa mạch', 'Wheat', 'nyou', ['麦', '麥'], ['nyou', 'hen', 'independent']],
  [200, '麻', 11, 'Ma', 'Cây gai dầu, tê dại', 'Hemp / Flax', 'tare', ['麻'], ['tare', 'independent']],

  // 12 strokes (201–204)
  [201, '黄', 12, 'Hoàng', 'Màu vàng', 'Yellow', 'independent', ['黄', '黃']],
  [202, '黍', 12, 'Thử', 'Cây kê nếp', 'Millet', 'independent'],
  [203, '黒', 12, 'Hắc', 'Màu đen, bóng tối', 'Black / Dark', 'hen', ['黒', '黑'], ['hen', 'independent']],
  [204, '黹', 12, 'Chỉ', 'Đường thêu may', 'Embroidery', 'independent'],

  // 13 strokes (205–208)
  [205, '黽', 13, 'Mãnh', 'Con cóc, cố gắng', 'Frog / Effort', 'ashi', ['黽'], ['ashi', 'independent']],
  [206, '鼎', 13, 'Đỉnh', 'Cái đỉnh ba chân', 'Tripod', 'independent'],
  [207, '鼓', 13, 'Cổ', 'Cái trống gõ nhịp', 'Drum', 'independent'],
  [208, '鼠', 13, 'Thử', 'Con chuột', 'Rat / Mouse', 'hen', ['鼠'], ['hen', 'independent']],

  // 14 strokes (209–210)
  [209, '鼻', 14, 'Tỵ', 'Cái mũi', 'Nose', 'hen', ['鼻'], ['hen', 'independent']],
  [210, '斉', 14, 'Tề', 'Bằng phẳng, chỉnh tề', 'Even / Uniform', 'independent', ['斉', '齊']],

  // 15 strokes (211)
  [211, '歯', 15, 'Xỉ', 'Hàm răng, tuổi tác', 'Tooth / Age', 'hen', ['歯', '齒'], ['hen', 'independent']],

  // 16 strokes (212–213)
  [212, '竜', 16, 'Long', 'Con rồng', 'Dragon', 'independent', ['竜', '龍']],
  [213, '龜', 16, 'Quy', 'Con rùa', 'Turtle / Tortoise', 'independent', ['龜', '亀']],

  // 17 strokes (214)
  [214, '龠', 17, 'Dược', 'Ống sáo nhiều lỗ', 'Flute', 'independent'],
];

const POSITION_HINTS_VI: Record<HenTsukuriPosition, string> = {
  hen: 'Thường đứng bên trái (Hen) mang nghĩa chính cho chữ ghép.',
  tsukuri: 'Thường đứng bên phải (Tsukuri), hay mang gợi ý âm đọc hoặc hành động.',
  kanmuri: 'Thường đội trên đầu (Kanmuri) như mái che hoặc mũ.',
  ashi: 'Thường làm phần đế phía dưới (Ashi) nâng đỡ cấu trúc chữ.',
  tare: 'Thường che góc trên-trái (Tare) như mái hiên hoặc vách núi.',
  nyou: 'Thường ôm góc dưới-trái (Nyou) và kéo dài dưới đáy chữ.',
  kamae: 'Thường bao khung 3–4 mặt (Kamae) bọc lấy phần lõi.',
  independent: 'Thường tự đứng độc lập thành chữ hoàn chỉnh hoặc xuất hiện linh hoạt.',
};

const POSITION_HINTS_EN: Record<HenTsukuriPosition, string> = {
  hen: 'Usually sits on the left (Hen) to indicate the core semantic category.',
  tsukuri: 'Usually sits on the right (Tsukuri), often giving phonetic or action cues.',
  kanmuri: 'Usually crowns the top (Kanmuri) like a cap or roof.',
  ashi: 'Usually anchors the bottom (Ashi) as a structural base.',
  tare: 'Usually drapes over the top-left (Tare) like eaves or a cliff.',
  nyou: 'Usually wraps around the bottom-left (Nyou) underneath the core.',
  kamae: 'Usually forms a 3- or 4-sided enclosure (Kamae) around the inner component.',
  independent: 'Often stands alone as an independent Kanji or appears across multiple slots.',
};

export const KANGXI_RADICALS: KangxiRadicalMeta[] = KANGXI_TUPLES.map(
  ([number, key, strokes, hanViet, meaningVi, meaningEn, primaryPosition, rawVariants, rawPositions]) => {
    const rich = RICH_RADICAL_OVERRIDES[key];
    const variants = rawVariants && rawVariants.length > 0 ? rawVariants : [key];
    const positions =
      rawPositions && rawPositions.length > 0 ? rawPositions : [primaryPosition];
    const shortMeaningVi = meaningVi.split(',')[0]?.trim() || meaningVi;
    const shortMeaningEn = meaningEn.split('/')[0]?.trim() || meaningEn;

    return {
      key,
      glyph:
        rich?.glyph ??
        (variants.length > 1 && variants[0] !== variants[1]
          ? `${variants[0]}・${variants[1]}`
          : key),
      number,
      strokes,
      hanViet,
      labelVi: `${hanViet} (${shortMeaningVi})`,
      labelEn: `${shortMeaningEn}`,
      meaningVi,
      meaningEn,
      mnemonicVi:
        rich?.mnemonicVi ??
        `Bộ ${hanViet} (#${number}, ${strokes} nét) biểu thị ý nghĩa “${meaningVi}”. ${POSITION_HINTS_VI[primaryPosition]}`,
      mnemonicEn:
        rich?.mnemonicEn ??
        `Kangxi #${number} (${strokes} strokes) meaning “${meaningEn}”. ${POSITION_HINTS_EN[primaryPosition]}`,
      variants,
      primaryPosition,
      positions,
      variantPlacements: rich?.variantPlacements,
    };
  }
);

export const KANGXI_BY_KEY = new Map<string, KangxiRadicalMeta>(
  KANGXI_RADICALS.map((r) => [r.key, r])
);

const VARIANT_TO_KANGXI_KEY = new Map<string, string>();
for (const rad of KANGXI_RADICALS) {
  VARIANT_TO_KANGXI_KEY.set(rad.key, rad.key);
  for (const v of rad.variants) {
    if (!VARIANT_TO_KANGXI_KEY.has(v)) {
      VARIANT_TO_KANGXI_KEY.set(v, rad.key);
    }
  }
}

export function resolveKangxiRadicalKey(rawGlyph: string): string | null {
  return VARIANT_TO_KANGXI_KEY.get(rawGlyph) ?? null;
}
