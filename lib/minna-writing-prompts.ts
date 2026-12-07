import { AVAILABLE_LESSONS_COUNT, MINNA_LESSONS_META } from '@/lib/minna-index';

export interface LessonWritingPrompt {
  id: string;
  lesson: number;
  title: string;
  instructionEn: string;
  instructionVi: string;
  targetGrammar: string[];
  suggestedVocab: string[];
  sampleStarter: string;
}

const CURATED_LESSON_PROMPTS: Record<number, Omit<LessonWritingPrompt, 'id' | 'lesson'>[]> = {
  1: [
    {
      title: 'Self-Introduction at Seminar',
      instructionEn: 'Introduce your name, nationality/affiliation, and state what you are NOT using 〜は〜です and 〜じゃありません.',
      instructionVi: 'Tự giới thiệu tên, quốc tịch/nghề nghiệp và nêu một nghề không phải của bạn bằng mẫu 〜は〜です và 〜じゃありません.',
      targetGrammar: ['〜は〜です', '〜じゃありません'],
      suggestedVocab: ['私', '学生', '会社員', 'ベトナム'],
      sampleStarter: 'はじめまして。私はナムです。会社員じゃありません。学生です。',
    },
    {
      title: 'Introducing a Friend with 〜も',
      instructionEn: 'Describe your teacher or classmate and add another person with the same role using の and も.',
      instructionVi: 'Giới thiệu giáo viên hoặc bạn cùng lớp và thêm một người có cùng vai trò bằng trợ từ の và も.',
      targetGrammar: ['〜の〜', '〜も'],
      suggestedVocab: ['先生', '日本語', '留学生', '大学'],
      sampleStarter: '佐藤さんは日本語の先生です。田中さんも先生です。',
    },
  ],
  2: [
    {
      title: 'Identifying Objects Around Your Desk',
      instructionEn: 'Point out two items near you and near your listener using これ / それ and specify ownership with の.',
      instructionVi: 'Chỉ hai đồ vật gần mình và gần người nghe bằng これ / それ và nêu rõ sở hữu với trợ từ の.',
      targetGrammar: ['これ／それ／あれ', '〜の〜'],
      suggestedVocab: ['本', '辞書', 'ノート', '私'],
      sampleStarter: 'これは私の日本語の本です。それは佐藤さんの辞書です。',
    },
    {
      title: 'Comparing Two Choices (〜ですか、〜ですか)',
      instructionEn: 'Write a polite alternative question asking whether an item is A or B, then answer it.',
      instructionVi: 'Viết câu hỏi lựa chọn lịch sự xem đồ vật là A hay B rồi tự trả lời.',
      targetGrammar: ['この／その／あの', '〜ですか、〜ですか'],
      suggestedVocab: ['かばん', '傘', '時計', '英語'],
      sampleStarter: 'このかばんはランさんのですか、ミンさんのですか。—ランさんのです。',
    },
  ],
  3: [
    {
      title: 'Guiding a Visitor Inside a Building',
      instructionEn: 'Explain where the lobby, classroom, or restroom is located using ここ / そこ / あそこ and floors (〜階).',
      instructionVi: 'Chỉ đường cho khách vị trí sảnh, lớp học hoặc nhà vệ sinh bằng ここ / そこ / あそこ và tầng (〜階).',
      targetGrammar: ['ここ／そこ／あそこ', '〜階'],
      suggestedVocab: ['受付', '教室', 'お手洗い', 'エレベーター'],
      sampleStarter: 'ここは一階の受付です。教室はあそこの三階です。',
    },
    {
      title: 'Asking Country of Origin & Price',
      instructionEn: 'Mention where a camera or watch was made and state its price in yen.',
      instructionVi: 'Nêu xuất xứ của chiếc máy ảnh hoặc đồng hồ và giá tiền bằng yên Nhật.',
      targetGrammar: ['どこの〜', 'いくらですか'],
      suggestedVocab: ['カメラ', '日本', '円', '会社'],
      sampleStarter: 'このカメラは日本のソニーのです。三万五千円です。',
    },
  ],
  4: [
    {
      title: 'My Daily Routine & Operating Hours',
      instructionEn: 'Describe what time you wake up and study every day using 〜時に and 〜から〜まで.',
      instructionVi: 'Kể giờ bạn thức dậy và học bài mỗi ngày bằng 〜時に và 〜から〜まで.',
      targetGrammar: ['〜時に〜ます', '〜から〜まで'],
      suggestedVocab: ['毎朝', '起きます', '勉強します', '寝ます'],
      sampleStarter: '毎朝六時半に起きます。九時から十二時まで日本語を勉強します。',
    },
    {
      title: 'What I Did Yesterday Evening',
      instructionEn: 'Write 2 sentences about yesterday using past tense 〜ました and negative past 〜ませんでした.',
      instructionVi: 'Viết 2 câu kể về tối hôm qua dùng thì quá khứ khẳng định 〜ました và phủ định 〜ませんでした.',
      targetGrammar: ['〜ました', '〜ませんでした'],
      suggestedVocab: ['昨日', '晩', '働きます', '休みます'],
      sampleStarter: '昨日、八時まで働きました。夜は勉強しませんでした。',
    },
  ],
  5: [
    {
      title: 'Weekend Transit Plan',
      instructionEn: 'Describe where you will go, by what vehicle (で), and with whom (と) this weekend.',
      instructionVi: 'Viết kế hoạch cuối tuần đi đâu (へ), bằng phương tiện gì (で) và cùng ai (と).',
      targetGrammar: ['〜で（手段）', '〜と（相手）', '〜へ行きます'],
      suggestedVocab: ['日曜日', '電車', '友達', '京都'],
      sampleStarter: '日曜日、友達と新幹線で京都へ行きます。',
    },
    {
      title: 'Birthday & Past Trip',
      instructionEn: 'Mention when you came to your city/Japan and when your birthday is.',
      instructionVi: 'Nêu thời điểm bạn đến thành phố/Nhật Bản và ngày sinh nhật của bạn.',
      targetGrammar: ['いつ〜ましたか', '〜月〜日'],
      suggestedVocab: ['去年', '来ます', '誕生日', '日本'],
      sampleStarter: '去年の四月に日本へ来ました。誕生日は十月十日です。',
    },
  ],
  6: [
    {
      title: 'Cafe Routine & Invitation',
      instructionEn: 'Describe an action at a specific place using で + を, then politely invite a friend using 〜ませんか.',
      instructionVi: 'Kể một hoạt động tại địa điểm dùng trợ từ で và を, sau đó rủ bạn bằng 〜ませんか.',
      targetGrammar: ['〜で〜を〜ます', '〜ませんか'],
      suggestedVocab: ['喫茶店', 'コーヒー', '飲みます', 'いっしょに'],
      sampleStarter: '駅前の喫茶店でコーヒーを飲みます。いっしょに行きませんか。',
    },
    {
      title: 'Weekend Shopping Note',
      instructionEn: 'Explain what you bought at a department store yesterday and suggest meeting tomorrow with 〜ましょう.',
      instructionVi: 'Kể bạn đã mua gì ở cửa hàng bách hóa hôm qua và đề nghị gặp nhau vào ngày mai bằng 〜ましょう.',
      targetGrammar: ['〜を買います', '〜ましょう'],
      suggestedVocab: ['デパート', 'シャツ', '明日', '会います'],
      sampleStarter: '昨日デパートで新しいシャツを買いました。明日十時に会いましょう。',
    },
  ],
  7: [
    {
      title: 'Tools & Languages in Daily Life',
      instructionEn: 'Explain what tool or language you use to eat or send messages using で (means/instrument).',
      instructionVi: 'Viết về dụng cụ hoặc ngôn ngữ bạn dùng để ăn hoặc gửi tin nhắn với trợ từ で.',
      targetGrammar: ['〜で（道具・言語）', '〜をあげます'],
      suggestedVocab: ['はし', '日本語', 'メール', '書きます'],
      sampleStarter: '私は毎日日本語でレポートを書きます。はしでご飯を食べます。',
    },
    {
      title: 'Gift Exchange Story',
      instructionEn: 'Write who gave a gift to you or whom you received something from using もらいます / あげます.',
      instructionVi: 'Kể bạn đã tặng ai món quà gì hoặc nhận quà từ ai bằng 〜にあげます / 〜にもらいます.',
      targetGrammar: ['〜にあげます', '〜にもらいます'],
      suggestedVocab: ['誕生日', 'プレゼント', '花', '母'],
      sampleStarter: '誕生日に母に時計をもらいました。友だちに花をあげました。',
    },
  ],
  8: [
    {
      title: 'Describing Your Hometown & Food',
      instructionEn: 'Use both an い-adjective and a な-adjective (including a negative form) to describe your hometown or food.',
      instructionVi: 'Dùng cả tính từ đuôi い và tính từ đuôi な (có dạng phủ định) để miêu tả quê hương hoặc món ăn.',
      targetGrammar: ['い形容詞／な形容詞', '〜くないです／〜じゃありません'],
      suggestedVocab: ['静か[な]', '有名[な]', 'おいしい', '高い'],
      sampleStarter: '私の町は静かですが、あまり有名じゃありません。料理はとてもおいしいです。',
    },
    {
      title: 'Contrasting Two Seasons or Cities',
      instructionEn: 'Compare Tokyo or your city in two aspects using 〜が、〜.',
      instructionVi: 'Miêu tả hai mặt đối lập của Tokyo hoặc thành phố bạn sống bằng liên từ 〜が、〜.',
      targetGrammar: ['〜は〜ですが、〜', 'とても／あまり'],
      suggestedVocab: ['東京', 'にぎやか[な]', '便利[な]', '忙しい'],
      sampleStarter: '東京は便利ですが、物価が高いです。夜はにぎやかです。',
    },
  ],
  9: [
    {
      title: 'Hobbies, Skills & Reason (〜から)',
      instructionEn: 'State what you like or are good at using が好きです / が上手です, and give a reason with 〜から.',
      instructionVi: 'Nêu sở thích hoặc năng khiếu với が好きです / が上手です, kèm lý do bằng 〜から.',
      targetGrammar: ['〜が好きです／上手です', '〜から（理由）'],
      suggestedVocab: ['音楽', '料理', '少し', '毎日'],
      sampleStarter: '私は日本の音楽が好きです。毎日聞きますから、少しわかります。',
    },
    {
      title: 'Polite Declining with Reason',
      instructionEn: 'Explain why you cannot attend an event tonight using 時間がありませんから or 用事がありますから.',
      instructionVi: 'Viết lời từ chối khéo léo kèm lý do vì bận việc hoặc không có thời gian với 〜から.',
      targetGrammar: ['〜がありますから', '残念ですが'],
      suggestedVocab: ['今晩', '用事', '約束', '時間'],
      sampleStarter: '今晩は用事がありますから、いっしょに行けません。残念です。',
    },
  ],
  10: [
    {
      title: 'Neighborhood & Room Layout',
      instructionEn: 'Describe what objects or people exist in a specific place using います / あります and positional nouns.',
      instructionVi: 'Miêu tả vị trí đồ vật hoặc con người trong phòng/khu phố dùng います / あります và từ chỉ vị trí (上, 中, 近く...).',
      targetGrammar: ['〜に〜があります／います', '位置名詞（上・中・隣）'],
      suggestedVocab: ['机', '猫', '郵便局', '隣'],
      sampleStarter: '机の上にノートがあります。郵便局の隣に小さい喫茶店があります。',
    },
    {
      title: 'Where a Family Member Lives/Works',
      instructionEn: 'State where a family member or colleague currently is using 〜にいます.',
      instructionVi: 'Nói người thân hoặc đồng nghiệp hiện đang ở đâu bằng 〜にいます.',
      targetGrammar: ['〜は〜にいます', '〜や〜など'],
      suggestedVocab: ['家族', '事務所', '会議室', '駅'],
      sampleStarter: '田中さんは今、会議室にいます。駅の前には銀行や本屋などがあります。',
    },
  ],
  11: [
    {
      title: 'Counting Items & People',
      instructionEn: 'Use Japanese counters (一つ, 枚, 台, 人...) to list items on your desk or members in your family.',
      instructionVi: 'Dùng các lượng từ (一つ, 枚, 台, 人...) để kể số lượng đồ vật trên bàn hoặc thành viên gia đình.',
      targetGrammar: ['助数詞（〜つ・〜枚・〜人）', '全部で〜'],
      suggestedVocab: ['りんご', '切手', 'パソコン', '家族'],
      sampleStarter: '私の家族は全部で四人です。机の上にりんごが二つあります。',
    },
    {
      title: 'Duration & Frequency',
      instructionEn: 'Write how long you have studied Japanese (〜か月 / 年) and how many times a week you practice.',
      instructionVi: 'Viết bạn đã học tiếng Nhật bao lâu và luyện tập mấy lần một tuần (〜に〜回).',
      targetGrammar: ['期間（〜か月・〜年）', '〜に〜回'],
      suggestedVocab: ['一週間', '日本語', '練習します', 'かかります'],
      sampleStarter: '日本語を半年勉強しました。一週間に五回会話の練習をします。',
    },
  ],
  12: [
    {
      title: 'Comparing Two Things (より & のほうが)',
      instructionEn: 'Compare two cities, drinks, or seasons using 〜は〜より〜です or 〜と〜とどちらが〜ですか.',
      instructionVi: 'So sánh hai thành phố, đồ uống hoặc hai mùa dùng 〜は〜より〜です hoặc 〜のほうが〜です.',
      targetGrammar: ['〜は〜より〜です', '〜のほうが〜です'],
      suggestedVocab: ['夏', '冬', '電車', 'バス'],
      sampleStarter: '電車はバスより速いです。私は夏より冬のほうが好きです。',
    },
    {
      title: 'Your Favorite (#1) in a Category',
      instructionEn: 'Express which food, sport, or season you like best using 〜の中で〜が一番〜です.',
      instructionVi: 'Diễn đạt món ăn, môn thể thao hoặc mùa bạn thích nhất dùng mẫu 〜の中で〜が一番〜です.',
      targetGrammar: ['〜の中で〜が一番〜です', '〜でした'],
      suggestedVocab: ['季節', '春', '日本料理', '寿司'],
      sampleStarter: '日本の季節の中で春が一番きれいです。昨日の試験は簡単でした。',
    },
  ],
  13: [
    {
      title: 'Personal Desires (〜がほしい & 〜たいです)',
      instructionEn: 'Write one thing you want right now (〜がほしいです) and one action you want to do next year (〜たいです).',
      instructionVi: 'Viết một món đồ bạn muốn có ngay lúc này (〜がほしいです) và một việc bạn muốn làm (〜たいです).',
      targetGrammar: ['〜がほしいです', '〜たいです'],
      suggestedVocab: ['カメラ', '旅行します', '日本', '休み'],
      sampleStarter: '今、新しいカメラがほしいです。来年、家族と北海道へ旅行したいです。',
    },
    {
      title: 'Going Out with a Purpose (〜に行きます)',
      instructionEn: 'Describe going to a café, bookstore, or park for a specific purpose using V(ます-stem) + に行きます.',
      instructionVi: 'Viết câu đi đâu đó để làm gì bằng cấu trúc V(bỏ ます) + に行きます.',
      targetGrammar: ['V(ます)＋に行きます'],
      suggestedVocab: ['図書館', '借ります', '昼ごはん', 'レストラン'],
      sampleStarter: '昼ごはんを食べに近くのレストランへ行きます。午後、本を借りに図書館へ行きます。',
    },
  ],
  14: [
    {
      title: 'Polite Requests with 〜てください',
      instructionEn: 'Write two polite requests to a teacher or café staff using 〜てください.',
      instructionVi: 'Viết hai câu nhờ vả lịch sự gửi giáo viên hoặc nhân viên quán cà phê dùng 〜てください.',
      targetGrammar: ['〜てください'],
      suggestedVocab: ['ゆっくり', '話します', '見せます', '名前', '書きます'],
      sampleStarter: 'すみませんが、もう少しゆっくり話してください。ここに名前を書いてください。',
    },
    {
      title: 'Offering Help & Current Action (〜ましょうか / 〜ています)',
      instructionEn: 'Describe what someone is doing right now (〜ています) and offer to help using 〜ましょうか.',
      instructionVi: 'Miêu tả ai đó đang làm gì ngay lúc này (〜ています) và đề nghị giúp đỡ bằng 〜ましょうか.',
      targetGrammar: ['〜ています（現在進行）', '〜ましょうか'],
      suggestedVocab: ['雨', '降ります', '荷物', '持ちます'],
      sampleStarter: '外は今、雨が降っています。重いですね、荷物を持ちましょうか。',
    },
  ],
  15: [
    {
      title: 'Asking Permission & Stating Rules',
      instructionEn: 'Write a rule inside a museum or classroom using 〜てもいいです and 〜てはいけません.',
      instructionVi: 'Viết nội quy trong bảo tàng hoặc lớp học bằng 〜てもいいです và 〜てはいけません.',
      targetGrammar: ['〜てもいいです', '〜てはいけません'],
      suggestedVocab: ['写真', '撮ります', 'タバコ', '吸います'],
      sampleStarter: 'ここで写真を撮ってもいいですが、タバコを吸ってはいけません。',
    },
    {
      title: 'Occupation, Residence & Marital State',
      instructionEn: 'State where you live, work, or what you own using stative 〜ています.',
      instructionVi: 'Giới thiệu nơi bạn đang sống, làm việc hoặc trạng thái hiện tại dùng 〜ています.',
      targetGrammar: ['〜ています（状態・職業）'],
      suggestedVocab: ['住みます', '働きます', '知っています', '会社'],
      sampleStarter: '私は今東京に住んでいます。兄は大阪の病院で働いています。',
    },
  ],
  16: [
    {
      title: 'Chaining Daily Actions with て-Form',
      instructionEn: 'Connect 3 consecutive actions in your morning or evening routine using V1て、V2て、V3ます.',
      instructionVi: 'Nối 3 hành động liên tiếp trong buổi sáng hoặc buổi tối bằng thể て (V1て、V2て、V3ます).',
      targetGrammar: ['Vて、Vて、〜ます', '〜てから'],
      suggestedVocab: ['朝ごはん', '食べます', '出ます', '帰ります'],
      sampleStarter: '朝起きて、シャワーを浴びて、会社へ行きます。',
    },
    {
      title: 'Describing Appearance & Features',
      instructionEn: 'Describe a city or person using two adjectives joined with 〜くて / 〜で.',
      instructionVi: 'Miêu tả thành phố hoặc một người bằng cách nối hai tính từ dùng 〜くて / 〜で.',
      targetGrammar: ['い形〜くて', 'な形〜で'],
      suggestedVocab: ['親切', '元気', '大きい', 'きれい'],
      sampleStarter: '佐藤さんは親切で、とても元気です。この町は広くてきれいです。',
    },
  ],
  17: [
    {
      title: 'Negative Request & Obligation',
      instructionEn: 'Tell a friend not to do something (〜ないでください) and explain what you must do (〜なければなりません).',
      instructionVi: 'Nhắc bạn đừng làm điều gì đó (〜ないでください) và nêu việc bạn phải làm (〜なければなりません).',
      targetGrammar: ['〜ないでください', '〜なければなりません'],
      suggestedVocab: ['忘れます', '薬', '飲みます', '宿題'],
      sampleStarter: '明日の会議を忘れないでください。今晩、レポートを出さなければなりません。',
    },
    {
      title: 'No Need to Worry (〜なくてもいいです)',
      instructionEn: 'Reassure a classmate that they do not need to bring or do something tomorrow.',
      instructionVi: 'Trấn an bạn học rằng ngày mai không cần phải mang theo hoặc làm một việc gì đó bằng 〜なくてもいいです.',
      targetGrammar: ['〜なくてもいいです'],
      suggestedVocab: ['明日', '来ます', '持ってきます', '大丈夫'],
      sampleStarter: '明日は日曜日ですから、学校へ来なくてもいいです。',
    },
  ],
  18: [
    {
      title: 'Abilities & Hobbies (ことができます)',
      instructionEn: 'State a language or skill you can perform using 辞書形 + ことができます and introduce your hobby.',
      instructionVi: 'Nêu một kỹ năng bạn có thể làm bằng Vる + ことができます và giới thiệu sở thích (私の趣味は〜ことです).',
      targetGrammar: ['Vること（ことができます）', '趣味は〜ことです'],
      suggestedVocab: ['漢字', '弾きます', '趣味', '写真'],
      sampleStarter: '私は漢字を百ぐらい書くことができます。趣味はギターを弾くことです。',
    },
    {
      title: 'Before Doing Something (〜前に)',
      instructionEn: 'Explain a habit you always do before sleeping or eating using 〜前に.',
      instructionVi: 'Kể một thói quen bạn làm trước khi ngủ hoặc trước bữa ăn dùng mẫu 〜前に.',
      targetGrammar: ['Vる／Nの＋前に'],
      suggestedVocab: ['寝ます', '日記', '日本語', '復習します'],
      sampleStarter: '毎日寝る前に、少し日本語を復習します。',
    },
  ],
  19: [
    {
      title: 'Past Experiences (〜たことがあります)',
      instructionEn: 'Share one memorable experience you have had and one place you have never visited.',
      instructionVi: 'Chia sẻ một trải nghiệm đáng nhớ bạn từng làm và một nơi bạn chưa từng đến dùng 〜たことがあります.',
      targetGrammar: ['〜たことがあります'],
      suggestedVocab: ['富士山', '登ります', '北海道', '乗ります'],
      sampleStarter: '富士山に登ったことがありますが、北海道へ行ったことがありません。',
    },
    {
      title: 'Enumerating Weekend Activities (〜たり〜たり)',
      instructionEn: 'Describe two typical weekend activities using 〜たり〜たりします and mention a recent change with 〜なります.',
      instructionVi: 'Kể hai hoạt động thường làm cuối tuần bằng 〜たり〜たりします và một sự thay đổi gần đây với 〜くなります/になります.',
      targetGrammar: ['〜たり〜たりします', '〜くなります／になります'],
      suggestedVocab: ['買い物します', '洗濯します', '暖かい', '上手'],
      sampleStarter: '休みの日は本を読んだり、映画を見たりします。最近暖かくなりました。',
    },
  ],
  20: [
    {
      title: 'Casual Conversation with a Close Friend',
      instructionEn: 'Rewrite a polite statement into natural Plain Form (普通形) as if chatting with a close friend.',
      instructionVi: 'Viết 2–3 câu ở thể thông thường (普通形) như đang trò chuyện tự nhiên với bạn thân.',
      targetGrammar: ['普通形（Plain Form）'],
      suggestedVocab: ['明日', '行く', '食べる', '忙しい'],
      sampleStarter: '明日、いっしょにラーメンを食べに行かない？—うん、行くよ。',
    },
    {
      title: 'Casual Weekend Recap',
      instructionEn: 'Describe what you did yesterday using plain past tense (〜た / 〜なかった) without です・ます.',
      instructionVi: 'Kể về ngày hôm qua dùng thể quá khứ thông thường (〜た / 〜なかった), bỏ です và ます.',
      targetGrammar: ['普通形・過去（〜た／〜なかった）'],
      suggestedVocab: ['昨日', '楽しい', '暇', '遊ぶ'],
      sampleStarter: '昨日は暇だったから、家でずっと音楽を聞いていた。',
    },
  ],
  21: [
    {
      title: 'Stating Opinions (〜と思います)',
      instructionEn: 'Express your honest opinion about Japanese study or your city using 〜と思います.',
      instructionVi: 'Nêu quan điểm cá nhân về việc học tiếng Nhật hoặc thành phố bạn sống bằng mẫu 〜と思います.',
      targetGrammar: ['〜と思います'],
      suggestedVocab: ['便利', '大切', '日本', '難しい'],
      sampleStarter: '日本の電車はとても便利だと思います。毎日聞くことが大切だと思います。',
    },
    {
      title: 'Quoting What Someone Said (〜と言いました)',
      instructionEn: 'Report what a teacher or friend told you using 〜と言いました and add a confirmation tag 〜でしょう.',
      instructionVi: 'Thuật lại lời giáo viên hoặc bạn nói bằng 〜と言いました và đặt câu xác nhận dùng 〜でしょう.',
      targetGrammar: ['〜と言いました', '〜でしょう？'],
      suggestedVocab: ['先生', '試験', '来週', '天気'],
      sampleStarter: '先生は来週試験があると言いました。明日は雨が降るでしょう？',
    },
  ],
  22: [
    {
      title: 'Noun Modification with Relative Clauses',
      instructionEn: 'Describe a person, photo, or gift using a modifying clause before a noun (e.g., 私が撮った写真).',
      instructionVi: 'Dùng mệnh đề định ngữ bổ nghĩa trực tiếp cho danh từ (ví dụ: 私が撮った写真, 明日会う人).',
      targetGrammar: ['普通形＋名詞（名詞修飾）'],
      suggestedVocab: ['写真', '撮ります', 'メガネ', 'かけます'],
      sampleStarter: 'これは先週京都で撮った写真です。あそこでメガネをかけている人は鈴木さんです。',
    },
    {
      title: 'Dream Home or Future Plan',
      instructionEn: 'Explain what kind of house or job you want using a descriptive clause + 〜がほしいです.',
      instructionVi: 'Miêu tả ngôi nhà hoặc công việc bạn mong muốn dùng mệnh đề định ngữ + 〜がほしいです.',
      targetGrammar: ['連体修飾節＋名詞'],
      suggestedVocab: ['庭', '広い', '家', '住みます'],
      sampleStarter: '私は大きい木がある静かな家に住みたいです。',
    },
  ],
  23: [
    {
      title: 'Time Clause with 〜とき',
      instructionEn: 'Explain what you say or do when going out or when you have free time using 〜とき.',
      instructionVi: 'Viết thói quen bạn làm khi ra ngoài hoặc khi rảnh rỗi dùng cấu trúc 〜とき.',
      targetGrammar: ['〜とき（時）'],
      suggestedVocab: ['出かけます', '暇な', '眠い', 'コーヒー'],
      sampleStarter: '会社へ行くとき、電車の中で本を読みます。眠いとき、熱いコーヒーを飲みます。',
    },
    {
      title: 'Cause & Effect with 〜と (Conditional)',
      instructionEn: 'Write a natural consequence or street direction using Vる + と (e.g., turning right or pressing a button).',
      instructionVi: 'Mô tả hệ quả tất nhiên hoặc chỉ đường dùng mẫu Vる + と (ví dụ: rẽ phải là thấy nhà ga).',
      targetGrammar: ['Vる＋と〜（条件・道案内）'],
      suggestedVocab: ['右', '曲がります', '駅', '押します'],
      sampleStarter: 'あの角を右へ曲がると、大きい病院があります。このボタンを押すと、お釣りが出ます。',
    },
  ],
  24: [
    {
      title: 'Gratitude for Help Received (〜てくれます)',
      instructionEn: 'Describe how a teacher, friend, or family member kindly helped YOU using 〜てくれます / 〜てくれました.',
      instructionVi: 'Kể việc thầy cô, bạn bè hoặc người thân đã làm giúp bạn bằng mẫu 〜てくれます / 〜てくれました.',
      targetGrammar: ['〜てくれます'],
      suggestedVocab: ['日本語', '教えます', '直します', '手伝います'],
      sampleStarter: '佐藤さんはいつも私の日本語の作文を直してくれます。友達が引っ越しを手伝ってくれました。',
    },
    {
      title: 'Helping Others & Asking Favors (〜てあげます / 〜てもらいます)',
      instructionEn: 'Write 2 sentences contrasting an action you did for someone (〜てあげます) and one you had done for you (〜てもらいます).',
      instructionVi: 'Viết 2 câu đối chiếu việc bạn làm giúp ai đó (〜てあげます) và việc bạn được ai giúp (〜てもらいます).',
      targetGrammar: ['〜てあげます', '〜てもらいます'],
      suggestedVocab: ['写真', '見せます', '駅', '送ります'],
      sampleStarter: '私は妹に漢字を教えてあげました。兄に駅まで車で送ってもらいました。',
    },
  ],
  25: [
    {
      title: 'If / When Conditions (〜たら)',
      instructionEn: 'Write what you will do once you finish studying or if it rains tomorrow using 〜たら.',
      instructionVi: 'Viết dự định của bạn nếu trời mưa hoặc sau khi làm xong việc gì đó bằng mẫu 〜たら.',
      targetGrammar: ['〜たら（仮定・完了後）'],
      suggestedVocab: ['雨', '降ります', '日本', '着きます'],
      sampleStarter: '来月日本へ着いたら、すぐ東京の友達に電話します。雨が降ったら、家にいます。',
    },
    {
      title: 'Even If Concession (〜ても)',
      instructionEn: 'Express determination to keep studying or working even if something is difficult/expensive using 〜ても.',
      instructionVi: 'Thể hiện sự quyết tâm làm gì đó dù cho khó khăn hoặc bận rộn dùng mẫu 〜ても.',
      targetGrammar: ['〜ても（逆接条件）'],
      suggestedVocab: ['難しい', '忙しい', '諦めません', '頑張ります'],
      sampleStarter: '漢字は難しくても、毎日少しずつ書きます。忙しくても、諦めません。',
    },
  ],
  26: [
    {
      title: 'Giving Reasons with 〜んです',
      instructionEn: 'Explain why you were late, absent, or need help using Plain Form + んです / なんです.',
      instructionVi: 'Giải thích lý do bạn đi trễ, nghỉ học hoặc cần giúp đỡ bằng mẫu thể thông thường + んです / なんです.',
      targetGrammar: ['〜んです', '〜なんです'],
      suggestedVocab: ['熱', '都合が悪い', '電車', '遅れます'],
      sampleStarter: '昨日、熱があったんです。それで、会社を休みました。明日はちょっと都合が悪いんです。',
    },
    {
      title: 'Soft Polite Favor (〜んですが、〜ていただけませんか)',
      instructionEn: 'Preface your situation with 〜んですが and ask someone politely to check, teach, or lend something.',
      instructionVi: 'Mở đầu bối cảnh bằng 〜んですが và nhờ vả lịch sự bằng 〜ていただけませんか.',
      targetGrammar: ['〜んですが、〜ていただけませんか'],
      suggestedVocab: ['日本語', '作文', '連絡します', '教えます'],
      sampleStarter: '日本語のメールを書いたんですが、ちょっと見ていただけませんか。',
    },
  ],
  27: [
    {
      title: 'Personal Abilities & Limits (可能動詞 & 〜しか〜ない)',
      instructionEn: 'Write what skills you can do using potential verbs with が, and one limit using 〜しか〜ません.',
      instructionVi: 'Kể các kỹ năng bạn có thể làm dùng động từ khả năng (với trợ từ が) và một giới hạn dùng 〜しか〜ません.',
      targetGrammar: ['Nが Potential Verb', '〜しか〜ません'],
      suggestedVocab: ['漢字', '話せます', '泳げます', '作れます'],
      sampleStarter: '私は日本語が少し話せますが、漢字は簡単な字しか書けません。',
    },
    {
      title: 'Sights & Sounds Around You (見えます・聞こえます)',
      instructionEn: 'Describe what you can naturally see or hear from your room or neighborhood using 見えます / 聞こえます.',
      instructionVi: 'Miêu tả cảnh vật hoặc âm thanh tự nhiên nghe/thấy được từ phòng của bạn dùng 見えます / 聞こえます.',
      targetGrammar: ['〜が見えます', '〜が聞こえます'],
      suggestedVocab: ['窓', '山', '声', '景色'],
      sampleStarter: '部屋の窓から高い山が見えます。朝は鳥の声がよく聞こえます。',
    },
  ],
  28: [
    {
      title: 'Multitasking Habits (Vます ながら & Vています)',
      instructionEn: 'Write one simultaneous action using Vますながら and one daily habit using Vています.',
      instructionVi: 'Viết một câu vừa làm việc A vừa làm việc B dùng Vますながら và một thói quen hằng ngày dùng Vています.',
      targetGrammar: ['Vます ながら', 'Vています (習慣)'],
      suggestedVocab: ['音楽', 'コーヒー', '毎朝', '走ります'],
      sampleStarter: '音楽を聞きながら、朝ご飯を作ります。健康のために毎朝公園を走っています。',
    },
    {
      title: 'Listing Reasons & Qualities (〜し、〜し、それに)',
      instructionEn: 'Recommend a town, restaurant, or friend by listing 2–3 good traits using 〜し、〜し、それに.',
      instructionVi: 'Giới thiệu một thành phố, quán ăn hoặc người bạn bằng cách liệt kê 2–3 ưu điểm dùng 〜し、〜し、それに.',
      targetGrammar: ['〜し、〜し', 'それに'],
      suggestedVocab: ['静か', '便利', '親切', '熱心'],
      sampleStarter: 'この町は駅に近いし、スーパーも多いです。それに、静かで住みやすいです。',
    },
  ],
  29: [
    {
      title: 'Noticing States & Mishaps (自動詞ています & 〜てしまいました)',
      instructionEn: 'Describe an observed state (e.g., window open, item broken) and an accidental mishap using 〜てしまいました.',
      instructionVi: 'Miêu tả trạng thái quan sát thấy (tự động từ + ています) và một sự cố lỡ tay dùng 〜てしまいました.',
      targetGrammar: ['Nが 自動詞ています', 'Vてしまいました'],
      suggestedVocab: ['窓', '鍵', '壊れます', '忘れます'],
      sampleStarter: '教室の電気がついていますよ。あっ、電車の中に傘を忘れてしまいました。',
    },
  ],
  30: [
    {
      title: 'Prepared Arrangements (他動詞てあります & 〜ておきます)',
      instructionEn: 'Describe what is already arranged in a room (てあります) and what you will prepare beforehand (ておきます).',
      instructionVi: 'Miêu tả những gì đã được sắp đặt sẵn (てあります) và việc bạn sẽ chuẩn bị trước (ておきます).',
      targetGrammar: ['Nが 他動詞てあります', 'Vておきます'],
      suggestedVocab: ['壁', '予定', '予約します', '並べます'],
      sampleStarter: '壁に旅行の地図が貼ってあります。出発の前にホテルを予約しておきます。',
    },
  ],
  31: [
    {
      title: 'Volitional Future Plans (〜ようと思っています・〜つもりです)',
      instructionEn: 'Write about your study or career plans for the next year using Volitional + と思っています and 〜つもりです.',
      instructionVi: 'Viết về kế hoạch học tập hoặc công việc năm tới bằng Thể Ý chí + と思っています và 〜つもりです.',
      targetGrammar: ['意向形＋と思っています', 'Vる／Vない つもりです', 'まだ Vていません'],
      suggestedVocab: ['卒業します', '試験', '受けます', '続けます'],
      sampleStarter: '来年大学を卒業したら、日本で働こうと思っています。まだ会社は決めていませんが、N4を受けるつもりです。',
    },
  ],
  32: [
    {
      title: 'Health Advice & Weather Forecast (〜たほうがいい・〜でしょう／〜かもしれません)',
      instructionEn: 'Give someone health advice using 〜た/ないほうがいいです and add a weather or exam prediction with でしょう / かもしれません.',
      instructionVi: 'Đưa ra lời khuyên sức khỏe bằng 〜た/ないほうがいいです kèm một dự đoán dùng 〜でしょう hoặc 〜かもしれません.',
      targetGrammar: ['Vた／Vない ほうがいいです', '〜でしょう', '〜かもしれません'],
      suggestedVocab: ['運動します', '無理', '冷やします', '晴れます'],
      sampleStarter: '風邪をひいたときは、無理をしないで早く寝たほうがいいですよ。明日は晴れるかもしれません。',
    },
  ],
  33: [
    {
      title: 'Signs, Definitions & Relaying Messages (〜という意味・伝えていただけませんか)',
      instructionEn: 'Explain the meaning of a public sign using 〜という意味です and write a polite message relay with 〜と伝えていただけませんか.',
      instructionVi: 'Giải thích một biển báo công cộng bằng 〜という意味です và viết câu nhờ nhắn lại dùng 〜と伝えていただけませんか.',
      targetGrammar: ['命令形・禁止形（〜な）', '〜という意味です', '〜と伝えていただけませんか'],
      suggestedVocab: ['立入禁止', '規則', '守ります', '伝えます'],
      sampleStarter: '「立入禁止」は「ここに入るな」という意味です。先生に「10分遅れます」と伝えていただけませんか。',
    },
  ],
  34: [
    {
      title: 'Following Instructions & Unchanged States (〜とおりに・〜あとで・〜まま)',
      instructionEn: 'Explain steps to build or cook something using とおりに and あとで, plus one mistake using Vたまま.',
      instructionVi: 'Hướng dẫn các bước thực hiện một việc bằng 〜とおりに và 〜あとで, kèm một tình huống giữ nguyên trạng thái dùng 〜まま.',
      targetGrammar: ['Nの／Vた とおりに', 'Vた／Nの あとで', 'Vた まま'],
      suggestedVocab: ['説明書', '図', '組み立てます', '折ります'],
      sampleStarter: '説明書を読んだあとで、図のとおりに組み立ててください。昨日は電気をつけたまま寝てしまいました。',
    },
  ],
  35: [
    {
      title: 'Conditions & Correlative Change (〜ば・〜ば〜ほど・Nなら)',
      instructionEn: 'Write one seasonal/general condition with ば, one "more X, more Y" sentence with 〜ば〜ほど, and a travel tip with Nなら.',
      instructionVi: 'Viết một câu điều kiện ば, một câu càng... càng... (〜ば〜ほど) và một gợi ý chủ đề bằng Nなら.',
      targetGrammar: ['条件形（〜ば）', '〜ば〜ほど', 'N なら'],
      suggestedVocab: ['咲きます', '変わります', '島', '楽'],
      sampleStarter: '春になればきれいな花が咲きます。日本語は練習すればするほど上手になります。静かな島なら沖縄がおすすめです。',
    },
  ],
  36: [
    {
      title: 'Efforts & New Habits (〜ようになる・〜ようにする)',
      instructionEn: 'Describe one Japanese skill you became able to do (〜ようになりました) and one daily health or study effort you practice (〜ようにしています).',
      instructionVi: 'Mô tả một kỹ năng tiếng Nhật bạn đã làm được (〜ようになりました) và một thói quen bạn đang cố gắng duy trì mỗi ngày (〜ようにしています).',
      targetGrammar: ['Vる／Vない ようになります', 'Vる／Vない ようにしています', 'Vる ように（目的）'],
      suggestedVocab: ['慣れます', '増えます', '聞こえます', '運動'],
      sampleStarter: '毎日日本人の音声を聞いているので、少しずつ聞き取れるようになりました。病気にならないように、毎日歩くようにしています。',
    },
  ],
  37: [
    {
      title: 'Passive Voice & Cultural Facts (受身形・〜によって)',
      instructionEn: 'Write one personal passive sentence (〜に褒められました／叱られました) and one cultural/historical fact using 〜によって.',
      instructionVi: 'Viết một câu bị động cá nhân (〜に褒められました/叱られました) và một sự thật văn hóa dùng 〜によって.',
      targetGrammar: ['N に V（受身）られます', 'N1 は N2 によって Vられます', 'N で 作られます'],
      suggestedVocab: ['褒めます', '叱ります', '翻訳します', '描きます'],
      sampleStarter: '日本語のスピーチが上手だったので、先生に褒められました。有名な漫画は才能のある作家によって描かれました。',
    },
  ],
  38: [
    {
      title: 'Nominalizing Actions with の (〜のが好き・〜のを忘れました)',
      instructionEn: 'Write what hobby you enjoy doing using 〜のが好きです, and one slip-up using 〜のを忘れました.',
      instructionVi: 'Viết về sở thích của bạn với 〜のが好きです và một lần quên làm việc gì đó với 〜のを忘れました.',
      targetGrammar: ['Vる のが 好き/上手です', 'Vる のを 忘れました', 'Plain のは N です'],
      suggestedVocab: ['星', '写真', '充電', '確認'],
      sampleStarter: '私は夜空の星を見るのが大好きです。昨日、撮影に行く前にカメラを充電するのを忘れてしまいました。',
    },
  ],
  39: [
    {
      title: 'Causes of Feelings & Polite Reasons (〜て／〜で・〜ので)',
      instructionEn: 'Explain an emotional reaction using Vて/Adjて (安心しました・驚きました) and write a polite apology or excuse with 〜ので.',
      instructionVi: 'Diễn đạt cảm xúc theo nguyên nhân dùng Vて/Adjて và viết một lời xin lỗi/trình bày lý do lịch sự bằng 〜ので.',
      targetGrammar: ['Vて / Adjて（原因）', 'N で（災害・事故）', 'Plain ので（丁寧な理由）'],
      suggestedVocab: ['遅れます', '驚きます', '台風', '安心'],
      sampleStarter: '台風で電車が止まったので、会議に遅れてしまいました。友達が無事だと聞いて、本当に安心しました。',
    },
  ],
  40: [
    {
      title: 'Embedded Questions & Trying Out (〜かどうか・〜てみる)',
      instructionEn: 'Write one uncertain question using 〜かどうか分かりません (or Question-word + か) and one thing you want to try with 〜てみます.',
      instructionVi: 'Viết một câu hỏi lồng dùng 〜かどうか分かりません và một trải nghiệm bạn muốn làm thử bằng 〜てみます.',
      targetGrammar: ['疑問詞＋か 分かりません', '〜かどうか 確かめます', 'Vて みます'],
      suggestedVocab: ['確かめます', '登ります', '量ります', '間違い'],
      sampleStarter: '来週、友達が富士山に登るかどうかまだ分かりません。天気がいい日に一度山頂まで登ってみたいです。',
    },
  ],
  41: [
    {
      title: 'Polite Giving & Receiving (いただく・くださる・ていただけますか)',
      instructionEn: 'Write thank-you notes expressing what a teacher or boss did for you using くださいました / いただきました, plus a polite request with 〜ていただけますか.',
      instructionVi: 'Viết lời cảm ơn thầy cô hoặc cấp trên bằng くださいました / いただきました kèm một câu nhờ vả lịch sự 〜ていただけますか.',
      targetGrammar: ['〜を いただきました / くださいました', 'Vて いただきました / くださいました', 'Vて いただけますか'],
      suggestedVocab: ['お祝い', '万年筆', '届けます', '先生'],
      sampleStarter: '卒業のお祝いに、先生から万年筆をいただきました。お時間があるとき、この手紙を読んでいただけますか。',
    },
  ],
  42: [
    {
      title: 'Goals & Utility (〜ために・〜のに使います)',
      instructionEn: 'Share a future goal using Vる/Nの ために and describe a useful tool or app using 〜のに 便利です / 使います.',
      instructionVi: 'Chia sẻ mục tiêu tương lai bằng 〜ために và mô tả một ứng dụng/dụng cụ hữu ích bằng 〜のに 便利です / 使います.',
      targetGrammar: ['Vる／Nの ために', 'Vる／N に（のに）使います', 'Vる のに 便利・必要です'],
      suggestedVocab: ['将来', '貯金', '費用', 'アプリ'],
      sampleStarter: '将来自分の店を開くために、毎月貯金しています。この家計簿アプリは、毎日の費用を計算するのにとても便利です。',
    },
  ],
  43: [
    {
      title: 'Visual Signs & Errands (〜そうです・〜てきます)',
      instructionEn: 'Describe two things you notice visually with 〜そうです (e.g., rain about to fall, food looking delicious) and a quick errand with 〜てきます.',
      instructionVi: 'Miêu tả hai dấu hiệu quan sát trực tiếp bằng 〜そうです và một việc đi ra ngoài làm rồi quay lại bằng 〜てきます.',
      targetGrammar: ['Vます そうです（今にも）', 'Adj そうです', 'Vて きます'],
      suggestedVocab: ['降りそう', 'おいしそう', '倒れそう', '買ってくる'],
      sampleStarter: '雲が黒くて、今にも雨が降りそうです。駅前のスーパーでパンと水を買ってきます。',
    },
  ],
  44: [
    {
      title: 'Excess, Ease & Decisions (〜すぎる・〜やすい/にくい・〜にする)',
      instructionEn: 'Mention something you overdid with 〜すぎました, compare ease/difficulty with 〜やすい/にくい, and state a personal decision with 〜にします.',
      instructionVi: 'Kể một việc làm quá mức với 〜すぎました, một nhận xét dễ/khó với 〜やすい/にくい và một lựa chọn quyết định dùng 〜にします.',
      targetGrammar: ['Vます／Adj すぎます', 'Vます やすい／にくい', 'N に します／Adj くします'],
      suggestedVocab: ['食べすぎ', '使いやすい', '味付け', '薄くします'],
      sampleStarter: '昨日は晩ご飯を食べすぎました。この部屋は明るくて住みやすいです。健康のために、料理の味を薄くします。',
    },
  ],
  45: [
    {
      title: 'Emergencies & Unfulfilled Expectations (〜場合は・〜のに)',
      instructionEn: 'Write one rule or instruction starting with 〜場合は and one disappointing contrast sentence using Plain 〜のに.',
      instructionVi: 'Viết một quy tắc xử lý tình huống với 〜場合は và một câu biểu thị kết quả trái mong đợi dùng 〜のに.',
      targetGrammar: ['Vる／Vた／Nの 場合は', 'Plain のに（逆接）', '〜ことになっています'],
      suggestedVocab: ['火災', '避難', '遅刻', '目覚まし'],
      sampleStarter: '火災ベルが鳴った場合は、階段で外へ避難してください。昨夜早く寝たのに、今朝は遅刻してしまいました。',
    },
  ],
  46: [
    {
      title: 'Exact Aspect & Certainty (〜ところです・〜ばかり・〜はずです)',
      instructionEn: 'Write one sentence with ところです (about to / doing / just finished), one with Vたばかり, and one confident deduction using はずです.',
      instructionVi: 'Viết câu diễn tả đúng thời điểm bằng ところです, hành động vừa mới làm với たばかり và suy đoán chắc chắn với はずです.',
      targetGrammar: ['Vる／Vている／Vた ところです', 'Vた ばかりです', 'Plain はずです'],
      suggestedVocab: ['出かけるところ', '焼きたて', '宅配便', '届くはず'],
      sampleStarter: '今ちょうど昼ご飯を食べているところです。先週日本へ来たばかりですが、もうすぐ宅配便が届くはずです。',
    },
  ],
  47: [
    {
      title: 'Hearsay & Sensory Inference (〜によると〜そうです・〜ようです)',
      instructionEn: 'Report news you heard using 〜によると〜そうです, and make an inference from sensory clues using 〜ようです and 〜がします.',
      instructionVi: 'Thuật lại tin tức nghe được qua nguồn tin (〜によると〜そうです) kèm một phán đoán từ dấu hiệu thực tế (〜ようです / 〜がします).',
      targetGrammar: ['〜によると 〜そうです（伝聞）', 'Plain ようです（推量）', '音・におい・声がします'],
      suggestedVocab: ['天気予報', 'ニュース', '完成', 'におい'],
      sampleStarter: '天気予報によると、明日は午後から晴れるそうです。コーヒーのいいにおいがしますから、店が開いたようです。',
    },
  ],
  48: [
    {
      title: 'Causative & Asking Permission (使役形・〜させていただけませんか)',
      instructionEn: 'Write about something your parent/teacher made or let you do using Causative (させました/せてくれました), and make a polite permission request with 〜させていただけませんか.',
      instructionVi: 'Viết về việc bố mẹ/thầy cô bắt làm hoặc cho phép làm bằng Thể Sai khiến, kèm một câu xin phép lịch sự 〜させていただけませんか.',
      targetGrammar: ['N に/を V（使役）させます', 'Vさせて くれます', 'Vさせて いただけませんか'],
      suggestedVocab: ['厳しい', '自由', '留学', '許します'],
      sampleStarter: '父は私に好きな大学を自由に選ばせてくれました。来月、会社の会議を見学させていただけませんか。',
    },
  ],
  49: [
    {
      title: 'Respectful Honorifics (尊敬語: いらっしゃる・お〜になる)',
      instructionEn: 'Describe a manager’s or professor’s actions respectfully using Sonkeigo (いらっしゃる, おっしゃる, お＋Vます＋になります, お〜ください).',
      instructionVi: 'Miêu tả hành động của sếp hoặc giáo sư bằng Tôn kính ngữ (いらっしゃる, おっしゃる, お＋Vます＋になります, お〜ください).',
      targetGrammar: ['いらっしゃる・おっしゃる・召し上がる', 'お＋Vます＋になります', 'お＋Vます＋ください'],
      suggestedVocab: ['社長', 'お客様', 'お帰り', 'お席'],
      sampleStarter: '社長はもう会議室にいらっしゃいます。お客様、どうぞこちらのお席におかけになって、お茶を召し上がってください。',
    },
  ],
  50: [
    {
      title: 'Humble Business Etiquette & N4 Capstone (謙譲語: 参る・申す・お〜する)',
      instructionEn: 'Write a short polite business greeting or thank-you message to a mentor using Kenjougo (参ります, 申します, お/ご〜いたします, 存じます).',
      instructionVi: 'Viết một lời chào công sở hoặc thư cảm ơn trang trọng gửi thầy/sếp bằng Khiêm nhường ngữ (参ります, 申します, お/ご〜いたします, 存じます).',
      targetGrammar: ['参る・申す・伺う・存じる', 'お/ご＋Vます＋します/いたします', 'ございます・でございます'],
      suggestedVocab: ['案内', 'ご指導', '感謝', 'お礼'],
      sampleStarter: 'はじめまして、ナムと申します。これまで先生にご指導いただき、心から感謝いたしております。来週お礼に伺います。',
    },
  ],
  51: [
    {
      title: 'First-Time Insights & Humble Service (〜てはじめて・〜ております)',
      instructionEn: 'Write 2–3 sentences about something you understood only after experiencing it (〜てはじめて) and describe a polite ongoing action using 〜ております.',
      instructionVi: 'Viết 2–3 câu về điều bạn chỉ hiểu ra sau khi trực tiếp trải nghiệm (〜てはじめて) kèm một hành động lịch sự tiếp diễn dùng 〜ております.',
      targetGrammar: ['Vてはじめて', 'Nにとって', 'Vております・Vていらっしゃる'],
      suggestedVocab: ['迎えます', '接します', '案内所', '魅力'],
      sampleStarter: '日本人と接してはじめて、言葉の裏にある優しい気持ちが分かりました。私たちは毎日駅でお客様をご案内しております。',
    },
  ],
  52: [
    {
      title: 'Giving Advice & Avoiding Pointless Worry (〜べきだ・〜わけがない)',
      instructionEn: 'Write advice using 〜べきだ and explain what cannot possibly work using 〜わけがない or a daily rule using 〜ことにしている.',
      instructionVi: 'Viết lời khuyên với 〜べきだ kết hợp câu bác bỏ khả năng với 〜わけがない hoặc thói quen tự đặt ra dùng 〜ことにしている.',
      targetGrammar: ['Vるべきだ', 'Plain わけがない', 'Nばかり・〜ことにしている'],
      suggestedVocab: ['苦労します', '悩みます', '相談', '習慣'],
      sampleStarter: '困った時は一人で悩んでばかりいないで、すぐ誰かに相談すべきです。私はわからない言葉をその日のうちに調べることにしています。',
    },
  ],
  53: [
    {
      title: 'Smart Comparisons & Balanced Nuance (〜に比べて・〜わけではない)',
      instructionEn: 'Compare two ways of shopping or living using 〜に比べて, and clarify a misconception using 〜わけではない.',
      instructionVi: 'So sánh hai cách mua sắm hoặc sinh hoạt dùng 〜に比べて và đính chính một hiểu lầm bằng 〜わけではない.',
      targetGrammar: ['N1はN2に比べて', 'Plain ほど〜ない', 'Plain わけではない'],
      suggestedVocab: ['比べます', '返品します', '節約します', '品質'],
      sampleStarter: 'ネット買い物は店に行くのに比べてとても便利です。しかし、安いからといって必ずしも品質が悪いというわけではありません。',
    },
  ],
  54: [
    {
      title: 'Attribution of Outcomes & Timing (おかげで vs せいで・〜うちに)',
      instructionEn: 'Contrast a positive result (おかげで) or regrettable consequence (ばかりに / せいで), and add a time-window action using 〜うちに.',
      instructionVi: 'Viết câu nêu kết quả tích cực (おかげで) hoặc đáng tiếc (ばかりに / せいで) kèm việc cần làm tranh thủ trước khi muộn (〜うちに).',
      targetGrammar: ['〜うちに', 'おかげで vs せいで', '〜ばかりに'],
      suggestedVocab: ['診察します', '治療します', '予防', '睡眠'],
      sampleStarter: '症状がひどくならないうちに病院へ行ったおかげで、すぐ元気になりました。毎日の規則正しい生活のおかげで健康を保てています。',
    },
  ],
  55: [
    {
      title: 'Cultural Overview & Examples (〜をはじめ・〜によって)',
      instructionEn: 'Introduce two seasonal traditions in your country or Japan using 〜をはじめ and explain regional differences with 〜によって.',
      instructionVi: 'Giới thiệu nét văn hóa theo mùa dùng 〜をはじめ (tiêu biểu là) và nêu sự khác biệt theo vùng/người dùng 〜によって.',
      targetGrammar: ['Nをはじめ', 'Nによって', 'Nに関して・〜とともに'],
      suggestedVocab: ['暮らします', '分別します', '行事', '地域'],
      sampleStarter: '日本の春には花見をはじめ、楽しい季節の行事がたくさんあります。言葉や習慣は地域によって少し異なりますが、お祭りはどこも賑やかです。',
    },
  ],
  56: [
    {
      title: 'Unstoppable Emotion & Tendencies (〜ずにはいられない・〜がち)',
      instructionEn: 'Express an irresistible feeling (〜ずにはいられない / 〜てたまらない) or a common habit/tendency (〜がちだ).',
      instructionVi: 'Diễn tả cảm xúc không kìm được (〜ずにはいられない / 〜てたまらない) hoặc xu hướng hay mắc phải (〜がちだ).',
      targetGrammar: ['Vないずにはいられない', 'Vてたまらない', 'Vます／N がちだ'],
      suggestedVocab: ['譲ります', '協力します', '感情的', '後悔'],
      sampleStarter: '忙しい日が続くと、つい家族にきつい言葉を言ってしまいがちです。友人の優しさに触れると、感謝せずにはいられません。',
    },
  ],
  57: [
    {
      title: 'Gradual Change & Key Occasion (〜につれて・〜にあたって)',
      instructionEn: 'Describe how your interest or skill grew over time (〜につれて) and what you prepared when starting a project (〜にあたって).',
      instructionVi: 'Miêu tả sự thay đổi song hành theo thời gian (〜につれて) và bước chuẩn bị trước khi bắt đầu một việc trọng đại (〜にあたって).',
      targetGrammar: ['Vるにつれて', 'Vるにあたって', 'Nを中心に・を通じて'],
      suggestedVocab: ['調査します', '発表します', '理解します', '現場'],
      sampleStarter: '日本語の小説を読み進めるにつれて、日本の文化も深く分かるようになってきました。発表にあたって、大切な資料をまとめました。',
    },
  ],
  58: [
    {
      title: 'Nostalgic Habits & Lasting Events (〜たものだ・〜きり)',
      instructionEn: 'Share a fond memory of what you used to do (〜たものだ) and mention something that has remained unchanged since a past event (〜たきり).',
      instructionVi: 'Chia sẻ một kỷ niệm hoài niệm về thói quen xưa (〜たものだ) và một việc từ lần đó đến nay chưa lặp lại (〜たきり).',
      targetGrammar: ['Vたものだ（回想）', 'Vたきり', 'Nというより・〜ないことはない'],
      suggestedVocab: ['憧れます', '同窓会', '部活', '懐かしい'],
      sampleStarter: '高校時代は部活の後でよく友達とラーメンを食べに行ったものです。卒業したきり会っていない仲間とも、いつか再会したいです。',
    },
  ],
  59: [
    {
      title: 'Risk & Unavoidable Duty (〜かねない・〜ざるを得ない)',
      instructionEn: 'Warn about an undesirable risk (〜かねない / 恐れがある) and state what must unavoidably be done (〜ざるを得ない).',
      instructionVi: 'Cảnh báo một nguy cơ xấu có thể xảy ra (〜かねない / 恐れがある) và hành động bắt buộc phải làm (〜ざるを得ない).',
      targetGrammar: ['Vますかねない', 'Vないざるを得ない', 'Vる恐れがある'],
      suggestedVocab: ['紛失します', '漏れます', '補います', '最小限'],
      sampleStarter: 'パスワードを簡単にしておくと、大切な情報が漏れかねません。ミスが起きた時は、すぐに上司へ報告して謝罪せざるを得ません。',
    },
  ],
  60: [
    {
      title: 'Business Etiquette & Prompt Follow-up (〜上で・〜次第・〜どおり)',
      instructionEn: 'Explain a workplace step done after checking/consulting first (〜た上で) and promise immediate follow-up using 〜次第.',
      instructionVi: 'Viết quy trình công việc sau khi đã xác nhận kỹ mới làm (〜た上で) kèm lời hẹn hành động ngay khi xong việc với 〜次第.',
      targetGrammar: ['Vた上で・Nの上で', 'Vます次第', 'Nのどおりに'],
      suggestedVocab: ['延長します', '欠席します', '報告します', '都合'],
      sampleStarter: '相手の都合を確認した上で、新しい会議の日程を調整しましょう。詳しい資料がまとまり次第、メールでお送りいたします。',
    },
  ],
  61: [
    {
      title: 'Planning & Target Audience (〜向けに・〜に向けて・〜こととする)',
      instructionEn: 'Outline a community or study event tailored for a group (〜向けに) and the preparations underway toward it (〜に向けて).',
      instructionVi: 'Viết kế hoạch sự kiện dành cho đối tượng cụ thể (〜向けに) và những bước chuẩn bị hướng tới sự kiện đó (〜に向けて).',
      targetGrammar: ['N向けに', 'Nに向けて', '〜こととする・〜予定だ'],
      suggestedVocab: ['開始します', '実行します', '進めます', '配布'],
      sampleStarter: '外国人留学生向けに日本の生活相談会を開くこととしました。来月の開催に向けて、分かりやすい日本語の案内を作っています。',
    },
  ],
  62: [
    {
      title: 'Deep Emotion & Moving Experiences (〜てならない・〜ものがある)',
      instructionEn: 'Describe a moment that touched you deeply using 〜てならない (unbearably…) or 〜ものがある (genuinely moving).',
      instructionVi: 'Kể lại khoảnh khắc khiến bạn xúc động hoặc cảm nhận sâu sắc bằng 〜てならない hoặc 〜ものがある.',
      targetGrammar: ['Aくて・Vてならない', 'Vるものがある', '〜思いをする'],
      suggestedVocab: ['感動します', '喜びます', '励ます', '感謝'],
      sampleStarter: '初めて日本へ来た日は不安でなりませんでしたが、周囲の人の笑顔に励まされました。先輩の優しさには胸を打たれるものがあります。',
    },
  ],
  63: [
    {
      title: 'Workplace Roles & Inclusive Scope (〜として・〜のもとで・〜に限らず)',
      instructionEn: 'Describe your role or dream workplace using 〜として, 〜のもとで, and 〜に限らず.',
      instructionVi: 'Viết về vai trò của bản thân hoặc môi trường làm việc lý tưởng sử dụng 〜として, 〜のもとで và 〜に限らず.',
      targetGrammar: ['Nとして', 'Nのもとで', 'Nに限らず・〜において'],
      suggestedVocab: ['担当します', '強み', '環境', '成長'],
      sampleStarter: 'エンジニアに限らず、どの仕事においてもチームワークが大切です。信頼できる上司のもとで、社会に役立つ一員として成長したいです。',
    },
  ],
  64: [
    {
      title: 'Media Literacy & Dual Scope (〜によると・〜ばかりでなく・〜ながらも)',
      instructionEn: 'Cite a survey or news source using 〜によると and express contrast or added scope with 〜ながら(も) or 〜ばかりでなく.',
      instructionVi: 'Trích dẫn nguồn tin bằng 〜によると và nêu hai mặt vấn đề hoặc mở rộng phạm vi dùng 〜ながらも / 〜ばかりでなく.',
      targetGrammar: ['〜によると〜そうだ', '〜ばかりでなく', '〜ながらも・〜とされている'],
      suggestedVocab: ['放送します', '編集します', '情報源', '拡散'],
      sampleStarter: 'ある記事によると、SNSは便利なばかりでなく、誤った情報が広がる危険もあるとされています。便利でありながらも確認が必要です。',
    },
  ],
  65: [
    {
      title: 'Determination & Minimum Condition (〜さえ〜ば・〜からには)',
      instructionEn: 'State what is needed as the sole key condition (〜さえ〜ば) and express resolve once you have decided (〜からには).',
      instructionVi: 'Nêu điều kiện tối thiểu duy nhất (〜さえ〜ば) và thể hiện quyết tâm sắt đá một khi đã chọn mục tiêu (〜からには).',
      targetGrammar: ['Nさえ／Vますさえすれば', 'Plain からには', '〜とは限らない'],
      suggestedVocab: ['努力します', '挑戦します', '達成します', '成功'],
      sampleStarter: '日本語検定N3を受けると決めたからには、最後まで諦めません。毎日少しずつ練習さえ続ければ、目標はきっと達成できるはずです。',
    },
  ],
  66: [
    {
      title: 'Innovation & Ongoing Trends (〜をもとに・〜つつある)',
      instructionEn: 'Explain how a technology or idea was created from a basis (〜をもとに) and describe an ongoing shift using Vますつつある.',
      instructionVi: 'Giải thích một sáng chế hay ý tưởng được phát triển dựa trên nền tảng nào (〜をもとに) và xu hướng đang chuyển dịch (〜つつある).',
      targetGrammar: ['Nをもとに（して）', 'Nによって', 'Vますつつある'],
      suggestedVocab: ['開発します', '発見します', '解明します', '技術'],
      sampleStarter: '自然の知恵をもとに新しい製品を開発する技術が注目されつつあります。その工夫のおかげで、社会の課題も解決されつつあります。',
    },
  ],
  67: [
    {
      title: 'Changing Habits & Turning Points (〜に従って・〜をきっかけに)',
      instructionEn: 'Describe a shift accompanying a wider change (〜に従って) and a positive new habit triggered by an event (〜をきっかけに).',
      instructionVi: 'Viết về sự thay đổi song hành (〜に従って) và thói quen tích cực nảy sinh từ một bước ngoặt (〜をきっかけに).',
      targetGrammar: ['Vるに従って', 'Nをきっかけに', 'その一方で・〜につけ'],
      suggestedVocab: ['保護します', '節約します', '分別します', '環境'],
      sampleStarter: '環境問題が深刻になるに従って、節電を心がける人が増えています。ゴミの分別をきっかけに、物を長く大切に使うようになりました。',
    },
  ],
  68: [
    {
      title: 'History Across Eras & Shared Spaces (〜にわたって・〜を経て)',
      instructionEn: 'Summarize a long history or multi-day event using 〜にわたって / 〜から〜にかけて and how a milestone was reached using 〜を経て.',
      instructionVi: 'Tóm tắt chặng đường dài qua nhiều năm/giai đoạn dùng 〜にわたって / 〜にかけて và bước ngoặt trải qua (〜を経て).',
      targetGrammar: ['Nにわたって', 'N1からN2にかけて', 'Nを経て'],
      suggestedVocab: ['発展します', '継承します', '投票します', '地域社会'],
      sampleStarter: 'この街は数百年にわたって文化を継承してきました。市民の長年の話し合いを経て、古い駅舎を地域の交流スペースとして残しました。',
    },
  ],
  69: [
    {
      title: 'Perspective & Health Comparisons (〜から見ると・〜ほど〜はない)',
      instructionEn: 'Examine a daily lifestyle habit from a clear standpoint (〜から見ると) and highlight the best approach using 〜ほど〜はない.',
      instructionVi: 'Phân tích thói quen sinh hoạt dưới một góc nhìn chuyên môn (〜から見ると) và khẳng định giải pháp tốt nhất dùng 〜ほど〜はない.',
      targetGrammar: ['Nから見ると', 'Plain ほどNはない', '〜というわけではない'],
      suggestedVocab: ['予防します', '回復します', '睡眠', '健康法'],
      sampleStarter: '健康の面から見ると、睡眠時間を削って働くのはよくありません。毎日同じ時間に起きて散歩することほど良い健康法はありません。',
    },
  ],
  70: [
    {
      title: 'Arts, Milestones & Surprising Inclusion (〜ぶり・〜さえも)',
      instructionEn: 'Write about a concert, art form, or reunion happening after a long interval (〜ぶり) and mention even unexpected participants (〜さえも).',
      instructionVi: 'Viết về một lễ hội văn hóa hay cuộc hội ngộ sau bao năm xa cách (〜ぶり) và chi tiết đến cả người không ngờ cũng tham gia (〜さえも).',
      targetGrammar: ['[Time]ぶり', 'Nをはじめとして', 'Nさえも'],
      suggestedVocab: ['演奏します', '奏でます', '響きます', '拍手'],
      sampleStarter: '先月、三年ぶりに地元の伝統音楽のコンサートが開かれました。初めて和楽器を聴いた子どもたちさえも、美しい音色に感動していました。',
    },
  ],
  71: [
    {
      title: 'Life Choices After Long Effort (〜た末に・〜ようによっては)',
      instructionEn: 'Reflect on a decision reached after long effort/thought (〜た末に) and how perspective shapes outcomes (〜ようによっては).',
      instructionVi: 'Chiêm nghiệm về kết quả đạt được sau quá trình dài cân nhắc/nỗ lực (〜た末に) và cách nhìn nhận xoay chuyển tình thế (〜ようによっては).',
      targetGrammar: ['Vた末に・Nの末に', 'Vますようによっては', 'Plain わけだ・〜ものだ'],
      suggestedVocab: ['選択します', '成長します', '遠回り', '生きがい'],
      sampleStarter: '長い時間悩んだ末に、自分の好きな仕事に挑戦する道を選びました。失敗も受け止めようによっては、大きな成長につながるわけです。',
    },
  ],
  72: [
    {
      title: 'Economic Trends & Universality (〜に伴って・〜を問わず)',
      instructionEn: 'Describe how daily life changes alongside new tech or growth (〜に伴って) using an inclusive condition (〜を問わず).',
      instructionVi: 'Miêu tả sự chuyển biến của xã hội đi kèm công nghệ/phát triển (〜に伴って) và điều đúng với mọi đối tượng không phân biệt (〜を問わず).',
      targetGrammar: ['Vる／Nに伴って', 'Nを問わず', 'Plain わりに（は）'],
      suggestedVocab: ['貯金します', '輸入します', '輸出します', '支出'],
      sampleStarter: 'キャッシュレス決済の普及に伴って、現金を持ち歩かない人が増えました。支払い方法を問わず、計画的に貯金することが大切です。',
    },
  ],
  73: [
    {
      title: 'Social Contrast & Future Outlook (〜に対して・〜とみられる)',
      instructionEn: 'Contrast two groups or perspectives using 〜に対して / 〜一方で, and conclude with a reasoned outlook using 〜とみられる.',
      instructionVi: 'Đối chiếu hai xu hướng/nhóm đối tượng dùng 〜に対して / 〜一方で và đưa ra nhận định xu thế tương lai với 〜とみられる.',
      targetGrammar: ['Nに対して', 'その一方で', 'Plain とみられる'],
      suggestedVocab: ['判断します', '賛成します', '反対します', '多世代交流'],
      sampleStarter: '若い世代の意見に対して、お年寄りの考え方には別の視点があります。今後は地域全体で支え合う仕組みがさらに広がるとみられています。',
    },
  ],
  74: [
    {
      title: 'Chūkyū Capstone Reflection (〜にもかかわらず・〜次第だ)',
      instructionEn: 'Celebrate reaching Lesson 74: contrast busy life with persistence (〜にもかかわらず) and affirm your future growth (〜次第だ / 〜てからでないと).',
      instructionVi: 'Viết bài tổng kết chặng N3 Bài 74: nêu sự kiên trì vượt lên bận rộn (〜にもかかわらず) và khẳng định tương lai nằm ở chính mình (〜次第だ / 〜てからでないと).',
      targetGrammar: ['Plain／Nにもかかわらず', 'N次第だ', 'Vてからでないと・〜ことだろう'],
      suggestedVocab: ['実践します', '実感します', '修了します', '土台'],
      sampleStarter: '仕事や学業で忙しい毎日にもかかわらず、第74課まで学習を続けてきました。これからどこまで日本語を伸ばせるかは、日々の実践次第です。',
    },
  ],
  75: [
    {
      title: 'Formal Business Cover Letter (拝啓・〜にあたり)',
      instructionEn: 'Draft an opening business greeting marking the start of a project or alliance using 〜にあたり and formal humble expressions (〜申し上げます / 〜いたします).',
      instructionVi: 'Soạn phần mở đầu thư tín thương mại nhân dịp khởi động dự án hoặc hợp tác bằng 〜にあたり và khiêm nhường ngữ trang trọng (〜申し上げます / 〜いたします).',
      targetGrammar: ['〜にあたり・〜にあたって', '〜を契機に（けいきに）', '〜に際して（にさいして）'],
      suggestedVocab: ['拝啓', '貴社', '業務提携', '添付'],
      sampleStarter: '拝啓、貴社におかれましてはますますご清栄のこととお慶び申し上げます。このたび、新たな協業を開始するにあたり、実施計画書を添付いたします。',
    },
  ],
  76: [
    {
      title: 'Grounded Project Proposal Review (〜を踏まえて・〜に応じて)',
      instructionEn: 'Write a short meeting memo proposing how to resolve two departments’ debate based on data (〜を踏まえて) and scale budgets flexibly (〜に応じて).',
      instructionVi: 'Viết bản ghi nhớ cuộc họp đề xuất hướng xử lý bất đồng dựa trên dữ liệu (〜を踏まえて) và điều chỉnh ngân sách linh hoạt (〜に応じて).',
      targetGrammar: ['〜を踏まえて・〜を踏まえ', '〜に応じて・〜に応じ', '〜をめぐって・〜をめぐる'],
      suggestedVocab: ['企画案', '議事録', '規模', '承認'],
      sampleStarter: '新規企画案をめぐって意見が分かれましたが、調査データを踏まえて議論を再開します。今後の展開に応じて予算枠も柔軟に見直す方針です。',
    },
  ],
  77: [
    {
      title: 'Contract Clauses & Fair Mediation (〜にかかわらず・〜のもとで)',
      instructionEn: 'State a fair negotiation rule applying regardless of company size (〜にかかわらず) and conclude with an administrative notice using 〜につき.',
      instructionVi: 'Nêu nguyên tắc đàm phán công bằng không phân biệt quy mô (〜にかかわらず) và kết bằng thông báo nghiệp vụ với 〜につき.',
      targetGrammar: ['〜にかかわらず・〜に関わらず', '〜のもとで・〜のもとに', '〜につき'],
      suggestedVocab: ['条項', '妥協点', '合意', '締結'],
      sampleStarter: '企業規模の大小にかかわらず、透明性の高い基準のもとで条項を確認する必要があります。最終確認完了につき、来週契約を締結いたします。',
    },
  ],
  78: [
    {
      title: 'Process Reform & Accountability (〜ざるを得ない・〜わけにはいかない)',
      instructionEn: 'Explain why an issue cannot be left unaddressed (〜わけにはいかない) and why structural reform must be executed (〜ざるを得ない).',
      instructionVi: 'Giải thích vì sao không thể trì hoãn xử lý sự cố (〜わけにはいかない) và buộc phải cải cách quy trình tận gốc (〜ざるを得ない).',
      targetGrammar: ['〜ざるを得ない', '〜わけにはいかない', '〜にほかならない'],
      suggestedVocab: ['業務改善', '抜本的', '徹底', '信頼回復'],
      sampleStarter: '現場の負担が増えている以上、先送りにするわけにはいきません。信頼を取り戻すためにも、抜本的な業務改善を断行せざるを得ません。',
    },
  ],
  79: [
    {
      title: 'Household Inflation Strategy (〜どころではない・〜つつも)',
      instructionEn: 'Describe rising living costs using 〜どころではない and outline realistic fixed-cost savings using 〜つつ（も） and 〜といったところだ.',
      instructionVi: 'Phản ánh áp lực vật giá leo thang bằng 〜どころではない và nêu kế hoạch cắt giảm chi phí khả thi dùng 〜つつ（も） / 〜といったところだ.',
      targetGrammar: ['〜どころではない・〜どころか', '〜といったところだ・〜といったところ', '〜つつ（も）'],
      suggestedVocab: ['物価高騰', '固定費', '抑制', '家計簿'],
      sampleStarter: '生活必需品の値上がりが続き、外食どころではない状況です。危機感を覚えつつも、まずは通信費などの固定費から見直しています。',
    },
  ],
  80: [
    {
      title: 'Work-Style Reform Trade-offs (〜ものの・〜反面・〜からといって)',
      instructionEn: 'Evaluate flexible work or wage policies by acknowledging progress (〜ものの), weighing a trade-off (〜反面), and noting limits (〜からといって).',
      instructionVi: 'Đánh giá chính sách làm việc linh hoạt hoặc tăng lương: ghi nhận tiến bộ (〜ものの), chỉ ra mặt trái (〜反面) và giới hạn tất yếu (〜からといって).',
      targetGrammar: ['〜ものの', '〜反面・〜半面', '〜からといって'],
      suggestedVocab: ['働き方改革', '時差出勤', '人材確保', '評価制度'],
      sampleStarter: '在宅勤務が導入されたものの、仕事と生活の線引きが難しい反面もあります。制度を整えたからといって、すぐに定着するわけではありません。',
    },
  ],
  81: [
    {
      title: 'Market Competition Lessons (〜だけに・〜ばかりに・〜末に)',
      instructionEn: 'Analyze why short-sighted discounting backfires (〜ばかりに) and how durable value emerges after long validation (〜末に).',
      instructionVi: 'Phân tích hệ lụy của việc chạy theo giảm giá ngắn hạn (〜ばかりに) và giá trị bền vững kết tinh sau kiểm chứng dài hơi (〜末に).',
      targetGrammar: ['〜だけに', '〜ばかりに', '〜末に・〜の末（に）'],
      suggestedVocab: ['新規参入', 'シェア拡大', '競争優位', '撤退'],
      sampleStarter: '期待が高い市場だけに競争も激しくなっています。短期的な売上を狙ったばかりに無理を重ねるより、地道な検証の末に強みを磨くべきです。',
    },
  ],
  82: [
    {
      title: 'Financial Risk & Diversification (〜てはじめて・〜かねない)',
      instructionEn: 'Reflect on a risk only understood after experiencing volatility (〜てはじめて) and warn what neglecting due diligence might trigger (〜かねない).',
      instructionVi: 'Chiêm nghiệm rủi ro chỉ thấu hiểu sau biến động thực tế (〜てはじめて) và cảnh báo hậu quả nếu lơ là thẩm định (〜かねない).',
      targetGrammar: ['〜てはじめて', '〜といっても過言ではない', '〜かねない'],
      suggestedVocab: ['金融市場', '金利変動', '分散投資', '資産保全'],
      sampleStarter: '市場の急変を経験してはじめて、分散投資の重要性を実感しました。表面の数字だけを信じて検証を怠れば、大きな損失を招きかねません。',
    },
  ],
  83: [
    {
      title: 'AI Governance & Human Judgment (〜にわたって・〜を問わず・〜次第だ)',
      instructionEn: 'Summarize how widely AI tools apply across industries (〜にわたって / 〜を問わず) while stressing human ethics and judgment (〜次第だ).',
      instructionVi: 'Khái quát mức độ phổ cập của AI trên nhiều lĩnh vực (〜にわたって / 〜を問わず) và nhấn mạnh vai trò phán đoán con người (〜次第だ).',
      targetGrammar: ['〜にわたって・〜にわたる', '〜を問わず', '〜次第で・〜次第だ'],
      suggestedVocab: ['生成AI', '情報倫理', 'データ分析', '判断力'],
      sampleStarter: '生成AIは業種の違いを問わず幅広い業務にわたって活用されています。社会にとって有益な道具になるかどうかは、使い手の倫理観次第です。',
    },
  ],
  84: [
    {
      title: 'Green Transition Readiness (〜に伴って・〜につれて・〜に先立って)',
      instructionEn: 'Describe an intensifying environmental trend (〜につれて) and what technical preparation must happen prior to transition (〜に先立って).',
      instructionVi: 'Miêu tả xu thế biến đổi môi trường ngày càng rõ rệt (〜につれて) và bước chuẩn bị hạ tầng cần đi trước một nhịp (〜に先立って).',
      targetGrammar: ['〜に伴って（ともなって）', '〜につれて', '〜に先立って（さきだって）'],
      suggestedVocab: ['脱炭素', '再生可能エネルギー', '蓄電技術', '設備投資'],
      sampleStarter: '気候変動の影響が広がるにつれて、企業の環境対策も加速しています。再生可能エネルギーの導入に先立って、安定した蓄電網の整備が急がれます。',
    },
  ],
  85: [
    {
      title: 'Medical Ethics & Consent (〜限りにおいて・〜とは限らない・〜に反して)',
      instructionEn: 'Write a nuanced bioethics paragraph setting strict safety boundaries using 〜限りにおいて and 〜に反して.',
      instructionVi: 'Viết đoạn luận về đạo đức y sinh, xác lập giới hạn an toàn nghiêm ngặt bằng 〜限りにおいて và 〜に反して.',
      targetGrammar: ['〜限りにおいて（かぎりにおいて）', '〜とは限らない', '〜に反して（はんして）'],
      suggestedVocab: ['先端医療', '再生医療', '臨床試験', '尊厳'],
      sampleStarter: '最新の治療法であっても、すべての患者に有効だとは限りません。本人の同意に反して進めるのではなく、安全と尊厳が守られる限りにおいて推進すべきです。',
    },
  ],
  86: [
    {
      title: 'Disaster Resilience & Aerospace Tech (〜にかけては・〜を通じて)',
      instructionEn: 'Highlight specialized engineering strengths (〜にかけては) and how satellite monitoring helps disaster drills through public outreach (〜を通じて).',
      instructionVi: 'Làm nổi bật thế mạnh kỹ thuật chuyên sâu (〜にかけては) và cách dữ liệu vệ tinh hỗ trợ phòng chống thiên tai (〜を通じて).',
      targetGrammar: ['〜にかけては', '〜を通じて・〜を通して', '〜に耐える（たえる）'],
      suggestedVocab: ['耐震構造', '防災訓練', '気象衛星', '避難経路'],
      sampleStarter: '極限環境での耐震技術にかけては、長年の研究実績が強みです。衛星データの公開を通じて、住民一人ひとりの防災意識も高まっています。',
    },
  ],
  87: [
    {
      title: 'Aging Society & Community Support (〜において・〜に関して・〜を巡って)',
      instructionEn: 'Discuss policy debates around pensions or eldercare (〜を巡って / 〜に関して) in modern society (〜において).',
      instructionVi: 'Bàn luận vấn đề an sinh tuổi già trong xã hội hiện đại (〜において) cùng các quan điểm xoay quanh lương hưu và chăm sóc (〜を巡って / 〜に関して).',
      targetGrammar: ['〜において・〜における', '〜に関して・〜に関する', '〜を巡って・〜を巡る（めぐって）'],
      suggestedVocab: ['少子高齢化', '社会保障', '年金制度', '孤立'],
      sampleStarter: '現代社会においては、介護負担の軽減を巡って多様な議論が続いています。高齢者の孤立を防ぐ取り組みに関しては、地域の連携が不可欠です。',
    },
  ],
  88: [
    {
      title: 'Constitutional Rights & Mediation (〜に基づき・〜に沿って・〜に反する)',
      instructionEn: 'Describe how competing human rights should be weighed fairly grounded in precedent (〜に基づき) and transparent rules (〜に沿って).',
      instructionVi: 'Trình bày cách phân xử hài hòa khi các quyền cơ bản va chạm, dựa trên tiền lệ pháp lý (〜に基づき) và quy chuẩn minh bạch (〜に沿って).',
      targetGrammar: ['〜に基づき・〜に基づいて', '〜に沿って・〜に沿う（そって）', '〜に反する・〜に反して'],
      suggestedVocab: ['基本的人権', '法令遵守', '判例', '調停'],
      sampleStarter: '複数の権利が対立する場面では、従来の判例に基づき冷静に判断すべきです。法令遵守に反する対応を避け、透明な基準に沿って歩み寄ることが大切です。',
    },
  ],
  89: [
    {
      title: 'Media Literacy Amid Information Flood (〜とされる・〜と見られている・〜一方だ)',
      instructionEn: 'Analyze how online information keeps growing (〜一方だ), how public trust can warp (〜と見られている), and why cross-checking is essential (〜とされる).',
      instructionVi: 'Phân tích đà gia tăng thông tin trên mạng (〜一方だ), nguy cơ sai lệch dư luận (〜と見られている) và thói quen kiểm chứng cần thiết (〜とされる).',
      targetGrammar: ['〜とされる', '〜と見られている（みられている）', '〜一方だ（いっぽうだ）'],
      suggestedVocab: ['世論形成', '情報の真偽', '偏向報道', '裏付け'],
      sampleStarter: 'SNS上の投稿量は増える一方であり、真偽の見極めが一層難しくなると見られています。複数の信頼できる媒体を読み比べることが不可欠とされています。',
    },
  ],
  90: [
    {
      title: 'N2 Mastery Synthesis Essay (〜にもかかわらず・〜次第だ・〜に相違ない)',
      instructionEn: 'Write your N2 capstone reflection connecting Units 16–19: overcome technical barriers (〜にもかかわらず) and affirm your readiness for N1 (〜に相違ない).',
      instructionVi: 'Viết bài tổng kết N2 nối trọn Units 16–19: vượt qua rào cản thuật ngữ chuyên ngành (〜にもかかわらず) và khẳng định nền tảng vững vàng bước vào N1 (〜に相違ない).',
      targetGrammar: ['〜にもかかわらず', '〜次第だ（しだいだ）', '〜に相違ない（そういない）'],
      suggestedVocab: ['総括', '基軸', '核心', '挑戦'],
      sampleStarter: '専門用語が急増したにもかかわらず、文脈を基軸に読む力が着実に身につきました。この積み重ねが次のN1への揺るぎない土台になるに相違ありません。',
    },
  ],
  91: [
    {
      title: 'Philosophical Inquiry & Critical Reflection (〜ずにはおかない・〜にほかならない)',
      instructionEn: 'Examine a taken-for-granted assumption using N1 philosophical prose patterns: 〜にほかならない, 〜を禁じ得ない, and 〜ずにはおかない.',
      instructionVi: 'Phân tích một định kiến hay mệnh đề quen thuộc bằng văn phong triết luận N1: 〜にほかならない, 〜を禁じ得ない và 〜ずにはおかない.',
      targetGrammar: ['〜ずにはおかない', '〜を禁じ得ない（きんじえない）', '〜にほかならない'],
      suggestedVocab: ['命題', '抽象概念', '論理的推論', '覚醒'],
      sampleStarter: '日常の常識を問い直す営みは、知性の覚醒にほかなりません。論理的推論によって矛盾を掘り下げる作業は、思考をさらに深い地平へ導かずにはおかないのです。',
    },
  ],
  92: [
    {
      title: 'Empirical Integrity & Peer Review (〜を余儀なくされる・〜なくして)',
      instructionEn: 'Argue why science cannot exist without reproducibility (〜なくして) and express commitment to research honesty (〜てやまない).',
      instructionVi: 'Lập luận vì sao khoa học không thể tồn tại nếu thiếu tính tái lập (〜なくして) và bày tỏ niềm mong mỏi giữ trọn liêm chính học thuật (〜てやまない).',
      targetGrammar: ['〜を余儀なくされる（よぎなくされる）', '〜なくして（は）', '〜てやまない'],
      suggestedVocab: ['仮説検証', '再現性', '査読', '実証研究'],
      sampleStarter: '厳格な仮説検証なくして、理論が科学として認められることはありません。査読の厳しさが誠実な研究の質を守り続けることを願ってやみません。',
    },
  ],
  93: [
    {
      title: 'Inner Stillness vs. Metric Obsession (〜極まりない・〜だにしない・〜すら)',
      instructionEn: 'Critique quantifying human worth by numbers (〜極まりない) and contrast hurried modern life where even stillness is lost (〜すら / 〜だに).',
      instructionVi: 'Phê phán lối đo đếm giá trị con người bằng con số (〜極まりない) và khắc họa nhịp sống vội vã khiến ngay cả sự tĩnh lặng cũng đánh mất (〜すら / 〜だに).',
      targetGrammar: ['〜極まりない・〜極まる（きわまりない）', '〜だに（しない）', '〜すら'],
      suggestedVocab: ['存在意義', '虚無感', '静寂', '覚醒'],
      sampleStarter: '通知に追われる日々では静寂を味わう余裕すら失われ、以前なら想像だにしなかった虚無感に襲われることがあります。人の価値を数値だけで測るのは愚か極まりない発想です。',
    },
  ],
  94: [
    {
      title: 'Standards of Academic Debate (〜にあたらない・〜とは・〜をもって)',
      instructionEn: 'Define constructive academic critique (〜とは), insist on citing objective evidence (〜をもって), and reject dishonesty (〜にあたらない).',
      instructionVi: 'Định nghĩa phản biện học thuật đích thực (〜とは), đề cao chứng cứ khách quan (〜をもって) và bác bỏ hành vi gian dối tư liệu (〜にあたらない).',
      targetGrammar: ['〜にあたらない', '〜とは（定義・驚き・なんと〜だ）', '〜をもって'],
      suggestedVocab: ['批判的検討', '典拠', '論駁', '論拠'],
      sampleStarter: '学術的批判とは相手を傷つけることではなく、確かな典拠をもって論拠を磨き合う営みである。根拠を欠いた感情的な非難など、反論するにあたらない。',
    },
  ],
  95: [
    {
      title: 'Constitutional Checks & Public Trust (〜まじき・〜にかたくない・〜であれ)',
      instructionEn: 'Write a crisp editorial on governance ethics using 〜であれ〜であれ, 〜にかたくない, and 〜まじき.',
      instructionVi: 'Viết bài bình luận ngắn về liêm chính công quyền sử dụng 〜であれ〜であれ, 〜にかたくない và 〜まじき.',
      targetGrammar: ['〜まじき', '〜にかたくない', '〜であれ〜であれ'],
      suggestedVocab: ['立憲主義', '三権分立', '統治機構', '内閣'],
      sampleStarter: 'どのような支持基盤を持つ内閣であれ、法の上に立つことは許されません。監督機能を損なえば国民の不信が広がることは想像にかたくなく、権限の私物化は許すまじき行為です。',
    },
  ],
  96: [
    {
      title: 'Multilateral Diplomacy & Readiness (〜とあって・〜ともなると・〜に至るまで)',
      instructionEn: 'Report on a high-stakes diplomatic summit using 〜とあって and describe the comprehensive scope of national readiness using 〜ともなると〜に至るまで.',
      instructionVi: 'Tường thuật bối cảnh hội nghị ngoại giao cấp cao dùng 〜とあって và mô tả phạm vi chuẩn bị toàn diện cho an ninh quốc gia với 〜ともなると〜に至るまで.',
      targetGrammar: ['〜とあって', '〜ともなると・〜ともなれば', '〜に至るまで（いたるまで）'],
      suggestedVocab: ['多国間外交', '安全保障', '在外公館', '地域紛争'],
      sampleStarter: '地域の安定を巡る緊急協議とあって、各国の大使が連日協議を重ねた。国家の安全保障ともなると、エネルギー網からサイバー防御に至るまで万全の備えが求められる。',
    },
  ],
  97: [
    {
      title: 'Fiscal Discipline & Tax Fairness (〜が最後・〜たりとも・〜に至っては)',
      instructionEn: 'Warn about the point of no return in debt confidence (〜が最後), highlight unfairness (〜に至っては), and demand strict scrutiny (〜たりとも).',
      instructionVi: 'Cảnh báo hệ lụy dây chuyền khi mất uy tín thị trường (〜が最後), nhấn mạnh bất công thu thuế (〜に至っては) và yêu cầu kiểm soát chi tiêu từng yên (〜たりとも).',
      targetGrammar: ['〜が最後（がさいご）', '〜たりとも', '〜に至っては（いたっては）'],
      suggestedVocab: ['財政規律', '徴税制度', '債務膨張', '緊縮策'],
      sampleStarter: '一度市場の信認を失ったが最後、財政再建の道は険しくなります。ましてや課税の不公平に至っては国民の納得を得られず、一円たりとも無駄を許さない姿勢が問われます。',
    },
  ],
  98: [
    {
      title: 'Inclusive Municipalities (〜かたわら・〜べく・〜んばかりに)',
      instructionEn: 'Describe municipal reforms aiming for social inclusion (〜べく), volunteers balancing work and service (〜かたわら), and vibrant hope (〜んばかりに).',
      instructionVi: 'Miêu tả cải cách hành chính hướng tới hòa nhập xã hội (〜べく), tình nguyện viên cân bằng công việc và cộng đồng (〜かたわら) cùng kỳ vọng dạt dào (〜んばかりに).',
      targetGrammar: ['〜かたわら', '〜べく', '〜んばかりに・〜んばかりだ'],
      suggestedVocab: ['多文化共生', '行政刷新', '社会的包摂', '住民登録'],
      sampleStarter: '多様な住民が孤立しない街をつくるべく、自治体の手続き見直しが進んでいます。日中は職場で働くかたわら地域教室を支える人々の姿に、共生の未来への期待が溢れんばかりです。',
    },
  ],
  99: [
    {
      title: 'Aesthetics of Negative Space (〜ごとき・〜べからず・〜ならではの)',
      instructionEn: 'Compose a literary appreciation piece on yohaku using simile 〜ごとく, unique artistry 〜ならではの, and admonition 〜べからず.',
      instructionVi: 'Viết đoạn cảm thụ mỹ học về khoảng trống (yohaku) dùng phép ví 〜ごとく, nét tinh hoa riêng có 〜ならではの và lời khuyên thưởng thức 〜べからず.',
      targetGrammar: ['〜ごとき・〜ごとく', '〜べからず・〜べからざる', '〜ならではの'],
      suggestedVocab: ['余情', '美意識', '韻文', '粋'],
      sampleStarter: '古典詩歌の余白は、読者の心に波紋のごとく豊かな余情を広げてくれます。それは磨き抜かれた引き算ならではの美であり、拙速に結論を急ぐべからざる世界です。',
    },
  ],
  100: [
    {
      title: 'Classical Impermanence & Solace (〜といえども・〜ともなく・〜をよそに)',
      instructionEn: 'Write a modern zuihitsu reflection inspired by Mujōkan using 〜といえども, 〜をよそに, and 〜ともなく.',
      instructionVi: 'Viết một đoạn tùy bút hiện đại lấy cảm hứng từ Vô thường quan bằng mẫu 〜といえども, 〜をよそに và 〜ともなく.',
      targetGrammar: ['〜といえども', '〜ともなく・〜ともなしに', '〜をよそに'],
      suggestedVocab: ['無常観', '随筆', '物の哀れ', '枯淡'],
      sampleStarter: 'どれほど栄華を誇った建築といえども、季節の移ろいをよそに永遠を保つことはできません。暮れゆく空を見るでもなく眺めていると、静かな無常観が心に漂います。',
    },
  ],
  101: [
    {
      title: 'Cross-Cultural Nuance & Translation (〜ないではおかない・〜に値する・〜てからというもの)',
      instructionEn: 'Reflect on how comparing languages changed your worldview (〜てからというもの) and why deep literary translation merits respect (〜に値する).',
      instructionVi: 'Chia sẻ bước ngoặt nhận thức từ khi đối chiếu các hệ ngôn ngữ (〜てからというもの) và vì sao dịch thuật tinh tế xứng đáng được trân trọng (〜に値する).',
      targetGrammar: ['〜ないではおかない', '〜に値する（あたいする）', '〜てからというもの'],
      suggestedVocab: ['語彙体系', '文化的文脈', '意訳', '言語感覚'],
      sampleStarter: '多言語の文化的文脈を比較するようになってからというもの、一言の重みに目を向けるようになりました。行間の感覚を汲み取った誠実な意訳は、深い敬意に値します。',
    },
  ],
  102: [
    {
      title: 'N1 Mastery Capstone Manifesto (〜を極める・〜をもってしても・〜に堪える)',
      instructionEn: 'Close your 102-lesson journey: affirm what tools cannot replace (〜をもってしても) and declare the strength of your honed voice (〜を極める / 〜に堪える).',
      instructionVi: 'Khép lại hành trình 102 bài bằng tuyên ngôn trưởng thành: điều công cụ tự động không thể thay thế (〜をもってしても) và bản lĩnh ngôn ngữ đủ sức kiểm chứng thực tiễn (〜を極める / 〜に堪える).',
      targetGrammar: ['〜を極める（きわめる）', '〜をもってしても', '〜に堪える・〜に足る（たえる・たる）'],
      suggestedVocab: ['至高', '叡智・英知', '鍛錬', '礎'],
      sampleStarter: '第102課までの長い鍛錬を経て築いた礎は、いかなる自動ツールをもってしても代えられない力となりました。先人の英知を尊び、実社会の検証に堪える言葉を紡ぎ続けます。',
    },
  ],
};

export function getLessonWritingPrompts(lessonNumber: number): LessonWritingPrompt[] {
  const clamped = Math.max(1, Math.min(AVAILABLE_LESSONS_COUNT, lessonNumber));
  const curated = CURATED_LESSON_PROMPTS[clamped];
  const meta = MINNA_LESSONS_META.find((m) => m.lessonNumber === clamped);

  if (curated && curated.length > 0) {
    return curated.map((item, idx) => ({
      id: `l${String(clamped).padStart(2, '0')}-write-${idx + 1}`,
      lesson: clamped,
      ...item,
    }));
  }

  return [
    {
      id: `l${String(clamped).padStart(2, '0')}-write-1`,
      lesson: clamped,
      title: `${meta?.titleEn ?? `Lesson ${clamped}`} Practice`,
      instructionEn: `Write 1–3 sentences practicing Lesson ${clamped} target grammar.`,
      instructionVi: `Viết 1–3 câu tiếng Nhật áp dụng mẫu ngữ pháp trọng tâm Bài ${clamped}.`,
      targetGrammar: meta?.grammarSummary ?? ['〜ます'],
      suggestedVocab: ['私', '毎日', '日本語'],
      sampleStarter: '私は毎日日本語を勉強します。',
    },
  ];
}
