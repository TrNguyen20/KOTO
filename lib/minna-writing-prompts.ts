import { MINNA_LESSONS_META } from '@/lib/minna-index';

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
};

export function getLessonWritingPrompts(lessonNumber: number): LessonWritingPrompt[] {
  const clamped = Math.max(1, Math.min(50, lessonNumber));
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
