import type { UnifiedKanjiEntry } from '@/lib/kanji-knowledge';
import { KANGXI_BY_KEY, resolveKangxiRadicalKey } from '@/lib/kangxi-radicals';

export type ComponentRole = 'radical' | 'phonetic' | 'semantic' | 'frame';

export interface KanjiComponentNode {
  glyph: string;
  normalizedKey: string;
  role: ComponentRole;
  meaningVi: string;
  meaningEn: string;
}

export interface KanjiAntonymDef {
  char: string;
  noteVi: string;
  noteEn: string;
}

interface RawAntonymPair {
  a: string;
  b: string;
  noteVi: string;
  noteEn: string;
}

const RAW_ANTONYM_PAIRS: RawAntonymPair[] = [
  { a: '明', b: '暗', noteVi: 'Sáng (明) ↔ Tối (暗)', noteEn: 'Bright (明) ↔ Dark (暗)' },
  { a: '開', b: '閉', noteVi: 'Mở (開) ↔ Đóng (閉)', noteEn: 'Open (開) ↔ Close (閉)' },
  { a: '上', b: '下', noteVi: 'Trên (上) ↔ Dưới (下)', noteEn: 'Up (上) ↔ Down (下)' },
  { a: '前', b: '後', noteVi: 'Trước (前) ↔ Sau (後)', noteEn: 'Front (前) ↔ Back (後)' },
  { a: '左', b: '右', noteVi: 'Trái (左) ↔ Phải (右)', noteEn: 'Left (左) ↔ Right (右)' },
  { a: '東', b: '西', noteVi: 'Đông (東) ↔ Tây (西)', noteEn: 'East (東) ↔ West (西)' },
  { a: '南', b: '北', noteVi: 'Nam (南) ↔ Bắc (北)', noteEn: 'South (南) ↔ North (北)' },
  { a: '内', b: '外', noteVi: 'Bên trong (内) ↔ Bên ngoài (外)', noteEn: 'Inside (内) ↔ Outside (外)' },
  { a: '出', b: '入', noteVi: 'Ra (出) ↔ Vào (入)', noteEn: 'Exit (出) ↔ Enter (入)' },
  { a: '大', b: '小', noteVi: 'Lớn (大) ↔ Nhỏ (小)', noteEn: 'Big (大) ↔ Small (小)' },
  { a: '高', b: '低', noteVi: 'Cao (高) ↔ Thấp (低)', noteEn: 'High (高) ↔ Low (低)' },
  { a: '長', b: '短', noteVi: 'Dài (長) ↔ Ngắn (短)', noteEn: 'Long (長) ↔ Short (短)' },
  { a: '多', b: '少', noteVi: 'Nhiều (多) ↔ Ít (少)', noteEn: 'Many (多) ↔ Few (少)' },
  { a: '重', b: '軽', noteVi: 'Nặng (重) ↔ Nhẹ (軽)', noteEn: 'Heavy (重) ↔ Light (軽)' },
  { a: '強', b: '弱', noteVi: 'Mạnh (強) ↔ Yếu (弱)', noteEn: 'Strong (強) ↔ Weak (弱)' },
  { a: '広', b: '狭', noteVi: 'Rộng (広) ↔ Hẹp (狭)', noteEn: 'Wide (広) ↔ Narrow (狭)' },
  { a: '深', b: '浅', noteVi: 'Sâu (深) ↔ Nông (浅)', noteEn: 'Deep (深) ↔ Shallow (浅)' },
  { a: '太', b: '細', noteVi: 'To/Béo (太) ↔ Nhỏ/Mảnh (細)', noteEn: 'Thick (太) ↔ Thin (細)' },
  { a: '遠', b: '近', noteVi: 'Xa (遠) ↔ Gần (近)', noteEn: 'Far (遠) ↔ Near (近)' },
  { a: '早', b: '遅', noteVi: 'Sớm (早) ↔ Muộn (遅)', noteEn: 'Early (早) ↔ Late (遅)' },
  { a: '新', b: '古', noteVi: 'Mới (新) ↔ Cũ (古)', noteEn: 'New (新) ↔ Old (古)' },
  { a: '若', b: '老', noteVi: 'Trẻ (若) ↔ Già (老)', noteEn: 'Young (若) ↔ Old (老)' },
  { a: '男', b: '女', noteVi: 'Nam (男) ↔ Nữ (女)', noteEn: 'Male (男) ↔ Female (女)' },
  { a: '父', b: '母', noteVi: 'Cha (父) ↔ Mẹ (母)', noteEn: 'Father (父) ↔ Mother (母)' },
  { a: '兄', b: '弟', noteVi: 'Anh trai (兄) ↔ Em trai (弟)', noteEn: 'Older brother (兄) ↔ Younger brother (弟)' },
  { a: '姉', b: '妹', noteVi: 'Chị gái (姉) ↔ Em gái (妹)', noteEn: 'Older sister (姉) ↔ Younger sister (妹)' },
  { a: '天', b: '地', noteVi: 'Trời (天) ↔ Đất (地)', noteEn: 'Heaven (天) ↔ Earth (地)' },
  { a: '山', b: '川', noteVi: 'Núi (山) ↔ Sông (川)', noteEn: 'Mountain (山) ↔ River (川)' },
  { a: '昼', b: '夜', noteVi: 'Ban ngày (昼) ↔ Ban đêm (夜)', noteEn: 'Daytime (昼) ↔ Night (夜)' },
  { a: '朝', b: '晩', noteVi: 'Buổi sáng (朝) ↔ Buổi tối (晩)', noteEn: 'Morning (朝) ↔ Evening (晩)' },
  { a: '朝', b: '夕', noteVi: 'Sáng sớm (朝) ↔ Chiều tà (夕)', noteEn: 'Morning (朝) ↔ Dusk (夕)' },
  { a: '春', b: '秋', noteVi: 'Mùa xuân (春) ↔ Mùa thu (秋)', noteEn: 'Spring (春) ↔ Autumn (秋)' },
  { a: '夏', b: '冬', noteVi: 'Mùa hạ (夏) ↔ Mùa đông (冬)', noteEn: 'Summer (夏) ↔ Winter (冬)' },
  { a: '温', b: '冷', noteVi: 'Ấm áp (温) ↔ Lạnh lẽo (冷)', noteEn: 'Warm (温) ↔ Cold (冷)' },
  { a: '暑', b: '寒', noteVi: 'Nóng nực (暑) ↔ Giá rét (寒)', noteEn: 'Hot weather (暑) ↔ Cold weather (寒)' },
  { a: '乾', b: '湿', noteVi: 'Khô ráo (乾) ↔ Ẩm ướt (湿)', noteEn: 'Dry (乾) ↔ Damp (湿)' },
  { a: '生', b: '死', noteVi: 'Sống (生) ↔ Chết (死)', noteEn: 'Life (生) ↔ Death (死)' },
  { a: '始', b: '終', noteVi: 'Bắt đầu (始) ↔ Kết thúc (終)', noteEn: 'Begin (始) ↔ End (終)' },
  { a: '発', b: '着', noteVi: 'Khởi hành (発) ↔ Đến nơi (着)', noteEn: 'Depart (発) ↔ Arrive (着)' },
  { a: '増', b: '減', noteVi: 'Tăng (増) ↔ Giảm (減)', noteEn: 'Increase (増) ↔ Decrease (減)' },
  { a: '加', b: '減', noteVi: 'Thêm vào (加) ↔ Bớt đi (減)', noteEn: 'Add (加) ↔ Subtract (減)' },
  { a: '買', b: '売', noteVi: 'Mua (買) ↔ Bán (売)', noteEn: 'Buy (買) ↔ Sell (売)' },
  { a: '貸', b: '借', noteVi: 'Cho mượn (貸) ↔ Đi mượn (借)', noteEn: 'Lend (貸) ↔ Borrow (借)' },
  { a: '問', b: '答', noteVi: 'Hỏi (問) ↔ Đáp (答)', noteEn: 'Question (問) ↔ Answer (答)' },
  { a: '教', b: '習', noteVi: 'Dạy (教) ↔ Học tập (習)', noteEn: 'Teach (教) ↔ Learn (習)' },
  { a: '勝', b: '敗', noteVi: 'Thắng (勝) ↔ Thua (敗)', noteEn: 'Win (勝) ↔ Lose (敗)' },
  { a: '好', b: '嫌', noteVi: 'Thích (好) ↔ Ghét (嫌)', noteEn: 'Like (好) ↔ Dislike (嫌)' },
  { a: '喜', b: '悲', noteVi: 'Vui mừng (喜) ↔ Buồn bã (悲)', noteEn: 'Joy (喜) ↔ Sorrow (悲)' },
  { a: '笑', b: '泣', noteVi: 'Cười (笑) ↔ Khóc (泣)', noteEn: 'Laugh (笑) ↔ Cry (泣)' },
  { a: '愛', b: '憎', noteVi: 'Yêu thương (愛) ↔ Căm ghét (憎)', noteEn: 'Love (愛) ↔ Hate (憎)' },
  { a: '動', b: '静', noteVi: 'Chuyển động (動) ↔ Tĩnh lặng (静)', noteEn: 'Motion (動) ↔ Stillness (静)' },
  { a: '起', b: '寝', noteVi: 'Thức dậy (起) ↔ Đi ngủ (寝)', noteEn: 'Wake (起) ↔ Sleep (寝)' },
  { a: '働', b: '休', noteVi: 'Làm việc (働) ↔ Nghỉ ngơi (休)', noteEn: 'Work (働) ↔ Rest (休)' },
  { a: '進', b: '退', noteVi: 'Tiến tới (進) ↔ Lùi lại (退)', noteEn: 'Advance (進) ↔ Retreat (退)' },
  { a: '押', b: '引', noteVi: 'Đẩy (押) ↔ Kéo (引)', noteEn: 'Push (押) ↔ Pull (引)' },
  { a: '曲', b: '直', noteVi: 'Cong (曲) ↔ Thẳng (直)', noteEn: 'Curved (曲) ↔ Straight (直)' },
  { a: '縦', b: '横', noteVi: 'Chiều dọc (縦) ↔ Chiều ngang (横)', noteEn: 'Vertical (縦) ↔ Horizontal (横)' },
  { a: '表', b: '裏', noteVi: 'Mặt trước (表) ↔ Mặt sau (裏)', noteEn: 'Surface (表) ↔ Backside (裏)' },
  { a: '本', b: '末', noteVi: 'Gốc rễ (本) ↔ Ngọn ngành/Cuối (末)', noteEn: 'Root/Origin (本) ↔ Tip/End (末)' },
  { a: '有', b: '無', noteVi: 'Có (有) ↔ Không (無)', noteEn: 'Exist (有) ↔ Nothing (無)' },
  { a: '正', b: '誤', noteVi: 'Chính xác (正) ↔ Sai sót (誤)', noteEn: 'Correct (正) ↔ Error (誤)' },
  { a: '真', b: '偽', noteVi: 'Chân thật (真) ↔ Giả dối (偽)', noteEn: 'True (真) ↔ False (偽)' },
  { a: '善', b: '悪', noteVi: 'Thiện (善) ↔ Ác (悪)', noteEn: 'Goodness (善) ↔ Evil (悪)' },
  { a: '公', b: '私', noteVi: 'Công cộng (公) ↔ Cá nhân (私)', noteEn: 'Public (公) ↔ Private (私)' },
  { a: '貧', b: '富', noteVi: 'Nghèo (貧) ↔ Giàu (富)', noteEn: 'Poor (貧) ↔ Wealthy (富)' },
  { a: '難', b: '易', noteVi: 'Khó khăn (難) ↔ Dễ dàng (易)', noteEn: 'Difficult (難) ↔ Easy (易)' },
  { a: '苦', b: '楽', noteVi: 'Gian khổ (苦) ↔ Vui sướng/Nhàn (楽)', noteEn: 'Hardship (苦) ↔ Pleasure/Ease (楽)' },
  { a: '安', b: '危', noteVi: 'An toàn (安) ↔ Nguy hiểm (危)', noteEn: 'Safe (安) ↔ Dangerous (危)' },
  { a: '優', b: '劣', noteVi: 'Ưu tú (優) ↔ Kém cỏi (劣)', noteEn: 'Superior (優) ↔ Inferior (劣)' },
  { a: '昇', b: '降', noteVi: 'Thăng/Lên (昇) ↔ Giáng/Xuống (降)', noteEn: 'Ascend (昇) ↔ Descend (降)' },
  { a: '繁', b: '簡', noteVi: 'Phồn tạp (繁) ↔ Đơn giản (簡)', noteEn: 'Complex (繁) ↔ Simple (簡)' },
  { a: '合', b: '分', noteVi: 'Hợp lại (合) ↔ Chia tách (分)', noteEn: 'Unite (合) ↔ Divide (分)' },
  { a: '集', b: '散', noteVi: 'Tập trung (集) ↔ Phân tán (散)', noteEn: 'Gather (集) ↔ Scatter (散)' },
  { a: '固', b: '軟', noteVi: 'Cứng (固) ↔ Mềm (軟)', noteEn: 'Hard (固) ↔ Soft (軟)' },
  { a: '美', b: '醜', noteVi: 'Đẹp đẽ (美) ↔ Xấu xí (醜)', noteEn: 'Beautiful (美) ↔ Ugly (醜)' },
  { a: '与', b: '受', noteVi: 'Trao tặng (与) ↔ Tiếp nhận (受)', noteEn: 'Bestow (与) ↔ Receive (受)' },
  { a: '輸', b: '入', noteVi: 'Xuất/Chở (輸) ↔ Nhập vào (入)', noteEn: 'Transport/Export (輸) ↔ Enter/Import (入)' },
  { a: '起', b: '終', noteVi: 'Khởi phát (起) ↔ Kết thúc (終)', noteEn: 'Originate (起) ↔ Terminate (終)' },
  { a: '実', b: '虚', noteVi: 'Thực tế (実) ↔ Hư ảo (虚)', noteEn: 'Real (実) ↔ Empty/Unreal (虚)' },
  { a: '満', b: '空', noteVi: 'Đầy đủ (満) ↔ Trống rỗng (空)', noteEn: 'Full (満) ↔ Empty (空)' },
  { a: '黒', b: '白', noteVi: 'Đen (黒) ↔ Trắng (白)', noteEn: 'Black (黒) ↔ White (白)' },
  { a: '昼', b: '夕', noteVi: 'Trưa/Ngày (昼) ↔ Chiều tối (夕)', noteEn: 'Noon (昼) ↔ Evening (夕)' },
  { a: '親', b: '子', noteVi: 'Cha mẹ (親) ↔ Con cái (子)', noteEn: 'Parent (親) ↔ Child (子)' },
];

const ANTONYM_INDEX = new Map<string, KanjiAntonymDef[]>();
for (const p of RAW_ANTONYM_PAIRS) {
  const listA = ANTONYM_INDEX.get(p.a) ?? [];
  if (!listA.some((x) => x.char === p.b)) {
    listA.push({ char: p.b, noteVi: p.noteVi, noteEn: p.noteEn });
    ANTONYM_INDEX.set(p.a, listA);
  }
  const listB = ANTONYM_INDEX.get(p.b) ?? [];
  if (!listB.some((x) => x.char === p.a)) {
    listB.push({ char: p.a, noteVi: p.noteVi, noteEn: p.noteEn });
    ANTONYM_INDEX.set(p.b, listB);
  }
}

export function getAntonymsForChar(char: string): KanjiAntonymDef[] {
  return ANTONYM_INDEX.get(char) ?? [];
}

interface ComponentLexMeta {
  normalizedKey: string;
  meaningVi: string;
  meaningEn: string;
}

export const COMPONENT_GLYPH_META: Record<string, ComponentLexMeta> = {
  亻: { normalizedKey: '人', meaningVi: 'Người (Nhân đứng)', meaningEn: 'Person' },
  人: { normalizedKey: '人', meaningVi: 'Con người (Nhân)', meaningEn: 'Human' },
  氵: { normalizedKey: '水', meaningVi: 'Nước (Thủy)', meaningEn: 'Water' },
  水: { normalizedKey: '水', meaningVi: 'Dòng nước (Thủy)', meaningEn: 'Water' },
  木: { normalizedKey: '木', meaningVi: 'Cây cối (Mộc)', meaningEn: 'Tree / Wood' },
  日: { normalizedKey: '日', meaningVi: 'Mặt trời / Ngày (Nhật)', meaningEn: 'Sun / Day' },
  月: { normalizedKey: '月', meaningVi: 'Mặt trăng / Tháng (Nguyệt)', meaningEn: 'Moon / Body' },
  口: { normalizedKey: '口', meaningVi: 'Miệng / Lối mở (Khẩu)', meaningEn: 'Mouth / Opening' },
  目: { normalizedKey: '目', meaningVi: 'Con mắt (Mục)', meaningEn: 'Eye' },
  耳: { normalizedKey: '耳', meaningVi: 'Đôi tai (Nhĩ)', meaningEn: 'Ear' },
  言: { normalizedKey: '言', meaningVi: 'Lời nói (Ngôn)', meaningEn: 'Speech / Word' },
  訁: { normalizedKey: '言', meaningVi: 'Lời nói (Ngôn)', meaningEn: 'Speech' },
  扌: { normalizedKey: '手', meaningVi: 'Bàn tay (Thủ)', meaningEn: 'Hand / Action' },
  手: { normalizedKey: '手', meaningVi: 'Bàn tay (Thủ)', meaningEn: 'Hand' },
  忄: { normalizedKey: '心', meaningVi: 'Tâm trạng (Tâm đứng)', meaningEn: 'Heart / Emotion' },
  心: { normalizedKey: '心', meaningVi: 'Trái tim (Tâm)', meaningEn: 'Heart / Mind' },
  火: { normalizedKey: '火', meaningVi: 'Ngọn lửa (Hỏa)', meaningEn: 'Fire' },
  灬: { normalizedKey: '火', meaningVi: 'Ngọn lửa dưới (Hỏa)', meaningEn: 'Fire / Heat' },
  土: { normalizedKey: '土', meaningVi: 'Đất đai (Thổ)', meaningEn: 'Earth / Soil' },
  金: { normalizedKey: '金', meaningVi: 'Kim loại / Tiền (Kim)', meaningEn: 'Metal / Gold' },
  女: { normalizedKey: '女', meaningVi: 'Phụ nữ (Nữ)', meaningEn: 'Woman' },
  子: { normalizedKey: '子', meaningVi: 'Trẻ em (Tử)', meaningEn: 'Child' },
  力: { normalizedKey: '力', meaningVi: 'Sức lực (Lực)', meaningEn: 'Power' },
  田: { normalizedKey: '田', meaningVi: 'Ruộng đồng (Điền)', meaningEn: 'Rice field' },
  門: { normalizedKey: '門', meaningVi: 'Cánh cổng (Môn)', meaningEn: 'Gate' },
  辶: { normalizedKey: '辶', meaningVi: 'Di chuyển (Sước)', meaningEn: 'Walk / Motion' },
  彳: { normalizedKey: '彳', meaningVi: 'Bước chân (Xích)', meaningEn: 'Step / Street' },
  宀: { normalizedKey: '宀', meaningVi: 'Mái nhà (Miên)', meaningEn: 'Roof / Shelter' },
  广: { normalizedKey: '广', meaningVi: 'Mái hiên (Nghiễm)', meaningEn: 'Building / Shelter' },
  艹: { normalizedKey: '艹', meaningVi: 'Thảo mộc (Thảo)', meaningEn: 'Grass / Plant' },
  竹: { normalizedKey: '竹', meaningVi: 'Tre trúc (Trúc)', meaningEn: 'Bamboo' },
  糸: { normalizedKey: '糸', meaningVi: 'Sợi chỉ (Mịch)', meaningEn: 'Thread / Link' },
  貝: { normalizedKey: '貝', meaningVi: 'Tiền vỏ sò / Tài sản (Bối)', meaningEn: 'Shell / Wealth' },
  車: { normalizedKey: '車', meaningVi: 'Xe cộ (Xa)', meaningEn: 'Vehicle / Wheel' },
  馬: { normalizedKey: '馬', meaningVi: 'Con ngựa (Mã)', meaningEn: 'Horse' },
  雨: { normalizedKey: '雨', meaningVi: 'Cơn mưa / Thời tiết (Vũ)', meaningEn: 'Rain / Sky' },
  山: { normalizedKey: '山', meaningVi: 'Ngọn núi (Sơn)', meaningEn: 'Mountain' },
  石: { normalizedKey: '石', meaningVi: 'Hòn đá (Thạch)', meaningEn: 'Stone / Rock' },
  刀: { normalizedKey: '刀', meaningVi: 'Con dao (Đao)', meaningEn: 'Blade / Cut' },
  刂: { normalizedKey: '刀', meaningVi: 'Con dao đứng (Đao)', meaningEn: 'Blade' },
  禾: { normalizedKey: '禾', meaningVi: 'Lúa ngũ cốc (Hòa)', meaningEn: 'Grain' },
  米: { normalizedKey: '米', meaningVi: 'Hạt gạo (Mễ)', meaningEn: 'Rice' },
  飠: { normalizedKey: '食', meaningVi: 'Thức ăn (Thực)', meaningEn: 'Food' },
  食: { normalizedKey: '食', meaningVi: 'Ăn uống (Thực)', meaningEn: 'Food / Eat' },
  王: { normalizedKey: '玉', meaningVi: 'Ngọc quý (Ngọc/Vương)', meaningEn: 'Jade / King' },
  玉: { normalizedKey: '玉', meaningVi: 'Viên ngọc (Ngọc)', meaningEn: 'Jade' },
  足: { normalizedKey: '足', meaningVi: 'Bàn chân (Túc)', meaningEn: 'Foot' },
  立: { normalizedKey: '立', meaningVi: 'Đứng thẳng (Lập)', meaningEn: 'Stand' },
  車2: { normalizedKey: '車', meaningVi: 'Xe cộ (Xa)', meaningEn: 'Vehicle' },
  病: { normalizedKey: '疒', meaningVi: 'Bệnh tật (Nạch)', meaningEn: 'Illness' },
  疒: { normalizedKey: '疒', meaningVi: 'Bệnh tật (Nạch)', meaningEn: 'Illness' },
  本: { normalizedKey: '本', meaningVi: 'Gốc rễ (Bản)', meaningEn: 'Root / Base' },
  寺: { normalizedKey: '寺', meaningVi: 'Ngôi chùa (Tự)', meaningEn: 'Temple' },
  青: { normalizedKey: '青', meaningVi: 'Xanh trong (Thanh)', meaningEn: 'Blue / Pure' },
  吾: { normalizedKey: '吾', meaningVi: 'Ta / Bản thân (Ngô)', meaningEn: 'Self' },
  舌: { normalizedKey: '舌', meaningVi: 'Cái lưỡi (Thiệt)', meaningEn: 'Tongue' },
  昔: { normalizedKey: '昔', meaningVi: 'Ngày xưa (Tích)', meaningEn: 'Past' },
  代: { normalizedKey: '代', meaningVi: 'Thay thế (Đại)', meaningEn: 'Substitute / Era' },
  乍: { normalizedKey: '乍', meaningVi: 'Làm / Thoắt (Sạ)', meaningEn: 'Craft / Moment' },
  売: { normalizedKey: '売', meaningVi: 'Bán ra (Mại)', meaningEn: 'Sell' },
  動: { normalizedKey: '動', meaningVi: 'Chuyển động (Động)', meaningEn: 'Move' },
  分: { normalizedKey: '分', meaningVi: 'Chia tách (Phân)', meaningEn: 'Divide' },
  可: { normalizedKey: '可', meaningVi: 'Có thể (Khả)', meaningEn: 'Possible' },
  古: { normalizedKey: '古', meaningVi: 'Xưa cũ (Cổ)', meaningEn: 'Ancient' },
  生: { normalizedKey: '生', meaningVi: 'Sinh sôi (Sinh)', meaningEn: 'Life' },
  正: { normalizedKey: '正', meaningVi: 'Chính thẳng (Chính)', meaningEn: 'Correct' },
  白: { normalizedKey: '白', meaningVi: 'Trắng sáng (Bạch)', meaningEn: 'White' },
  工: { normalizedKey: '工', meaningVi: 'Thợ thủ công (Công)', meaningEn: 'Craft' },
  交: { normalizedKey: '交', meaningVi: 'Giao nhau (Giao)', meaningEn: 'Mix / Exchange' },
  同: { normalizedKey: '同', meaningVi: 'Cùng nhau (Đồng)', meaningEn: 'Same' },
  主: { normalizedKey: '主', meaningVi: 'Chủ chốt (Chủ)', meaningEn: 'Main / Host' },
  方: { normalizedKey: '方', meaningVi: 'Phương hướng (Phương)', meaningEn: 'Direction' },
  元: { normalizedKey: '元', meaningVi: 'Khởi nguồn (Nguyên)', meaningEn: 'Origin' },
  中: { normalizedKey: '中', meaningVi: 'Ở giữa (Trung)', meaningEn: 'Center' },
  少: { normalizedKey: '少', meaningVi: 'Ít nhỏ (Thiểu)', meaningEn: 'Few / Small' },
  里: { normalizedKey: '里', meaningVi: 'Làng quê (Lý)', meaningEn: 'Village' },
  京: { normalizedKey: '京', meaningVi: 'Kinh đô (Kinh)', meaningEn: 'Capital' },
  非: { normalizedKey: '非', meaningVi: 'Trái ngược (Phi)', meaningEn: 'Non-' },
  十: { normalizedKey: '十', meaningVi: 'Số mười / Giao (Thập)', meaningEn: 'Ten / Cross' },
  儿: { normalizedKey: '儿', meaningVi: 'Đôi chân người (Nhân đi)', meaningEn: 'Human legs' },
  才: { normalizedKey: '才', meaningVi: 'Then cài / Tài năng (Tài)', meaningEn: 'Latch / Talent' },
  欠: { normalizedKey: '欠', meaningVi: 'Há miệng / Thiếu (Khiếm)', meaningEn: 'Yawn / Lack' },
  玉2: { normalizedKey: '玉', meaningVi: 'Ngọc quý', meaningEn: 'Jade' },
  囗: { normalizedKey: '囗', meaningVi: 'Vòng vây biên giới (Vi)', meaningEn: 'Enclosure' },
  寸: { normalizedKey: '寸', meaningVi: 'Bàn tay đo đạc (Thốn)', meaningEn: 'Hand / Measure' },
  各: { normalizedKey: '各', meaningVi: 'Mỗi / Riêng (Các)', meaningEn: 'Each' },
  令: { normalizedKey: '令', meaningVi: 'Mệnh lệnh (Lệnh)', meaningEn: 'Command' },
  見: { normalizedKey: '見', meaningVi: 'Nhìn thấy (Kiến)', meaningEn: 'See' },
  音: { normalizedKey: '音', meaningVi: 'Âm thanh (Âm)', meaningEn: 'Sound' },
  十2: { normalizedKey: '十', meaningVi: 'Mười', meaningEn: 'Ten' },
  礻: { normalizedKey: '示', meaningVi: 'Tế lễ / Thần linh (Thị)', meaningEn: 'Altar / Spirit' },
  示: { normalizedKey: '示', meaningVi: 'Tế lễ / Chỉ thị (Thị)', meaningEn: 'Show / Spirit' },
  衤: { normalizedKey: '衣', meaningVi: 'Y phục (Y)', meaningEn: 'Clothing' },
  衣: { normalizedKey: '衣', meaningVi: 'Áo quần (Y)', meaningEn: 'Clothing' },
  夕: { normalizedKey: '夕', meaningVi: 'Buổi tối (Tịch)', meaningEn: 'Evening' },
  牛: { normalizedKey: '牛', meaningVi: 'Con trâu/bò (Ngưu)', meaningEn: 'Cow / Ox' },
  八: { normalizedKey: '八', meaningVi: 'Chia tách / Số tám (Bát)', meaningEn: 'Divide / Eight' },
  首: { normalizedKey: '首', meaningVi: 'Cái đầu / Dẫn đầu (Thủ)', meaningEn: 'Head / Lead' },
  云: { normalizedKey: '云', meaningVi: 'Mây / Lời nói (Vân)', meaningEn: 'Cloud / Speak' },
  完: { normalizedKey: '完', meaningVi: 'Hoàn chỉnh (Hoàn)', meaningEn: 'Complete' },
  阝: { normalizedKey: '阜', meaningVi: 'Gò đất / Thành lũy (Phụ/Ấp)', meaningEn: 'Mound / City' },
  建: { normalizedKey: '建', meaningVi: 'Xây dựng (Kiến)', meaningEn: 'Build' },
  幵: { normalizedKey: '幵', meaningVi: 'Bằng phẳng / Mài (Kiên)', meaningEn: 'Even / Polish' },
  敬: { normalizedKey: '敬', meaningVi: 'Tôn kính / Cảnh giác (Kính)', meaningEn: 'Respect / Alert' },
  永: { normalizedKey: '永', meaningVi: 'Vĩnh cửu / Dài (Vĩnh)', meaningEn: 'Eternity' },
  先: { normalizedKey: '先', meaningVi: 'Đi trước (Tiên)', meaningEn: 'Ahead / First' },
  艮: { normalizedKey: '艮', meaningVi: 'Cứng vững / Gốc (Cấn)', meaningEn: 'Firm / Root' },
  七: { normalizedKey: '七', meaningVi: 'Số bảy / Cắt (Thất)', meaningEn: 'Seven' },
  合: { normalizedKey: '合', meaningVi: 'Hợp lại (Hợp)', meaningEn: 'Fit / Unite' },
  亡: { normalizedKey: '亡', meaningVi: 'Mất đi / Vội (Vong)', meaningEn: 'Lost / Rush' },
  甬: { normalizedKey: '甬', meaningVi: 'Thông suốt (Dũng)', meaningEn: 'Pass through' },
  周: { normalizedKey: '周', meaningVi: 'Chu kỳ / Vòng quanh (Chu)', meaningEn: 'Cycle' },
  己: { normalizedKey: '己', meaningVi: 'Tự thân (Kỷ)', meaningEn: 'Self' },
  昆: { normalizedKey: '昆', meaningVi: 'Cùng nhau / Hòa (Côn)', meaningEn: 'Together / Blend' },
  昏: { normalizedKey: '昏', meaningVi: 'Chiều tối (Hôn)', meaningEn: 'Dusk' },
  曽: { normalizedKey: '曽', meaningVi: 'Tầng lớp / Tăng (Tăng)', meaningEn: 'Layer' },
  咸: { normalizedKey: '咸', meaningVi: 'Tất cả / Giảm (Hàm)', meaningEn: 'All / Reduce' },
  歹: { normalizedKey: '歹', meaningVi: 'Xương tàn / Sót (Ngạt)', meaningEn: 'Remains / Decay' },
  戔: { normalizedKey: '戔', meaningVi: 'Nhỏ ít (Tiên)', meaningEn: 'Small / Shallow' },
  聖: { normalizedKey: '聖', meaningVi: 'Thánh nhân', meaningEn: 'Sage' },
  圣: { normalizedKey: '圣', meaningVi: 'Trục sợi / Thông qua (Kinh)', meaningEn: 'Warp / Pass' },
  叚: { normalizedKey: '叚', meaningVi: 'Mượn tạm (Giả)', meaningEn: 'Borrow' },
  反: { normalizedKey: '反', meaningVi: 'Lật ngược (Phản)', meaningEn: 'Reverse' },
  丙: { normalizedKey: '丙', meaningVi: 'Sáng / Bính', meaningEn: 'Third / Bright' },
  斤: { normalizedKey: '斤', meaningVi: 'Cái rìu / Cân (Cân)', meaningEn: 'Axe / Near' },
  袁: { normalizedKey: '袁', meaningVi: 'Áo dài / Xa (Viên)', meaningEn: 'Robe / Far' },
  隹: { normalizedKey: '隹', meaningVi: 'Chim đuôi ngắn (Chuy)', meaningEn: 'Short-tailed bird' },
  ヨ: { normalizedKey: '彐', meaningVi: 'Bàn tay nắm/quét (Ký)', meaningEn: 'Hand / Sweep' },
  巾: { normalizedKey: '巾', meaningVi: 'Tấm vải / Khăn (Cân)', meaningEn: 'Cloth' },
  化: { normalizedKey: '化', meaningVi: 'Biến hóa (Hóa)', meaningEn: 'Transform' },
  楽: { normalizedKey: '楽', meaningVi: 'Vui vẻ / Thoải mái (Lạc)', meaningEn: 'Comfort / Music' },
  氏: { normalizedKey: '氏', meaningVi: 'Dòng họ / Mượt (Thị)', meaningEn: 'Clan / Sheet' },
  者: { normalizedKey: '者', meaningVi: 'Người / Vật (Giả)', meaningEn: 'Person / Agent' },
  占: { normalizedKey: '占', meaningVi: 'Chiếm / Bày (Chiếm)', meaningEn: 'Occupy / Point' },
  申: { normalizedKey: '申', meaningVi: 'Duỗi dài / Thần (Thân)', meaningEn: 'Extend / Spirit' },
  辰: { normalizedKey: '辰', meaningVi: 'Rung chuyển / Sáng (Thần)', meaningEn: 'Shake / Quake' },
  求: { normalizedKey: '求', meaningVi: 'Tìm cầu (Cầu)', meaningEn: 'Seek' },
  央: { normalizedKey: '央', meaningVi: 'Trung tâm (Ương)', meaningEn: 'Center' },
  由: { normalizedKey: '由', meaningVi: 'Nguyên do (Do)', meaningEn: 'Reason' },
  取: { normalizedKey: '取', meaningVi: 'Lấy được (Thủ)', meaningEn: 'Take' },
  折: { normalizedKey: '折', meaningVi: 'Gấp / Bẻ (Chiết)', meaningEn: 'Fold / Break' },
  建2: { normalizedKey: '建', meaningVi: 'Dựng lên', meaningEn: 'Erect' },
  豆: { normalizedKey: '豆', meaningVi: 'Hạt đậu / Chén lễ (Đậu)', meaningEn: 'Bean / Vessel' },
  頁: { normalizedKey: '頁', meaningVi: 'Cái đầu / Trang giấy (Hiệt)', meaningEn: 'Head / Page' },
};

const CURATED_DECOMPOSITIONS: Record<
  string,
  { glyph: string; role: ComponentRole; meaningVi?: string; meaningEn?: string }[]
> = {
  休: [
    { glyph: '亻', role: 'radical' },
    { glyph: '木', role: 'semantic' },
  ],
  体: [
    { glyph: '亻', role: 'radical' },
    { glyph: '本', role: 'semantic' },
  ],
  明: [
    { glyph: '日', role: 'radical' },
    { glyph: '月', role: 'semantic' },
  ],
  好: [
    { glyph: '女', role: 'radical' },
    { glyph: '子', role: 'semantic' },
  ],
  男: [
    { glyph: '田', role: 'radical' },
    { glyph: '力', role: 'semantic' },
  ],
  森: [
    { glyph: '木', role: 'radical', meaningVi: 'Cây cối (nhân 3)', meaningEn: 'Trees (x3)' },
  ],
  林: [
    { glyph: '木', role: 'radical', meaningVi: 'Cây cối (song mộc)', meaningEn: 'Trees (x2)' },
  ],
  時: [
    { glyph: '日', role: 'radical' },
    { glyph: '寺', role: 'phonetic' },
  ],
  持: [
    { glyph: '扌', role: 'radical' },
    { glyph: '寺', role: 'phonetic' },
  ],
  待: [
    { glyph: '彳', role: 'radical' },
    { glyph: '寺', role: 'phonetic' },
  ],
  特: [
    { glyph: '牛', role: 'radical', meaningVi: 'Con trâu (Ngưu)', meaningEn: 'Cow / Bull' },
    { glyph: '寺', role: 'phonetic' },
  ],
  清: [
    { glyph: '氵', role: 'radical' },
    { glyph: '青', role: 'phonetic' },
  ],
  晴: [
    { glyph: '日', role: 'radical' },
    { glyph: '青', role: 'phonetic' },
  ],
  静: [
    { glyph: '青', role: 'phonetic' },
    { glyph: '争', role: 'semantic', meaningVi: 'Tranh giành / Giữ tĩnh', meaningEn: 'Contend / Quiet' },
  ],
  精: [
    { glyph: '米', role: 'radical' },
    { glyph: '青', role: 'phonetic' },
  ],
  請: [
    { glyph: '言', role: 'radical' },
    { glyph: '青', role: 'phonetic' },
  ],
  語: [
    { glyph: '言', role: 'radical' },
    { glyph: '吾', role: 'phonetic' },
    { glyph: '口', role: 'semantic' },
  ],
  話: [
    { glyph: '言', role: 'radical' },
    { glyph: '舌', role: 'semantic' },
  ],
  読: [
    { glyph: '言', role: 'radical' },
    { glyph: '売', role: 'phonetic' },
  ],
  記: [
    { glyph: '言', role: 'radical' },
    { glyph: '己', role: 'phonetic', meaningVi: 'Kỷ (bản thân)', meaningEn: 'Self' },
  ],
  説: [
    { glyph: '言', role: 'radical' },
    { glyph: '兌', role: 'phonetic', meaningVi: 'Đoái (thông suốt)', meaningEn: 'Exchange / Speak' },
  ],
  計: [
    { glyph: '言', role: 'radical' },
    { glyph: '十', role: 'semantic' },
  ],
  信: [
    { glyph: '亻', role: 'radical' },
    { glyph: '言', role: 'semantic' },
  ],
  聞: [
    { glyph: '門', role: 'frame' },
    { glyph: '耳', role: 'radical' },
  ],
  問: [
    { glyph: '門', role: 'frame' },
    { glyph: '口', role: 'radical' },
  ],
  間: [
    { glyph: '門', role: 'radical' },
    { glyph: '日', role: 'semantic' },
  ],
  開: [
    { glyph: '門', role: 'radical' },
    { glyph: '开', role: 'semantic', meaningVi: 'Hai tay mở then', meaningEn: 'Two hands opening bar' },
  ],
  閉: [
    { glyph: '門', role: 'radical' },
    { glyph: '才', role: 'semantic' },
  ],
  関: [
    { glyph: '門', role: 'radical' },
    { glyph: '天', role: 'semantic', meaningVi: 'Then gài ngang', meaningEn: 'Crossbar' },
  ],
  見: [
    { glyph: '目', role: 'radical' },
    { glyph: '儿', role: 'semantic' },
  ],
  親: [
    { glyph: '立', role: 'semantic' },
    { glyph: '木', role: 'semantic' },
    { glyph: '見', role: 'radical' },
  ],
  新: [
    { glyph: '立', role: 'semantic' },
    { glyph: '木', role: 'semantic' },
    { glyph: '斤', role: 'radical', meaningVi: 'Cái rìu (Cân)', meaningEn: 'Axe' },
  ],
  古: [
    { glyph: '十', role: 'semantic' },
    { glyph: '口', role: 'radical' },
  ],
  固: [
    { glyph: '囗', role: 'frame' },
    { glyph: '古', role: 'phonetic' },
  ],
  湖: [
    { glyph: '氵', role: 'radical' },
    { glyph: '古', role: 'phonetic' },
    { glyph: '月', role: 'semantic' },
  ],
  海: [
    { glyph: '氵', role: 'radical' },
    { glyph: '毎', role: 'phonetic', meaningVi: 'Mỗi (thanh phù)', meaningEn: 'Every (phonetic)' },
  ],
  校: [
    { glyph: '木', role: 'radical' },
    { glyph: '交', role: 'phonetic' },
  ],
  村: [
    { glyph: '木', role: 'radical' },
    { glyph: '寸', role: 'semantic' },
  ],
  本: [
    { glyph: '木', role: 'radical' },
    { glyph: '一', role: 'semantic', meaningVi: 'Nét chỉ gốc rễ', meaningEn: 'Root mark' },
  ],
  末: [
    { glyph: '木', role: 'radical' },
    { glyph: '一', role: 'semantic', meaningVi: 'Nét chỉ phần ngọn', meaningEn: 'Tip mark' },
  ],
  未: [
    { glyph: '木', role: 'radical' },
    { glyph: '一', role: 'semantic', meaningVi: 'Cành non phía trên', meaningEn: 'Young upper branch' },
  ],
  国: [
    { glyph: '囗', role: 'frame' },
    { glyph: '玉', role: 'semantic' },
  ],
  安: [
    { glyph: '宀', role: 'radical' },
    { glyph: '女', role: 'semantic' },
  ],
  字: [
    { glyph: '宀', role: 'radical' },
    { glyph: '子', role: 'semantic' },
  ],
  家: [
    { glyph: '宀', role: 'radical' },
    { glyph: '豕', role: 'semantic', meaningVi: 'Heo nuôi trong nhà (Thỉ)', meaningEn: 'Household pig' },
  ],
  室: [
    { glyph: '宀', role: 'radical' },
    { glyph: '至', role: 'phonetic', meaningVi: 'Chí (đến)', meaningEn: 'Arrive' },
  ],
  作: [
    { glyph: '亻', role: 'radical' },
    { glyph: '乍', role: 'phonetic' },
  ],
  昨: [
    { glyph: '日', role: 'radical' },
    { glyph: '乍', role: 'phonetic' },
  ],
  借: [
    { glyph: '亻', role: 'radical' },
    { glyph: '昔', role: 'phonetic' },
  ],
  貸: [
    { glyph: '代', role: 'phonetic' },
    { glyph: '貝', role: 'radical' },
  ],
  買: [
    { glyph: '罒', role: 'semantic', meaningVi: 'Lưới / Giỏ đựng', meaningEn: 'Net / Basket' },
    { glyph: '貝', role: 'radical' },
  ],
  働: [
    { glyph: '亻', role: 'radical' },
    { glyph: '動', role: 'semantic' },
  ],
  動: [
    { glyph: '重', role: 'phonetic', meaningVi: 'Trọng (nặng)', meaningEn: 'Heavy' },
    { glyph: '力', role: 'radical' },
  ],
  思: [
    { glyph: '田', role: 'semantic' },
    { glyph: '心', role: 'radical' },
  ],
  急: [
    { glyph: '心', role: 'radical' },
    { glyph: 'ヨ', role: 'semantic', meaningVi: 'Bàn tay nắm vội', meaningEn: 'Grasping hand' },
  ],
  悪: [
    { glyph: '亜', role: 'phonetic', meaningVi: 'Á (xếp sau)', meaningEn: 'Sub- / Asia' },
    { glyph: '心', role: 'radical' },
  ],
  暗: [
    { glyph: '日', role: 'radical' },
    { glyph: '音', role: 'phonetic' },
  ],
  意: [
    { glyph: '音', role: 'semantic' },
    { glyph: '心', role: 'radical' },
  ],
  飲: [
    { glyph: '飠', role: 'radical' },
    { glyph: '欠', role: 'semantic' },
  ],
  飯: [
    { glyph: '飠', role: 'radical' },
    { glyph: '反', role: 'phonetic', meaningVi: 'Phản (thanh phù)', meaningEn: 'Reverse (phonetic)' },
  ],
  館: [
    { glyph: '飠', role: 'radical' },
    { glyph: '官', role: 'phonetic', meaningVi: 'Quan (cơ quan)', meaningEn: 'Official hall' },
  ],
  駅: [
    { glyph: '馬', role: 'radical' },
    { glyph: '尺', role: 'phonetic', meaningVi: 'Xích (giản lược từ 睪)', meaningEn: 'Shinjitai of 睪' },
  ],
  電: [
    { glyph: '雨', role: 'radical' },
    { glyph: '申', role: 'semantic', meaningVi: 'Tia chớp vươn dài', meaningEn: 'Lightning bolt' },
  ],
  雪: [
    { glyph: '雨', role: 'radical' },
    { glyph: 'ヨ', role: 'semantic', meaningVi: 'Tay quét bông tuyết', meaningEn: 'Sweepable flakes' },
  ],
  雲: [
    { glyph: '雨', role: 'radical' },
    { glyph: '云', role: 'phonetic', meaningVi: 'Vân (mây cuộn)', meaningEn: 'Billowing cloud' },
  ],
  花: [
    { glyph: '艹', role: 'radical' },
    { glyph: '化', role: 'phonetic', meaningVi: 'Hóa (nở biến hóa)', meaningEn: 'Transform' },
  ],
  茶: [
    { glyph: '艹', role: 'radical' },
    { glyph: '人', role: 'semantic' },
    { glyph: '木', role: 'semantic' },
  ],
  薬: [
    { glyph: '艹', role: 'radical' },
    { glyph: '楽', role: 'phonetic', meaningVi: 'Lạc (dễ chịu / khỏi)', meaningEn: 'Comfort / Ease' },
  ],
  楽: [
    { glyph: '白', role: 'semantic' },
    { glyph: '木', role: 'radical' },
  ],
  何: [
    { glyph: '亻', role: 'radical' },
    { glyph: '可', role: 'phonetic' },
  ],
  河: [
    { glyph: '氵', role: 'radical' },
    { glyph: '可', role: 'phonetic' },
  ],
  荷: [
    { glyph: '艹', role: 'radical' },
    { glyph: '可', role: 'phonetic' },
  ],
  歌: [
    { glyph: '可', role: 'phonetic' },
    { glyph: '欠', role: 'radical' },
  ],
  住: [
    { glyph: '亻', role: 'radical' },
    { glyph: '主', role: 'phonetic' },
  ],
  注: [
    { glyph: '氵', role: 'radical' },
    { glyph: '主', role: 'phonetic' },
  ],
  柱: [
    { glyph: '木', role: 'radical' },
    { glyph: '主', role: 'phonetic' },
  ],
  駐: [
    { glyph: '馬', role: 'radical' },
    { glyph: '主', role: 'phonetic' },
  ],
  近: [
    { glyph: '斤', role: 'phonetic', meaningVi: 'Cận (thanh phù)', meaningEn: 'Axe (phonetic)' },
    { glyph: '辶', role: 'radical' },
  ],
  遠: [
    { glyph: '袁', role: 'phonetic', meaningVi: 'Viên (áo dài / xa)', meaningEn: 'Robe / Far' },
    { glyph: '辶', role: 'radical' },
  ],
  通: [
    { glyph: '甬', role: 'phonetic', meaningVi: 'Dũng (thông suốt)', meaningEn: 'Pass through' },
    { glyph: '辶', role: 'radical' },
  ],
  進: [
    { glyph: '隹', role: 'semantic', meaningVi: 'Chim tiến tới (Chuy)', meaningEn: 'Short-tailed bird' },
    { glyph: '辶', role: 'radical' },
  ],
  週: [
    { glyph: '周', role: 'phonetic', meaningVi: 'Chu (vòng tuần hoàn)', meaningEn: 'Cycle / Around' },
    { glyph: '辶', role: 'radical' },
  ],
  忘: [
    { glyph: '亡', role: 'phonetic', meaningVi: 'Vong (mất)', meaningEn: 'Lost' },
    { glyph: '心', role: 'radical' },
  ],
  忙: [
    { glyph: '忄', role: 'radical' },
    { glyph: '亡', role: 'phonetic', meaningVi: 'Vong (mất / bận)', meaningEn: 'Rush / Lost' },
  ],
  望: [
    { glyph: '亡', role: 'phonetic', meaningVi: 'Vong (ngóng xa)', meaningEn: 'Gaze far' },
    { glyph: '月', role: 'radical' },
  ],
  勝: [
    { glyph: '月', role: 'semantic' },
    { glyph: '力', role: 'radical' },
  ],
  理: [
    { glyph: '王', role: 'radical', meaningVi: 'Ngọc (chạm khắc)', meaningEn: 'Jade' },
    { glyph: '里', role: 'phonetic' },
  ],
  裏: [
    { glyph: '衣', role: 'radical', meaningVi: 'Áo lót trong (Y)', meaningEn: 'Garment lining' },
    { glyph: '里', role: 'phonetic' },
  ],
  紙: [
    { glyph: '糸', role: 'radical' },
    { glyph: '氏', role: 'phonetic', meaningVi: 'Thị (giấy mượt)', meaningEn: 'Smooth clan sheet' },
  ],
  低: [
    { glyph: '亻', role: 'radical' },
    { glyph: '氏', role: 'phonetic', meaningVi: 'Thị (thấp xuống)', meaningEn: 'Lower' },
  ],
  底: [
    { glyph: '广', role: 'radical' },
    { glyph: '氏', role: 'phonetic', meaningVi: 'Thị (đáy dưới)', meaningEn: 'Bottom' },
  ],
  景: [
    { glyph: '日', role: 'radical' },
    { glyph: '京', role: 'phonetic' },
  ],
  影: [
    { glyph: '景', role: 'phonetic', meaningVi: 'Cảnh (ánh sáng)', meaningEn: 'Scenery / Light' },
    { glyph: '彡', role: 'radical', meaningVi: 'Bóng đổ (Sam)', meaningEn: 'Shadow strokes' },
  ],
  涼: [
    { glyph: '氵', role: 'radical' },
    { glyph: '京', role: 'phonetic' },
  ],
  橋: [
    { glyph: '木', role: 'radical' },
    { glyph: '喬', role: 'phonetic', meaningVi: 'Kiều (vòm cao)', meaningEn: 'Tall arch' },
  ],
  鏡: [
    { glyph: '金', role: 'radical' },
    { glyph: '竟', role: 'phonetic', meaningVi: 'Cánh (soi rọi)', meaningEn: 'Boundary / Reflect' },
  ],
  銀: [
    { glyph: '金', role: 'radical' },
    { glyph: '艮', role: 'phonetic', meaningVi: 'Cấn (cứng sáng)', meaningEn: 'Firm sheen' },
  ],
  鉄: [
    { glyph: '金', role: 'radical' },
    { glyph: '失', role: 'phonetic', meaningVi: 'Thất (âm Hán 鉄)', meaningEn: 'Iron phonetic proxy' },
  ],
  町: [
    { glyph: '田', role: 'radical' },
    { glyph: '丁', role: 'phonetic', meaningVi: 'Đinh (ô phố)', meaningEn: 'City block' },
  ],
  停: [
    { glyph: '亻', role: 'radical' },
    { glyph: '亭', role: 'phonetic', meaningVi: 'Đình (trạm dừng)', meaningEn: 'Pavilion / Stop' },
    { glyph: '丁', role: 'phonetic' },
  ],
  冷: [
    { glyph: '冫', role: 'radical', meaningVi: 'Băng giá (Băng)', meaningEn: 'Ice' },
    { glyph: '令', role: 'phonetic' },
  ],
  零: [
    { glyph: '雨', role: 'radical' },
    { glyph: '令', role: 'phonetic' },
  ],
  領: [
    { glyph: '令', role: 'phonetic' },
    { glyph: '頁', role: 'radical', meaningVi: 'Đầu / Cổ (Hiệt)', meaningEn: 'Head / Neck' },
  ],
  情: [
    { glyph: '忄', role: 'radical' },
    { glyph: '青', role: 'phonetic' },
  ],
  会: [
    { glyph: '人', role: 'radical' },
    { glyph: '云', role: 'semantic' },
  ],
  社: [
    { glyph: '礻', role: 'radical' },
    { glyph: '土', role: 'semantic' },
  ],
  名: [
    { glyph: '夕', role: 'radical' },
    { glyph: '口', role: 'semantic' },
  ],
  半: [
    { glyph: '八', role: 'semantic' },
    { glyph: '牛', role: 'semantic' },
  ],
  分: [
    { glyph: '八', role: 'semantic' },
    { glyph: '刀', role: 'radical' },
  ],
  切: [
    { glyph: '七', role: 'phonetic' },
    { glyph: '刀', role: 'radical' },
  ],
  道: [
    { glyph: '首', role: 'semantic' },
    { glyph: '辶', role: 'radical' },
  ],
  病: [
    { glyph: '疒', role: 'radical' },
    { glyph: '丙', role: 'phonetic' },
  ],
  院: [
    { glyph: '阝', role: 'radical' },
    { glyph: '完', role: 'phonetic' },
  ],
  店: [
    { glyph: '广', role: 'radical' },
    { glyph: '占', role: 'phonetic' },
  ],
  点: [
    { glyph: '占', role: 'phonetic' },
    { glyph: '灬', role: 'radical' },
  ],
  財: [
    { glyph: '貝', role: 'radical' },
    { glyph: '才', role: 'phonetic' },
  ],
  材: [
    { glyph: '木', role: 'radical' },
    { glyph: '才', role: 'phonetic' },
  ],
  健: [
    { glyph: '亻', role: 'radical' },
    { glyph: '建', role: 'phonetic' },
  ],
  研: [
    { glyph: '石', role: 'radical' },
    { glyph: '幵', role: 'phonetic' },
  ],
  経: [
    { glyph: '糸', role: 'radical' },
    { glyph: '圣', role: 'phonetic' },
  ],
  軽: [
    { glyph: '車', role: 'radical' },
    { glyph: '圣', role: 'phonetic' },
  ],
  警: [
    { glyph: '敬', role: 'phonetic' },
    { glyph: '言', role: 'radical' },
  ],
  驚: [
    { glyph: '敬', role: 'phonetic' },
    { glyph: '馬', role: 'radical' },
  ],
  泳: [
    { glyph: '氵', role: 'radical' },
    { glyph: '永', role: 'phonetic' },
  ],
  洗: [
    { glyph: '氵', role: 'radical' },
    { glyph: '先', role: 'phonetic' },
  ],
  選: [
    { glyph: '先', role: 'phonetic' },
    { glyph: '辶', role: 'radical' },
  ],
  混: [
    { glyph: '氵', role: 'radical' },
    { glyph: '昆', role: 'phonetic' },
  ],
  婚: [
    { glyph: '女', role: 'radical' },
    { glyph: '昏', role: 'phonetic' },
  ],
  仮: [
    { glyph: '亻', role: 'radical' },
    { glyph: '反', role: 'phonetic' },
  ],
  暇: [
    { glyph: '日', role: 'radical' },
    { glyph: '叚', role: 'phonetic' },
  ],
  秋: [
    { glyph: '禾', role: 'radical' },
    { glyph: '火', role: 'semantic' },
  ],
  春: [
    { glyph: '艹', role: 'semantic' },
    { glyph: '日', role: 'radical' },
  ],
  答: [
    { glyph: '竹', role: 'radical' },
    { glyph: '合', role: 'phonetic' },
  ],
  泣: [
    { glyph: '氵', role: 'radical' },
    { glyph: '立', role: 'semantic' },
  ],
  増: [
    { glyph: '土', role: 'radical' },
    { glyph: '曽', role: 'phonetic' },
  ],
  減: [
    { glyph: '氵', role: 'radical' },
    { glyph: '咸', role: 'phonetic' },
  ],
  残: [
    { glyph: '歹', role: 'radical' },
    { glyph: '戔', role: 'phonetic' },
  ],
  続: [
    { glyph: '糸', role: 'radical' },
    { glyph: '売', role: 'phonetic' },
  ],
  神: [
    { glyph: '礻', role: 'radical' },
    { glyph: '申', role: 'phonetic' },
  ],
  振: [
    { glyph: '扌', role: 'radical' },
    { glyph: '辰', role: 'phonetic' },
  ],
  震: [
    { glyph: '雨', role: 'radical' },
    { glyph: '辰', role: 'phonetic' },
  ],
  球: [
    { glyph: '王', role: 'radical' },
    { glyph: '求', role: 'phonetic' },
  ],
  映: [
    { glyph: '日', role: 'radical' },
    { glyph: '央', role: 'phonetic' },
  ],
  英: [
    { glyph: '艹', role: 'radical' },
    { glyph: '央', role: 'phonetic' },
  ],
  油: [
    { glyph: '氵', role: 'radical' },
    { glyph: '由', role: 'phonetic' },
  ],
  抽: [
    { glyph: '扌', role: 'radical' },
    { glyph: '由', role: 'phonetic' },
  ],
  宙: [
    { glyph: '宀', role: 'radical' },
    { glyph: '由', role: 'phonetic' },
  ],
  趣: [
    { glyph: '走', role: 'radical', meaningVi: 'Chạy / Hướng về (Tẩu)', meaningEn: 'Run / Tend' },
    { glyph: '取', role: 'phonetic' },
  ],
  哲: [
    { glyph: '折', role: 'phonetic' },
    { glyph: '口', role: 'radical' },
  ],
  眼: [
    { glyph: '目', role: 'radical' },
    { glyph: '艮', role: 'phonetic' },
  ],
  退: [
    { glyph: '艮', role: 'phonetic' },
    { glyph: '辶', role: 'radical' },
  ],
  限: [
    { glyph: '阝', role: 'radical' },
    { glyph: '艮', role: 'phonetic' },
  ],
  根: [
    { glyph: '木', role: 'radical' },
    { glyph: '艮', role: 'phonetic' },
  ],
  暑: [
    { glyph: '日', role: 'radical' },
    { glyph: '者', role: 'phonetic' },
  ],
  都: [
    { glyph: '者', role: 'phonetic' },
    { glyph: '阝', role: 'radical' },
  ],
  諸: [
    { glyph: '言', role: 'radical' },
    { glyph: '者', role: 'phonetic' },
  ],
  緒: [
    { glyph: '糸', role: 'radical' },
    { glyph: '者', role: 'phonetic' },
  ],
  詩: [
    { glyph: '言', role: 'radical' },
    { glyph: '寺', role: 'phonetic' },
  ],
  味: [
    { glyph: '口', role: 'radical' },
    { glyph: '未', role: 'phonetic', meaningVi: 'Vị (thanh phù)', meaningEn: 'Not yet (phonetic)' },
  ],
  妹: [
    { glyph: '女', role: 'radical' },
    { glyph: '未', role: 'phonetic', meaningVi: 'Vị (em nhỏ)', meaningEn: 'Younger (phonetic)' },
  ],
  姉: [
    { glyph: '女', role: 'radical' },
    { glyph: '市', role: 'phonetic', meaningVi: 'Thị (chị gái)', meaningEn: 'City (phonetic)' },
  ],
  起: [
    { glyph: '走', role: 'radical', meaningVi: 'Bước chạy (Tẩu)', meaningEn: 'Walk/Run' },
    { glyph: '己', role: 'phonetic' },
  ],
  紀: [
    { glyph: '糸', role: 'radical' },
    { glyph: '己', role: 'phonetic' },
  ],
  払: [
    { glyph: '扌', role: 'radical' },
    { glyph: 'ム', role: 'semantic', meaningVi: 'Tách gạt đi', meaningEn: 'Sweep away' },
  ],
  使: [
    { glyph: '亻', role: 'radical' },
    { glyph: '吏', role: 'phonetic', meaningVi: 'Lại (sai phái)', meaningEn: 'Official / Dispatch' },
  ],
  知: [
    { glyph: '矢', role: 'radical', meaningVi: 'Mũi tên (Thỉ)', meaningEn: 'Arrow' },
    { glyph: '口', role: 'semantic' },
  ],
  短: [
    { glyph: '矢', role: 'radical', meaningVi: 'Mũi tên (Thỉ)', meaningEn: 'Arrow' },
    { glyph: '豆', role: 'phonetic' },
  ],
  広: [
    { glyph: '广', role: 'radical' },
    { glyph: 'ム', role: 'semantic', meaningVi: 'Khoảng không mở rộng', meaningEn: 'Open expanse' },
  ],
  頭: [
    { glyph: '豆', role: 'phonetic' },
    { glyph: '頁', role: 'radical' },
  ],
};

// Candidate structural glyphs detectable inside descriptive structural notes
const DETECTABLE_PART_GLYPHS = Object.keys(COMPONENT_GLYPH_META).filter(
  (g) => g.length === 1 && !g.endsWith('2')
);

function normalizeComponentMeta(glyph: string, role: ComponentRole, customVi?: string, customEn?: string): KanjiComponentNode {
  const meta = COMPONENT_GLYPH_META[glyph];
  return {
    glyph,
    normalizedKey: meta?.normalizedKey ?? glyph,
    role,
    meaningVi: customVi ?? meta?.meaningVi ?? `Thành phần ${glyph}`,
    meaningEn: customEn ?? meta?.meaningEn ?? `Part ${glyph}`,
  };
}

export function extractKanjiComponents(
  entry: UnifiedKanjiEntry,
  structuralNote?: { vi: string; en: string },
  resolveCharMeaning?: (ch: string) => { vi: string; en: string } | undefined
): KanjiComponentNode[] {
  const result: KanjiComponentNode[] = [];
  const seenKeys = new Set<string>();

  const pushNode = (node: KanjiComponentNode) => {
    const dedupeKey = `${node.normalizedKey}`;
    if (seenKeys.has(dedupeKey)) return;
    seenKeys.add(dedupeKey);
    result.push(node);
  };

  // 1. Curated multi-component map takes highest precision
  const curated = CURATED_DECOMPOSITIONS[entry.char];
  if (curated) {
    for (const item of curated) {
      pushNode(
        normalizeComponentMeta(item.glyph, item.role, item.meaningVi, item.meaningEn)
      );
    }
  }

  // 2. Ensure primary radical is represented
  const radGlyph = entry.radicalNormalized;
  if (radGlyph && !seenKeys.has(radGlyph)) {
    const rawRadChar = (entry.radical || radGlyph).charAt(0);
    const meta = COMPONENT_GLYPH_META[rawRadChar] ?? COMPONENT_GLYPH_META[radGlyph];
    pushNode({
      glyph: rawRadChar || radGlyph,
      normalizedKey: radGlyph,
      role: 'radical',
      meaningVi: entry.radicalLabelVi || meta?.meaningVi || `Bộ ${radGlyph}`,
      meaningEn: meta?.meaningEn || `Radical ${radGlyph}`,
    });
  }

  // 3. Phonetic family primitive
  if (entry.phoneticFamily) {
    const primRaw = entry.phoneticFamily.primitive.split('→')[0]?.trim();
    if (primRaw && primRaw !== entry.char) {
      pushNode({
        glyph: primRaw,
        normalizedKey: COMPONENT_GLYPH_META[primRaw]?.normalizedKey ?? primRaw,
        role: 'phonetic',
        meaningVi: `${entry.phoneticFamily.meaningVi} (${entry.phoneticFamily.onyomi})`,
        meaningEn: `${entry.phoneticFamily.meaningEn} (${entry.phoneticFamily.onyomi})`,
      });
    }
  }

  // 3.5. KanjiVG XML structural components (covers all 2,136 Jōyō Kanji automatically)
  if (entry.kvgComponents && entry.kvgComponents.length > 0 && result.length < 4) {
    for (const kc of entry.kvgComponents) {
      if (kc.g === entry.char) continue;
      const meta =
        COMPONENT_GLYPH_META[kc.g] ??
        (kc.orig ? COMPONENT_GLYPH_META[kc.orig] : undefined);
      const kangxiKey =
        resolveKangxiRadicalKey(kc.orig ?? kc.g) ??
        resolveKangxiRadicalKey(kc.g);
      const kangxiMeta = kangxiKey ? KANGXI_BY_KEY.get(kangxiKey) : undefined;
      const normalizedKey = meta?.normalizedKey ?? kangxiKey ?? kc.orig ?? kc.g;
      if (seenKeys.has(normalizedKey)) continue;

      const role: ComponentRole = kc.rad
        ? 'radical'
        : kc.pos && (kc.pos === 'tare' || kc.pos === 'nyou' || kc.pos === 'kamae')
          ? 'frame'
          : 'semantic';

      const charMeaning = resolveCharMeaning?.(kc.orig ?? kc.g) ?? resolveCharMeaning?.(kc.g);
      const meaningVi =
        meta?.meaningVi ??
        (kangxiMeta ? `${kangxiMeta.labelVi} (${kangxiMeta.hanViet})` : undefined) ??
        charMeaning?.vi ??
        `Bộ phận ${kc.g}`;
      const meaningEn =
        meta?.meaningEn ??
        kangxiMeta?.labelEn ??
        charMeaning?.en ??
        `Component ${kc.g}`;

      pushNode({
        glyph: kc.g,
        normalizedKey,
        role,
        meaningVi,
        meaningEn,
      });
      if (result.length >= 4) break;
    }
  }

  // 4. Parse explicit CJK component glyphs mentioned inside structural notes (e.g. `(日)` or `(木)`)
  const noteText = structuralNote?.vi ?? entry.structuralNoteVi ?? entry.mnemonicVi;
  if (noteText && result.length < 3) {
    for (const g of DETECTABLE_PART_GLYPHS) {
      if (g === entry.char) continue;
      if (noteText.includes(`(${g})`) || noteText.includes(`「${g}」`)) {
        pushNode(normalizeComponentMeta(g, 'semantic'));
        if (result.length >= 4) break;
      }
    }
  }

  return result;
}
