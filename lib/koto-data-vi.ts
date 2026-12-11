export const VOCAB_VI_OVERRIDES: Record<
  string,
  {
    dueLabelVi: string;
    nuanceTitleVi: string;
    nuanceBodyVi: string;
    kanjiRoots: { meaningVi: string; radicalVi: string }[];
    collocations: { labelVi: string; lessonRefVi: string }[];
  }
> = {
  kissaten: {
    dueLabelVi: '94% Thành thạo',
    nuanceTitleVi: 'Sắc thái từ vựng · カフェ và 純喫茶',
    nuanceBodyVi:
      'Trong khi カフェ (kafe) hiện đại chỉ các quán cà phê phong cách phương Tây dùng máy pha espresso, 喫茶店 (kissaten) hay 純喫茶 (junkissaten) gợi không khí hoài cổ thời Showa với cà phê pha siphon, ghế bọc nhung và nhạc jazz nhẹ.',
    kanjiRoots: [
      { meaningVi: 'Uống, dùng, thưởng thức', radicalVi: '口 (Khẩu · Miệng)' },
      { meaningVi: 'Trà, trà đạo', radicalVi: '艸 (Thảo · Cỏ)' },
      { meaningVi: 'Cửa hàng, tiệm', radicalVi: '广 (Nghiễm · Mái hiên)' },
    ],
    collocations: [
      { labelVi: 'Địa điểm thực hiện hành động', lessonRefVi: 'Ngữ pháp Bài 3.2' },
      { labelVi: 'Hướng di chuyển / Bước vào', lessonRefVi: 'Ngữ pháp Bài 2.4' },
    ],
  },
  eki: {
    dueLabelVi: 'Đến hạn sau 4 giờ',
    nuanceTitleVi: 'Sắc thái từ vựng · 駅 và バス停',
    nuanceBodyVi:
      '駅 (eki) chỉ riêng nhà ga tàu điện hoặc tàu điện ngầm. Với trạm xe buýt, dùng バス停 (basutei) hoặc 停留所 (teiryuujo). Lưu ý 駅 đi với に khi đến nơi (駅に着く) và を khi rời khỏi ga (駅を出る).',
    kanjiRoots: [{ meaningVi: 'Nhà ga, trạm dịch', radicalVi: '馬 (Mã · Ngựa)' }],
    collocations: [
      { labelVi: 'Địa điểm đổi tàu', lessonRefVi: 'Ngữ pháp Bài 3.2' },
      { labelVi: 'Điểm đến', lessonRefVi: 'Ngữ pháp Bài 3.1' },
    ],
  },
  taberu: {
    dueLabelVi: '88% Vững chắc',
    nuanceTitleVi: 'Sắc thái kính ngữ · 食べる và 召し上がる / いただく',
    nuanceBodyVi:
      '食べる là dạng trung tính/lịch sự thông dụng (食べます). Khi nói khiêm nhường về việc mình ăn hoặc nhận đồ ăn, dùng いただきます; khi tôn kính nói về khách hoặc cấp trên dùng bữa, dùng 召し上がります (meshiagarimasu).',
    kanjiRoots: [{ meaningVi: 'Ăn, bữa ăn, thực phẩm', radicalVi: '食 (Thực · Ăn)' }],
    collocations: [{ labelVi: 'Tân ngữ trực tiếp', lessonRefVi: 'Ngữ pháp Bài 3.1' }],
  },
  maiasa: {
    dueLabelVi: '98% Thành thạo',
    nuanceTitleVi: 'Quy tắc ngữ pháp · Danh từ thời gian tương đối không dùng に',
    nuanceBodyVi:
      'Khác với giờ cụ thể (七時に) hoặc thứ trong tuần (月曜日に), các từ chỉ tần suất và thời gian tương đối như 毎朝 (mỗi sáng), 毎日 (mỗi ngày), 今日 (hôm nay), 明日 (ngày mai) không bao giờ đi kèm trợ từ に.',
    kanjiRoots: [
      { meaningVi: 'Mỗi, hằng', radicalVi: '毋 (Vô)' },
      { meaningVi: 'Buổi sáng', radicalVi: '月 (Nguyệt · Trăng)' },
    ],
    collocations: [{ labelVi: 'Mốc thời gian thói quen', lessonRefVi: 'Ngữ pháp Bài 3.3' }],
  },
  iku: {
    dueLabelVi: 'Đến hạn ngày mai',
    nuanceTitleVi: 'Thể て bất quy tắc · 行って (itte)',
    nuanceBodyVi:
      'Dù động từ đuôi く thường chia thành 〜いて (書く → 書いて), 行く là ngoại lệ quan trọng nhất: thể て là 行って (itte) và quá khứ thông thường là 行った (itta).',
    kanjiRoots: [{ meaningVi: 'Đi, thực hiện, hàng', radicalVi: '彳 (Xích · Bước chân)' }],
    collocations: [{ labelVi: 'Điểm đích di chuyển', lessonRefVi: 'Ngữ pháp Bài 3.2' }],
  },
  shinkansen: {
    dueLabelVi: '81% Vững chắc',
    nuanceTitleVi: 'Cách dùng di chuyển · 新幹線で行く',
    nuanceBodyVi:
      'Khi nêu Shinkansen là phương tiện di chuyển, dùng trợ từ で (新幹線で大阪に行く). Khi nói lên tàu, dùng trợ từ に (新幹線に乗る).',
    kanjiRoots: [
      { meaningVi: 'Mới', radicalVi: '斤 (Cân · Rìu)' },
      { meaningVi: 'Tuyến, đường dây', radicalVi: '糸 (Mịch · Sợi tơ)' },
    ],
    collocations: [{ labelVi: 'Phương tiện di chuyển', lessonRefVi: 'Ngữ pháp Bài 4.1' }],
  },
  omeshiagari: {
    dueLabelVi: 'Đang học',
    nuanceTitleVi: 'Văn phong phục vụ · お召し上がりになりますか',
    nuanceBodyVi:
      'Tại quán cà phê và nhà hàng, nhân viên thường hỏi 店内でお召し上がりですか (Quý khách dùng tại quán ạ?) đối lập với お持ち帰りですか (Hay mang về ạ?).',
    kanjiRoots: [
      { meaningVi: 'Mời, dùng (tôn kính)', radicalVi: '口 (Khẩu · Miệng)' },
      { meaningVi: 'Lên, dâng lên', radicalVi: '一 (Nhất)' },
    ],
    collocations: [{ labelVi: 'Tiếp đón tại quán', lessonRefVi: 'Học phần Keigo' }],
  },
};

export const KANJI_VI_OVERRIDES: Record<
  string,
  {
    meaningVi: string;
    gradeVi: string;
    radicalMeaningVi: string;
    lineageNoteVi: string;
    mnemonicHeadlineVi: string;
    mnemonicBodyVi: string;
    components: { badgeVi: string; readingVi: string; noteVi: string }[];
    onyomi: { romajiVi: string; noteVi: string };
    kunyomi: { romajiVi: string; noteVi: string };
    compounds: { meaningVi: string; breakdownVi: string; statusVi: string }[];
    strokeStepsVi: string[];
    balanceCritiqueVi: string;
  }
> = {
  時: {
    meaningVi: 'Thời gian / Giờ',
    gradeVi: 'Tiểu học Lớp 1',
    radicalMeaningVi: 'Nhật (Mặt trời)',
    lineageNoteVi:
      'Chữ cổ kết hợp ký hiệu mặt trời cùng dấu chân bước tới, về sau hài hòa với bộ Tự (chùa) biểu thị nhịp đo thời gian.',
    mnemonicHeadlineVi: '"Mặt trời đi qua mái chùa đo đếm thời gian."',
    mnemonicBodyVi:
      'Cấu tạo cân đối gồm hai phần: bên trái là 日 (Mặt trời, vòng tuần hoàn ngày đêm), bên phải là 寺 (Ngôi chùa, gồm đất 土 và đơn vị đo tấc 寸). Khi bóng nắng dịch chuyển qua sân chùa cổ, từng giờ trôi qua.',
    components: [
      { badgeVi: 'Bộ thủ #72', readingVi: 'ひ・にち (Mặt trời / Ngày)', noteVi: 'Vị trí: bên trái (へん) · Biểu nghĩa' },
      { badgeVi: 'Thành phần biểu âm', readingVi: 'ジ (Tự - Chùa · Kun: てら)', noteVi: 'Truyền âm On "JI" (寺 ジ → 時 ジ)' },
    ],
    onyomi: { romajiVi: '[ji] · Âm đọc chính trong từ ghép', noteVi: 'Tần suất: Rất cao (頻出)' },
    kunyomi: { romajiVi: '[toki], -どき [-doki] (Biến âm)', noteVi: 'Từ thuần Nhật thông dụng' },
    compounds: [
      { meaningVi: 'Thời gian / Khoảng thời gian', breakdownVi: '時 [thời] + 間 [khoảng]', statusVi: 'Từ vựng đang học' },
      { meaningVi: 'Đồng hồ', breakdownVi: '時 [thời] + 計 [đo]', statusVi: 'Từ vựng đang học' },
      { meaningVi: 'Thỉnh thoảng', breakdownVi: '時 [thời] + 々 [dấu lặp]', statusVi: 'Đến hạn hôm nay' },
      { meaningVi: 'Mấy giờ?', breakdownVi: '何 [mấy] + 時 [giờ]', statusVi: 'Từ vựng đang học' },
    ],
    strokeStepsVi: ['Sổ dọc', 'Gập góc', 'Ngang giữa', 'Ngang đáy', 'Ngang trên chùa', 'Trục dọc', 'Ngang dài', 'Ngang tấc', 'Móc dọc', 'Chấm cuối'],
    balanceCritiqueVi:
      'Giữ tỉ lệ chiều rộng 1:2 giữa bộ Nhật (日) bên trái và phần Tự (寺) bên phải. Nét chấm cuối (nét 10) đặt cân dưới nét ngang của 寸 để chữ đứng vững.',
  },
  駅: {
    meaningVi: 'Nhà ga',
    gradeVi: 'Tiểu học Lớp 3',
    radicalMeaningVi: 'Mã (Ngựa)',
    lineageNoteVi:
      'Xưa viết 驛 (bộ Mã 馬 + thanh phù 睪 EKI) chỉ trạm dịch đổi ngựa. Trong Tân tự thể (新字体), phần 睪 được giản lược thành 尺 giống 訳・沢・択.',
    mnemonicHeadlineVi: '"Trạm ngựa truyền tin (giản lược 睪 thành 尺)."',
    mnemonicBodyVi:
      'Bên trái là 馬 (Con ngựa — phương tiện đưa tin thời Edo). Bên phải là 尺 — dạng giản lược nét trong Tân tự thể (省略) thay cho thanh phù cổ 睪 (đọc EKI, đồng nhóm với 訳・沢・択), không phải nghĩa "thước đo".',
    components: [
      { badgeVi: 'Bộ thủ #187', readingVi: 'うま (Ngựa)', noteVi: 'Vị trí: bên trái (へん) · Biểu nghĩa' },
      { badgeVi: 'Thanh phù giản lược', readingVi: 'EKI (tỉnh lược từ 睪)', noteVi: 'Cùng họ Tân tự thể với 訳・沢・択' },
    ],
    onyomi: { romajiVi: '[eki] · Âm Hán-Nhật duy nhất thông dụng', noteVi: 'Tần suất cao' },
    kunyomi: { romajiVi: 'Không có âm Kun phổ biến', noteVi: 'Chủ yếu dùng âm On' },
    compounds: [
      { meaningVi: 'Trước nhà ga', breakdownVi: '駅 [ga] + 前 [trước]', statusVi: 'Từ vựng đang học' },
      { meaningVi: 'Nhân viên nhà ga', breakdownVi: '駅 [ga] + 員 [nhân viên]', statusVi: 'Đang ôn tập' },
    ],
    strokeStepsVi: ['Sổ trái', 'Ngang đỉnh', 'Trục giữa', 'Ngang phụ 1', 'Ngang phụ 2', 'Móc đáy ngựa', 'Chấm chân 1', 'Chấm chân 2', 'Chấm chân 3', 'Chấm chân 4', 'Nóc phải', 'Ngang giữa', 'Phẩy dài trái', 'Mác phải'],
    balanceCritiqueVi:
      'Giữ bốn nét chấm của bộ Mã (馬) thẳng hàng và gọn nhẹ để phần 尺 bên phải đủ không gian cho nét mác vươn dài.',
  },
  食: {
    meaningVi: 'Ăn / Bữa ăn',
    gradeVi: 'Tiểu học Lớp 2',
    radicalMeaningVi: 'Thực (Ăn uống)',
    lineageNoteVi:
      'Mô phỏng nắp đậy (亼) trên chiếc bát đầy ngũ cốc (thành phần cổ 皀, biến nét gần giống 良 trong tự dạng hiện đại).',
    mnemonicHeadlineVi: '"Nắp đậy trên bát cơm nóng (cổ tự 皀)."',
    mnemonicBodyVi:
      'Phần mái chóp 𠆢 (亼) che trên chiếc bát đựng ngũ cốc (nguồn gốc chữ cổ 皀, khác hoàn toàn với thanh phù 良). Đây là gốc của Bộ thủ #184 食 / 飠.',
    components: [
      { badgeVi: 'Phần nắp trên', readingVi: 'ひとやね (Mái che 亼)', noteVi: 'Hai nét phẩy mác mở rộng phía trên' },
      { badgeVi: 'Thân bát cổ tự', readingVi: 'Bát cơm 皀 (nét hiện đại gần 良)', noteVi: 'Khác thanh phù 良 (リョウ) về nguồn gốc' },
    ],
    onyomi: { romajiVi: '[shoku] Chính · [jiki] phụ N1 (断食)', noteVi: 'Tần suất: Rất cao (頻出)' },
    kunyomi: { romajiVi: '[ta-beru] Chính · [ku-u] thân mật (Okurigana: た・べる)', noteVi: 'Động từ cốt lõi N5' },
    compounds: [
      { meaningVi: 'Bữa ăn / Dùng bữa', breakdownVi: '食 [ăn] + 事 [việc]', statusVi: 'Từ vựng đang học' },
      { meaningVi: 'Nhà ăn / Căn tin', breakdownVi: '食 [ăn] + 堂 [phòng lớn]', statusVi: 'Từ vựng đang học' },
    ],
    strokeStepsVi: ['Phẩy mái trái', 'Mác mái phải', 'Chấm nắp', 'Nóc bát', 'Ngang giữa', 'Ngang đáy', 'Sổ móc', 'Phẩy ngắn', 'Mác trụ đáy'],
    balanceCritiqueVi:
      'Mở rộng mái 人 đủ bao trùm cân đối các nét bên trong và neo chắc nét mác cuối làm trụ đỡ.',
  },
  店: {
    meaningVi: 'Cửa hàng / Tiệm',
    gradeVi: 'Tiểu học Lớp 2',
    radicalMeaningVi: 'Nghiễm (Mái nhà)',
    lineageNoteVi:
      'Kết hợp bộ mái hiên 广 với 占 (chiếm chỗ / bày hàng), chỉ gian hàng buôn bán cố định dưới mái che.',
    mnemonicHeadlineVi: '"Gian hàng bày bán dưới mái hiên."',
    mnemonicBodyVi:
      'Dưới mái hiên rộng của bộ 广 (nhà cửa), người bán đứng 占 bày biện hàng hóa phục vụ khách qua đường.',
    components: [
      { badgeVi: 'Bộ thủ #53', readingVi: 'まだれ (Mái nhà)', noteVi: 'Khung bao phía trên và bên trái' },
      { badgeVi: 'Thành phần biểu âm', readingVi: 'セン → テン (Chiếm chỗ)', noteVi: 'Âm gốc 占 (セン) chuyển sang テン ở 店・点' },
    ],
    onyomi: { romajiVi: '[ten] · Âm chính từ ghép cửa hiệu', noteVi: 'Tần suất: Cao (頻出)' },
    kunyomi: { romajiVi: '[mise] · Cửa hàng, tiệm', noteVi: 'Từ thuần Nhật thông dụng' },
    compounds: [
      { meaningVi: 'Quán cà phê cổ điển', breakdownVi: '喫茶 [thưởng trà] + 店 [tiệm]', statusVi: 'Đã thành thạo' },
      { meaningVi: 'Nhân viên cửa hàng', breakdownVi: '店 [tiệm] + 員 [nhân viên]', statusVi: 'Từ vựng đang học' },
    ],
    strokeStepsVi: ['Chấm nóc', 'Ngang hiên', 'Phẩy mái trái', 'Trụ dọc', 'Nét ngang tay', 'Dọc trái hộp', 'Gập hộp', 'Đóng đáy'],
    balanceCritiqueVi:
      'Viết nét phẩy trái của bộ Nghiễm (广) rộng thoáng để phần 占 nằm gọn gàng bên trong mái hiên.',
  },
  行: {
    meaningVi: 'Đi / Tiến hành',
    gradeVi: 'Tiểu học Lớp 2',
    radicalMeaningVi: 'Hành (Ngã tư / Đi lại)',
    lineageNoteVi:
      'Chính là Bộ thủ #144 (ぎょうがまえ), bắt nguồn từ hình vẽ ngã tư đường phố (十字路) nơi các lối đi giao nhau.',
    mnemonicHeadlineVi: '"Ngã tư mở lối · Phân biệt 3 âm コウ / ギョウ / アン."',
    mnemonicBodyVi:
      'Bản thân là Bộ thủ #144 (gồm 彳 + 亍 ghép thành ngã tư). Ghi nhớ 3 sắc thái âm On: コウ (hành động/di chuyển: 旅行・銀行), ギョウ (hàng lối/nghi thức: 行列・修行), và Đường âm アン (行灯・行脚).',
    components: [
      { badgeVi: 'Bộ thủ #144', readingVi: 'ぎょうがまえ (Ngã tư)', noteVi: 'Bao ngoài các chữ đường phố như 街・術・衛' },
      { badgeVi: 'Nửa trái · 彳', readingVi: 'ぎょうにんべん (Bước chân)', noteVi: 'Kết hợp nửa phải 亍 tạo hình ngã tư' },
    ],
    onyomi: { romajiVi: '[kou] di chuyển · [gyou] hàng lối · [an] Đường âm (行灯)', noteVi: 'Tần suất cao · 3 âm On' },
    kunyomi: { romajiVi: '[i-ku / yu-ku] đi · [okona-u] tiến hành (い・く)', noteVi: 'Động từ cốt lõi N5' },
    compounds: [
      { meaningVi: 'Ngân hàng', breakdownVi: '銀 [bạc] + 行 [cơ sở]', statusVi: 'Từ vựng đang học' },
      { meaningVi: 'Du lịch / Chuyến đi', breakdownVi: '旅 [lữ hành] + 行 [đi]', statusVi: 'Từ vựng đang học' },
    ],
    strokeStepsVi: ['Phẩy trên', 'Phẩy giữa', 'Sổ dọc trái', 'Ngang trên', 'Ngang chính', 'Sổ móc phải'],
    balanceCritiqueVi:
      'Đặt phần bên phải thấp hơn một chút so với đỉnh bộ 彳 bên trái và kết thúc bằng nét móc dọc dứt khoát.',
  },
  会: {
    meaningVi: 'Gặp gỡ / Hội họp',
    gradeVi: 'Tiểu học Lớp 2',
    radicalMeaningVi: 'Nhân (Mái tụ họp)',
    lineageNoteVi:
      'Hình ảnh mọi người tụ họp dưới một mái nhà chung — dùng cho cuộc họp, công ty (会社) và hội thoại (会話).',
    mnemonicHeadlineVi: '"Mọi người quây quần dưới một mái nhà chung."',
    mnemonicBodyVi:
      'Mái chữ Nhân (人) rộng rãi che chở cho phần 云 bên dưới, gợi cảnh bạn bè hẹn gặp ở nhà ga hoặc đồng nghiệp hội ý.',
    components: [
      { badgeVi: 'Bộ thủ #9', readingVi: 'ひとやね (Mái tụ họp)', noteVi: 'Hai nét mái mở rộng' },
      { badgeVi: 'Phần lõi bên trong', readingVi: 'うん (Tụ hội)', noteVi: 'Hai nét ngang và nét gập chấm' },
    ],
    onyomi: { romajiVi: '[kai] · Hội họp / Hiệp hội', noteVi: 'Tần suất cao' },
    kunyomi: { romajiVi: '[au] · Gặp gỡ (đi với に)', noteVi: 'Động từ cốt lõi N5' },
    compounds: [
      { meaningVi: 'Công ty / Doanh nghiệp', breakdownVi: '会 [hội] + 社 [xã/hãng]', statusVi: 'Từ vựng đang học' },
      { meaningVi: 'Hội thoại', breakdownVi: '会 [hội] + 話 [nói]', statusVi: 'Đang ôn tập' },
    ],
    strokeStepsVi: ['Phẩy mái trái', 'Mác mái phải', 'Ngang ngắn', 'Ngang dài', 'Nét gập chéo', 'Chấm chốt'],
    balanceCritiqueVi:
      'Mở mái 人 rộng hơn phần chân 云 để tổng thể chữ cân đối, vững chãi.',
  },
};

export const GRAMMAR_VI_OVERRIDES: Record<
  string,
  {
    categoryVi: string;
    thesisVi: string;
    ruleAlpha: { tagVi: string; lhsVi: string; rhsVi: string; examplesVi: string };
    ruleBeta: { tagVi: string; lhsVi: string; rhsVi: string; examplesVi: string };
    cognitiveDeepDive: { primaryDescVi: string; secondaryDescVi: string; mnemonicVi: string };
    audioExamples: { badgeVi: string; contextVi: string; vi: string }[];
    trap: { wrongExplanationVi: string; rightExplanationVi: string };
    etymologyNoteVi: string;
    comparisonMatrix: { roleVi: string; focusVi: string }[];
    quizQuestions: { vi: string; optionsSubVi: string[]; explanationVi: string }[];
  }
> = {
  'ni-vs-de': {
    categoryVi: 'Trợ từ (助詞)',
    thesisVi: 'Điểm đích và Không gian hành động: Phân định điểm dừng vật lý với phạm vi diễn ra sự việc.',
    ruleAlpha: {
      tagVi: 'Quy tắc Alpha',
      lhsVi: 'Danh từ (Địa điểm)',
      rhsVi: 'Động từ di chuyển',
      examplesVi: 'Ví dụ: 行く (đi), 来る (đến), 帰る (về)',
    },
    ruleBeta: {
      tagVi: 'Quy tắc Beta',
      lhsVi: 'Danh từ (Địa điểm)',
      rhsVi: 'Động từ hành động',
      examplesVi: 'Ví dụ: 食べる (ăn), 勉強する (học), 買う (mua)',
    },
    cognitiveDeepDive: {
      primaryDescVi:
        'đánh dấu tọa độ ghim: điểm đích cuối cùng nơi chuyển động dừng lại, hoặc vị trí tồn tại tĩnh tại (ある / いる).',
      secondaryDescVi:
        'đánh dấu sân khấu: khung không gian vật lý nơi các hoạt động có chủ đích và sự kiện diễn ra bên trong.',
      mnemonicVi:
        'Mẹo nhớ: 図書館で本を読みます (Việc đọc sách diễn ra bên trong thư viện) khác với 図書館に行きます (Thư viện chỉ là điểm đích hướng tới).',
    },
    audioExamples: [
      { badgeVi: 'に · Điểm đích', contextVi: 'Di chuyển Tokyo', vi: 'Ngày mai tôi sẽ đi Tokyo.' },
      { badgeVi: 'で · Nơi hành động', contextVi: 'Hoạt động ăn uống', vi: 'Tôi đã ăn trưa tại nhà hàng.' },
      { badgeVi: 'に · Mốc thời gian cụ thể', contextVi: 'Thói quen giờ giấc', vi: 'Mỗi sáng tôi thức dậy lúc 7 giờ.' },
    ],
    trap: {
      wrongExplanationVi:
        'Không thể gắn trực tiếp trợ từ で vào cụm động từ di chuyển, cũng không gộp thừa điểm đích di chuyển với nơi hành động.',
      rightExplanationVi:
        'Hoặc nối động từ di chuyển bằng thể 〜て (đi rồi học), hoặc thu gọn thành bối cảnh diễn ra hành động với で.',
    },
    etymologyNoteVi:
      'Trong ngữ pháp cổ, 「に」 bắt nguồn từ chỉ thị điểm hội tụ tuyệt đối. Người học hiện đại có thể hình dung に là mũi tên cắm vào tâm đích, còn で là vòng tròn khoanh vùng nơi hành động xảy ra.',
    comparisonMatrix: [
      { roleVi: 'Điểm đích / Tồn tại', focusVi: 'Chốt tọa độ điểm đến hoặc nơi tồn tại.' },
      { roleVi: 'Không gian hành động', focusVi: 'Khoanh vùng phạm vi thực hiện động tác.' },
      { roleVi: 'Hướng di chuyển', focusVi: 'Nhấn mạnh hướng đi hơn là điểm chạm đích.' },
      { roleVi: 'Không gian đi qua / rời khỏi', focusVi: 'Quãng đường hoặc điểm xuất phát rời đi.' },
    ],
    quizQuestions: [
      {
        vi: 'Hôm qua tôi đã uống cà phê tại quán cà phê.',
        optionsSubVi: ['Điểm đích', 'Nơi hành động', 'Phương hướng', 'Đi qua'],
        explanationVi: '飲みました (đã uống) là hành động diễn ra bên trong quán cà phê nên dùng trợ từ で.',
      },
      {
        vi: 'Phía trước nhà ga có một quán cà phê cổ.',
        optionsSubVi: ['Vị trí tồn tại', 'Nơi hành động', 'Phương hướng', 'Đi qua'],
        explanationVi: 'Động từ tồn tại あります / います xác định vị trí tĩnh nên bắt buộc dùng に.',
      },
      {
        vi: 'Anh Tanaka xuống tàu tại ga Shinjuku.',
        optionsSubVi: ['Điểm đích', 'Địa điểm tại ga', 'Phương hướng', 'Đã dùng với 電車'],
        explanationVi: 'Vì 電車を đã đánh dấu tàu được bước xuống, nên 新宿駅で chỉ địa điểm diễn ra hành động xuống tàu.',
      },
    ],
  },
  'wa-vs-ga': {
    categoryVi: 'Chủ đề và Chủ ngữ (主題・主格)',
    thesisVi: 'Khung chủ đề quen thuộc và Tiêu điểm mới: Đặt bối cảnh câu chuyện so với làm nổi bật chủ thể ngữ pháp.',
    ruleAlpha: {
      tagVi: 'Trợ từ chủ đề',
      lhsVi: 'Chủ đề đã biết',
      rhsVi: 'Bình luận / Vị ngữ',
      examplesVi: 'Ví dụ: 私は学生です, 東京は大きいです',
    },
    ruleBeta: {
      tagVi: 'Trợ từ chủ ngữ',
      lhsVi: 'Chủ thể được nhấn',
      rhsVi: 'Trạng thái / Tồn tại / Phát hiện',
      examplesVi: 'Ví dụ: 誰が来ますか, コーヒーが好きです',
    },
    cognitiveDeepDive: {
      primaryDescVi: 'mở màn câu chuyện: "Nói về X thì đây là điều tôi muốn trình bày."',
      secondaryDescVi: 'rọi đèn sân khấu trực tiếp vào X: trả lời cho "AI?" hoặc "CÁI GÌ?" và đi với tính từ/động từ trạng thái như 好き, 上手, ある.',
      mnemonicVi: 'Từ để hỏi (だれ, なに, どれ) không bao giờ đi với は trong câu hỏi — chúng luôn đi với が (誰が来ましたか？).',
    },
    audioExamples: [
      { badgeVi: 'は · Chủ đề đối chiếu', contextVi: 'Tự giới thiệu', vi: 'Tôi là người Việt Nam.' },
      { badgeVi: 'が · Sở thích & Tồn tại', contextVi: 'Trò chuyện quán cà phê', vi: 'Tôi thích những quán cà phê yên tĩnh.' },
    ],
    trap: {
      wrongExplanationVi: 'Đại từ nghi vấn (誰, 何, どれ) nêu thông tin chưa biết nên không thể đóng vai chủ đề đã xác định với は.',
      rightExplanationVi: 'Cả câu hỏi có từ để hỏi lẫn câu trả lời trực tiếp đều làm nổi bật chủ thể bằng が.',
    },
    etymologyNoteVi:
      'Chữ は bảo lưu chính tả kana lịch sử (/pa/ → /fa/ → /wa/) để đánh dấu trực quan ranh giới giữa chủ đề và phần bình luận.',
    comparisonMatrix: [
      { roleVi: 'Khung chủ đề', focusVi: 'Dịch trọng tâm sang phần thông tin phía sau は.' },
      { roleVi: 'Tiêu điểm chủ ngữ', focusVi: 'Xác định chính xác đối tượng đứng trước が.' },
    ],
    quizQuestions: [
      {
        vi: 'Cái nào là ngon nhất vậy?',
        optionsSubVi: ['Sai chủ đề', 'Chủ ngữ nghi vấn', 'Đích đến', 'Tân ngữ'],
        explanationVi: 'Từ để hỏi như どれ luôn đi cùng trợ từ が.',
      },
    ],
  },
  tekara: {
    categoryVi: 'Trình tự thời gian (継起)',
    thesisVi: 'Điều kiện tiên quyết theo trình tự: Hành động B chỉ bắt đầu sau khi hành động A hoàn tất.',
    ruleAlpha: {
      tagVi: 'Hành động trước',
      lhsVi: 'Động từ (thể て)',
      rhsVi: 'Hành động tiếp theo',
      examplesVi: 'Ví dụ: 食べてから, 帰ってから, 聞いてから',
    },
    ruleBeta: {
      tagVi: 'Giới hạn sắc thái',
      lhsVi: 'Chỉ dùng một cặp',
      rhsVi: 'Chuỗi nhiều 〜て〜て',
      examplesVi: 'Trong một câu tự nhiên chỉ nên dùng một lần 〜てから.',
    },
    cognitiveDeepDive: {
      primaryDescVi: 'nhấn mạnh tính nối tiếp phụ thuộc: "Sau khi làm xong A rồi mới làm B."',
      secondaryDescVi: 'chỉ liệt kê hành động theo trình tự thông thường mà không nhấn mạnh điều kiện tiên quyết.',
      mnemonicVi: 'Hãy nhớ から nghĩa là "bắt đầu kể từ mốc hoàn thành đó".',
    },
    audioExamples: [
      { badgeVi: 'てから · Trình tự', contextVi: 'Tự học buổi tối', vi: 'Sau khi xong việc, tôi học tiếng Nhật.' },
    ],
    trap: {
      wrongExplanationVi: 'Lặp lại 〜てから nhiều lần trong cùng một câu nghe nặng nề và thiếu tự nhiên.',
      rightExplanationVi: 'Dùng 〜て đơn giản cho các bước quen thuộc và chỉ giữ 〜てから tại điểm chuyển quan trọng.',
    },
    etymologyNoteVi:
      'Kết hợp thể nối て với trợ từ xuất phát から (từ), nghĩa đen là "bắt đầu từ lúc hoàn thành X".',
    comparisonMatrix: [
      { roleVi: 'Điều kiện nối tiếp chặt', focusVi: 'Hành động 1 phải hoàn tất trước hành động 2.' },
      { roleVi: 'Sau một sự kiện danh từ', focusVi: 'Dùng với danh từ như 食事の後で (sau bữa ăn).' },
    ],
    quizQuestions: [
      {
        vi: 'Sau khi rửa tay xong, chúng ta hãy ăn cơm.',
        optionsSubVi: ['Lý do', 'Sau khi làm', 'Mong muốn', 'Không làm'],
        explanationVi: 'Động từ thể て + から diễn đạt ý "sau khi rửa tay".',
      },
    ],
  },
  'temoii-tewaikenai': {
    categoryVi: 'Tình thái (許可・禁止)',
    thesisVi: 'Xin phép lịch sự và Cấm đoán quy tắc: Hỏi xin sự chấp thuận nhẹ nhàng so với nêu rõ giới hạn cấm.',
    ruleAlpha: {
      tagVi: 'Xin phép / Cho phép',
      lhsVi: 'Động từ (thể て)',
      rhsVi: 'Câu hỏi lịch sự',
      examplesVi: '写真を撮ってもいいですか (Tôi chụp ảnh được không?)',
    },
    ruleBeta: {
      tagVi: 'Cấm đoán',
      lhsVi: 'Động từ (thể て)',
      rhsVi: 'Quy định / Ranh giới',
      examplesVi: 'ここで食べてはいけません (Không được ăn ở đây)',
    },
    cognitiveDeepDive: {
      primaryDescVi: 'nghĩa gốc là "dù làm X cũng tốt", tạo sắc thái xin phép mềm mại.',
      secondaryDescVi: 'nghĩa là "nếu làm X thì không được phép (いけません)". Dùng trong biển báo công cộng, bảo tàng và lớp học.',
      mnemonicVi: 'Trong hội thoại thân mật, 〜てはいけません rút gọn thành 〜ちゃだめ.',
    },
    audioExamples: [
      { badgeVi: 'てもいい · Xin phép', contextVi: 'Bảo tàng / Quán cà phê', vi: 'Tôi ngồi ở đây được không ạ?' },
    ],
    trap: {
      wrongExplanationVi: 'Phải chia động từ sang thể て trước khi gắn はいけません.',
      rightExplanationVi: '撮ってはいけません nêu quy định cấm nghiêm khắc; 撮らないでください là lời đề nghị lịch sự đừng làm.',
    },
    etymologyNoteVi:
      'いけません bắt nguồn từ 行く (đi/trôi chảy), mang nghĩa "lối đó không ổn / không được phép".',
    comparisonMatrix: [
      { roleVi: 'Được phép làm', focusVi: 'Cho phép một cách nhẹ nhàng.' },
      { roleVi: 'Cấm đoán', focusVi: 'Nêu ranh giới quy định tập thể hoặc xã hội.' },
    ],
    quizQuestions: [
      {
        vi: 'Không được nói chuyện lớn tiếng trong thư viện.',
        optionsSubVi: ['Cho phép', 'Cấm đoán', 'Trung tính', 'Trình tự'],
        explanationVi: 'Quy định cấm tại nơi công cộng dùng cấu trúc 〜てはいけません.',
      },
    ],
  },
};

export const CHALLENGE_VI_OVERRIDES: Record<
  string,
  {
    categoryVi: string;
    venueVi: string;
    promptTitleVi: string;
    promptDescVi: string;
    slotsRoleVi: string[];
    tilesRoleVi: string[];
    literalTranslationVi: string;
  }
> = {
  'ch-1': {
    categoryVi: 'Tự giới thiệu & Danh tính',
    venueVi: 'Hội thảo học thuật Tokyo',
    promptTitleVi: 'Xây dựng câu tự giới thiệu trang trọng bằng tiếng Nhật nói bạn là sinh viên người Việt Nam.',
    promptDescVi:
      'Thiết lập khung danh tính tự nhiên, lịch sự với cấu trúc 〜は〜です và gắn xuất xứ bằng trợ từ sở hữu の.',
    slotsRoleVi: ['Chủ đề', 'Trợ từ (wa)', 'Xuất xứ', 'Liên kết sở hữu', 'Danh từ vai trò', 'Hệ từ lịch sự'],
    tilesRoleVi: ['Đại từ', 'Chủ đề', 'Xuất xứ', 'Sở hữu', 'Danh từ', 'Hệ từ', 'Nhiễu', 'Nhiễu', 'Nhiễu', 'Nhiễu'],
    literalTranslationVi: 'Nghĩa sát: “Về phần tôi, [tôi là] sinh viên người Việt Nam.”',
  },
  'ch-2': {
    categoryVi: 'Phân biệt trợ từ không gian',
    venueVi: 'Quán cà phê Rengetsu Ginza',
    promptTitleVi: 'Ghép câu nói bạn đã uống cà phê tại một quán cà phê cổ vào ngày hôm qua.',
    promptDescVi:
      'Dùng trợ từ địa điểm hành động で thay cho điểm đích に, và kết thúc bằng thì quá khứ lịch sự của 飲む (飲みました).',
    slotsRoleVi: ['Mốc thời gian', 'Địa điểm', 'Dấu nơi hành động', 'Đối tượng', 'Tân ngữ trực tiếp', 'Động từ quá khứ'],
    tilesRoleVi: ['Thời gian', 'Địa điểm', 'Nơi hành động', 'Đối tượng', 'Trợ từ', 'Động từ', 'Nhiễu', 'Nhiễu', 'Nhiễu'],
    literalTranslationVi: 'Nghĩa sát: “Hôm qua, tại quán cà phê, [tôi] đã uống cà phê.”',
  },
};

export const LEARNING_LEVEL_VI_OVERRIDES: Record<
  string,
  { titleVi: string; remainingVi: string; descriptionVi: string }
> = {
  N5: {
    titleVi: 'Nền tảng',
    remainingVi: 'Còn 25 bài',
    descriptionVi:
      'Xây dựng cú pháp nền tảng, hệ từ lịch sự, các trợ từ cốt lõi và khả năng giao tiếp trực tiếp trong đời sống hằng ngày.',
  },
  N4: {
    titleVi: 'Sơ trung cấp',
    remainingVi: 'Cụm 6–10 Đang mở',
    descriptionVi:
      'Chuyển sang thể thông thường, thể khả năng, bị động, cặp tự/tha động từ và kính ngữ lịch sự thường nhật.',
  },
  N3: {
    titleVi: 'Trung cấp',
    remainingVi: 'Cụm 11–15 Đang mở',
    descriptionVi:
      'Minna no Nihongo Trung cấp I & II (24 bài · Cụm 11–15): bắc cầu từ hội thoại đời sống sang tiểu luận, kính ngữ công sở, câu điều kiện và diễn ngôn tinh tế.',
  },
  N2: {
    titleVi: 'Trung cao cấp',
    remainingVi: 'Cụm 16–19 Đang mở',
    descriptionVi:
      'Làm chủ Trung cao cấp & Công sở (16 bài · Cụm 16–19): thư tín trang trọng, kinh tế, AI & chính sách khí hậu, pháp chế và nghị luận báo chí.',
  },
  N1: {
    titleVi: 'Tinh thông',
    remainingVi: 'Cụm 20–22 Đang mở',
    descriptionVi:
      'Đỉnh cao Học thuật & Văn chương (12 bài · Cụm 20–22): nhận thức luận, phân tích hiến pháp & tài khóa, văn phong cổ điển và tu từ chuẩn N1.',
  },
};

export const N5_UNITS_VI_OVERRIDES: Record<
  string,
  {
    titleVi: string;
    progressTextVi: string;
    archivedTextVi: string;
    categoryVi: string;
    descriptionVi?: string;
    lessons: { titleVi: string; descVi: string; tagVi: string; categoryVi: string; metaVi?: string[] }[];
  }
> = {
  'Unit 01': {
    titleVi: 'Nền tảng & Chào hỏi',
    progressTextVi: 'Hoàn thành 100%',
    archivedTextVi: 'Đã lưu 4/4 học phần',
    categoryVi: 'Kana & Chính tả',
    lessons: [
      { titleVi: '1.1 Hiragana cốt lõi & Ngữ âm', descVi: 'Nguyên âm rõ, âm đục và âm ghép (拗音)', tagVi: 'Kana', categoryVi: 'Kana & Chính tả' },
      { titleVi: '1.2 Tự giới thiệu: Hệ từ (〜は〜です)', descVi: 'Câu khẳng định danh tính, trợ từ hỏi か, phủ định ではありません', tagVi: 'Ngữ pháp', categoryVi: 'Mẫu ngữ pháp (文型)' },
      { titleVi: '1.3 Số đếm, Lượng từ & Nói giờ giấc', descVi: '1–10.000, 〜時 (giờ), 〜分 (phút) và đơn vị tiền 円', tagVi: 'Từ vựng', categoryVi: 'Từ vựng & Kanji' },
      { titleVi: '1.4 Ôn tập cụm & Nghe chép chính tả', descVi: 'Đạt 98% · Xuất sắc độ chính xác nghe hiểu', tagVi: '100 / 100', categoryVi: 'Đánh giá cột mốc' },
    ],
  },
  'Unit 02': {
    titleVi: 'Đồ vật, Địa điểm & Chỉ định từ',
    progressTextVi: 'Hoàn thành 100%',
    archivedTextVi: 'Đã lưu 4/4 học phần',
    categoryVi: 'Mẫu ngữ pháp (文型)',
    lessons: [
      { titleVi: '2.1 Hệ thống Ko-So-A-Do I: これ / それ / あれ / どれ', descVi: 'Chỉ định khoảng cách vật thể trong không gian giao tiếp', tagVi: 'Cú pháp', categoryVi: 'Mẫu ngữ pháp (文型)' },
      { titleVi: '2.2 Hệ thống Ko-So-A-Do II: ここ / そこ / あそこ / どこ', descVi: 'Hỏi vị trí, biến thể lịch sự (こちら/そちら), quầy hàng', tagVi: 'Cú pháp', categoryVi: 'Mẫu ngữ pháp (文型)' },
      { titleVi: '2.3 Katakana đời sống & Từ vay mượn', descVi: 'Đọc thực đơn, văn phòng phẩm, tên địa danh nước ngoài', tagVi: 'Chính tả', categoryVi: 'Kana & Chính tả' },
      { titleVi: '2.4 Đánh giá cụm: Mua sắm tại cửa hàng tiện lợi', descVi: 'Tình huống tương tác thực tế (Đạt 94% bài nghe)', tagVi: '94 / 100', categoryVi: 'Đánh giá cột mốc' },
    ],
  },
  'Unit 03': {
    titleVi: 'Sinh hoạt hằng ngày & Trợ từ',
    progressTextVi: '65% Thành thạo (Đang học 3/5)',
    archivedTextVi: 'Cụm bài đang học',
    categoryVi: 'Mẫu ngữ pháp (文型)',
    descriptionVi: 'Cánh cửa bước vào cấu trúc động từ tiếng Nhật. Làm chủ động từ di chuyển và phân biệt trợ từ không gian.',
    lessons: [
      { titleVi: '3.1 Động từ hành động thường ngày (Nền tảng thể ます)', descVi: 'Cơ chế chia động từ: 食べます, 飲みます, 読みます', tagVi: 'Chia động từ', categoryVi: 'Mẫu ngữ pháp (文型)' },
      {
        titleVi: '3.2 Trợ từ không gian: Phân biệt に, で và へ',
        descVi: 'Quy tắc tách bạch vị trí tồn tại (に), nơi hành động (で) và hướng di chuyển (へ).',
        tagVi: 'Trọng tâm ngữ pháp',
        categoryVi: 'Mẫu ngữ pháp (文型)',
        metaVi: ['Trọng tâm ngữ pháp', '3 bài luyện', '1 bài thực hành viết'],
      },
      { titleVi: '3.3 Cụm chỉ thời gian & Trạng từ tần suất', descVi: '午前 / 午後, 毎日 (mỗi ngày), ときどき (thỉnh thoảng)', tagVi: 'Từ vựng', categoryVi: 'Từ vựng & Kanji' },
      { titleVi: '3.4 Luyện nghe: Buổi sáng đi làm tại Tokyo', descVi: 'Nghe hiểu không chữ và Shadowing quanh ga Shinjuku', tagVi: 'Âm thanh', categoryVi: 'Nghe & Shadowing' },
    ],
  },
  'Unit 04': {
    titleVi: 'Đô thị, Lời mời & Tồn tại',
    progressTextVi: 'Mở khóa sau Cụm 03',
    archivedTextVi: '0/4 học phần',
    categoryVi: 'Nghe & Shadowing',
    lessons: [
      { titleVi: '4.1 Tồn tại hữu sinh và vô sinh (います / あります)', descVi: 'Phân biệt sinh vật sống với đồ vật và sự kiện tĩnh', tagVi: 'Cú pháp', categoryVi: 'Mẫu ngữ pháp (文型)' },
      { titleVi: '4.2 Lời mời lịch sự (〜ませんか / 〜ましょう)', descVi: 'Rủ đi cà phê, ăn tối và hẹn cuối tuần tự nhiên', tagVi: 'Hội thoại', categoryVi: 'Nghe & Shadowing' },
    ],
  },
};

export const SENSEI_SCENARIO_VI_OVERRIDES: Record<
  string,
  {
    titleVi: string;
    personaVi: string;
    settingVi: string;
    ambientLabelVi: string;
    goalsVi: string[];
    turns: { vi: string; hintVi?: string; cultureMemoVi?: string; pitchNoteVi?: string; verifiedTagVi?: string }[];
    suggestedRepliesVi: string[];
  }
> = {
  kissaten: {
    titleVi: 'Quán cà phê cổ Rengetsu',
    personaVi: 'マスター・田中 (Chủ quán Tanaka, 62) · 丁寧語 (Teineigo) kết hợp Keigo phục vụ',
    settingVi: 'Quán cà phê Rengetsu Ginza (喫茶 蓮月) · 14:45 · Nhạc Jazz dịu nhẹ',
    ambientLabelVi: 'Giờ: 14:45 · Không gian: Nhạc Jazz nhẹ',
    goalsVi: ['Báo số lượng khách: ひとり', 'Xin chỗ ngồi cạnh cửa sổ', 'Hỏi món gợi ý & gọi cà phê'],
    turns: [
      {
        vi: 'Xin chào quý khách! Quý khách đi mấy người ạ?',
        hintVi: 'Gợi ý: Dùng lượng từ ひとり (1 người) hoặc ふたり (2 người) kèm でお願いします.',
      },
      {
        vi: 'Tôi đi một người ạ. Chỗ ngồi cạnh cửa sổ còn trống không?',
        pitchNoteVi: 'Trọng âm: Heiban bằng [平板] ✓',
        verifiedTagVi: 'Đã chuẩn trợ từ 「で」',
      },
      {
        vi: 'Vâng, tôi hiểu rồi ạ. Mời quý khách ra bàn cạnh cửa sổ. Khi nào chọn món xong xin hãy gọi tôi nhé.',
        cultureMemoVi:
          'Chủ quán dùng 「かしこまりました」 thay cho 「わかりました」 để thể hiện sự trân trọng theo văn hóa hiếu khách Nhật Bản (おもてなし).',
      },
    ],
    suggestedRepliesVi: [
      'Quán có món gì gợi ý không ạ? Cho tôi một cà phê đá nhé.',
      'Cà phê pha đặc biệt hôm nay là loại nào ạ?',
      'Cho tôi một ly cà phê đá.',
    ],
  },
  shinjuku: {
    titleVi: 'Cổng soát vé ga Shinjuku',
    personaVi: '駅員・佐藤 (Nhân viên nhà ga Sato, 34) · Teineigo dịch vụ chuẩn mực',
    settingVi: 'Cổng Nam ga JR Shinjuku · 08:25 · Giờ cao điểm buổi sáng',
    ambientLabelVi: 'Giờ: 08:25 · Tiếng chuông tuyến Yamanote',
    goalsVi: ['Hỏi sân ga đổi tàu', 'Xác nhận chỗ nạp thẻ Suica', 'Nói lời cảm ơn lịch sự'],
    turns: [
      {
        vi: 'Chào buổi sáng. Hôm nay quý khách định đi đến ga nào ạ?',
        hintVi: 'Dùng 「〜に行きたいのですが」(Tôi muốn đi đến...) hoặc 「〜番線はどこですか？」.',
      },
    ],
    suggestedRepliesVi: [
      'Tôi muốn đi ga Shibuya, xin hỏi đi sân ga số mấy ạ?',
      'Sân ga tuyến Yamanote ở đâu vậy ạ?',
    ],
  },
  seminar: {
    titleVi: 'Phòng chuyên đề Đại học Tokyo',
    personaVi: '先輩・高橋 (Anh khóa trên Takahashi, 24) · Văn phong lịch sự môi trường học thuật',
    settingVi: 'Phòng chuyên đề Hongo · 10:00 · Buổi học sáng',
    ambientLabelVi: 'Giờ: 10:00 · Phòng học thuật yên tĩnh',
    goalsVi: ['Giới thiệu tên & trường đại học', 'Nêu chuyên ngành theo học'],
    turns: [
      {
        vi: 'Rất vui được gặp bạn! Tôi tên là Takahashi. Chuyên ngành của bạn là gì thế?',
        hintVi: 'Trả lời theo mẫu 「私は〜の学生です。専門は〜です。」',
      },
    ],
    suggestedRepliesVi: [
      'Rất vui được gặp anh. Tôi là sinh viên người Việt Nam.',
      'Chuyên ngành của tôi là tiếng Nhật và kỹ thuật máy tính. Mong được giúp đỡ ạ.',
    ],
  },
};

export const LISTENING_SEGMENT_VI_OVERRIDES: Record<
  string,
  { vi: string; tokensGlossVi: string[] }
> = {
  'seg-1': {
    vi: 'Chào buổi sáng. Bây giờ là 7 giờ rưỡi sáng.',
    tokensGlossVi: ['Chào buổi sáng (lịch sự)', 'Bây giờ / hiện tại', 'Đánh dấu chủ đề thời điểm hiện tại', 'Buổi sáng', 'Trợ từ sở hữu ("của")', '7 giờ rưỡi', 'Hệ từ lịch sự'],
  },
  'seg-2': {
    vi: 'Mỗi sáng tôi đổi sang tuyến Yamanote tại ga Shinjuku.',
    tokensGlossVi: ['Mỗi sáng (không cần に)', 'Ga Shinjuku (trung tâm Tokyo)', 'Đánh dấu nhà ga nơi diễn ra việc đổi tàu', 'Tuyến vòng JR Yamanote', 'Đánh dấu tuyến tàu được chuyển lên', 'Đổi tàu / chuyển tuyến'],
  },
  'seg-3': {
    vi: 'Tôi uống cà phê nóng tại quán cà phê trước nhà ga.',
    tokensGlossVi: ['Trước nhà ga', 'Bổ nghĩa vị trí', 'Quán cà phê truyền thống', 'Nơi diễn ra hành động uống', 'Nóng (nhiệt độ)', 'Cà phê', 'Tân ngữ trực tiếp của 飲みます', 'Uống (lịch sự)'],
  },
};

export const MOCK_TEMPLATE_VI_OVERRIDES = {
  q18: {
    sectionVi: 'Phần II: Ngữ pháp & Cấu trúc câu (文法・文の組み立て)',
    vi: 'Mỗi sáng anh Tanaka xuống tàu điện tại ga Shinjuku.',
    optionsNoteVi: [
      'Bẫy hay gặp: Người học hay gắn ga với に, nhầm giữa điểm đến khi lên tàu (電車に乗る) và điểm rời đi khi xuống tàu.',
      'で đánh dấu không gian hành động, nhưng ở đây tàu 電車 lấy を làm điểm xuất phát khi rời khỏi (電車を降りる).',
      'Quy tắc cốt lõi: Động từ rời khỏi (降りる, 出る, 離れる) dùng を để chỉ phương tiện hoặc nơi mình rời đi.',
      'Trợ từ chỉ phương hướng, không dùng cho điểm xuất phát rời đi.',
    ],
    senseiNoteVi:
      'Nhớ lại Ngữ pháp Cụm 03 · Bài 3.2: Đối chiếu 電車に乗る (lên tàu dùng に) với 電車を降りる (xuống tàu dùng を). Đây là câu bẫy kinh điển ở đề JLPT N5.',
  },
  q24: {
    sectionVi: 'Phần II: Ngữ pháp & Cấu trúc câu (文法・文の組み立て)',
    vi: 'Có hai sinh viên đã đến bữa tiệc.',
    optionsNoteVi: [
      'Đáp án đúng: lượng từ bất quy tắc chỉ hai người (futari).',
      'Lỗi suy luận sai: 1 người (ひとり) và 2 người (ふたり) không bao giờ đọc là -にん.',
      'Dùng đếm đồ vật nói chung, không dùng đếm người.',
      'Dùng đếm vật mỏng phẳng như giấy hoặc vé.',
    ],
    senseiNoteVi:
      '1人 (hitori) và 2人 (futari) dùng cách đọc thuần Nhật. Từ 3人 (sannin) trở lên mới ghép Hán-Nhật với -nin.',
  },
  q4_12: {
    sectionVi: 'Phần I: Kiến thức ngôn ngữ (文字・語彙)',
    vi: 'Hôm qua tôi đã học lịch sử Nhật Bản ở thư viện.',
    optionsNoteVi: [
      'Chỉ vị trí tồn tại tĩnh hoặc điểm đích — không dùng làm nơi thực hiện hành động như 勉強する.',
      'Trợ từ chính xác đánh dấu địa điểm diễn ra hoạt động học tập.',
      'Chỉ biểu thị hướng di chuyển.',
      'Trợ từ chỉ cùng với ai hoặc trích dẫn.',
    ],
    senseiNoteVi: 'Khi hành động diễn ra bên trong một địa điểm (thư viện, quán cà phê, văn phòng), hãy dùng で.',
  },
  default: {
    sectionMapVi: {
      vocab: 'Phần I: Kiến thức ngôn ngữ (文字・語彙)',
      grammar: 'Phần II: Ngữ pháp & Cấu trúc câu (文法・文の組み立て)',
      reading: 'Phần III: Đọc hiểu (読解)',
    },
    vi: 'Mỗi ngày tôi thức dậy lúc 7 giờ sáng và đọc báo.',
    optionsNoteVi: [
      'Dùng cho nơi hành động hoặc phương tiện, không dùng cho mốc giờ cụ thể.',
      'Trợ từ chuẩn đánh dấu mốc giờ chính xác trên đồng hồ (七時に).',
      'Đánh dấu tân ngữ trực tiếp hoặc không gian đi qua.',
      'Trợ từ xác định chủ ngữ.',
    ],
    senseiNoteVi:
      'Giờ chính xác (七時に), thứ trong tuần (月曜日に) và ngày tháng lịch dùng に, còn từ thời gian tương đối (毎日, 今日) thì không.',
  },
};

export const SPRINT_VI_OVERRIDES: Record<string, { vi: string; explanationVi: string }> = {
  sp1: {
    vi: 'Hôm qua tôi đã uống cà phê cùng bạn tại quán cà phê.',
    explanationVi: 'Địa điểm thực hiện hành động dùng で (飲みました diễn ra trong quán).',
  },
  sp2: {
    vi: 'Mỗi sáng tôi xuống tàu tại ga Shinjuku.',
    explanationVi: '電車 đã dùng を; nhà ga nơi thực hiện hành động xuống tàu dùng で.',
  },
  sp3: {
    vi: 'Tháng sau tôi dự định đi Tokyo.',
    explanationVi: 'Điểm đích di chuyển với 行く dùng に (hoặc へ).',
  },
  sp4: {
    vi: 'Xin lỗi, tôi ngồi ở chỗ gần cửa sổ được không ạ?',
    explanationVi: 'Điểm đích nơi người ngồi đặt xuống (座る) dùng trợ từ に.',
  },
  sp5: {
    vi: 'Trong phòng có hai sinh viên.',
    explanationVi: 'Hai người đọc bất quy tắc là ふたり (二人).',
  },
};

export const SRS_CARD_VI_OVERRIDES: Record<string, string> = {
  srs1: 'Quán cà phê hoài cổ Nhật Bản',
  srs2: 'Đổi tàu tại ga Shinjuku',
  srs3: 'Thời gian / Giờ (10 nét, bộ Nhật 日)',
  srs4: 'Vâng, tôi hiểu rồi ạ (Kính ngữ phục vụ)',
  srs5: 'Một người / Hai người (Lượng từ bất quy tắc)',
  srs6: 'Xuống tàu điện (dùng trợ từ を)',
};
