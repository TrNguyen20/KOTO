import { MinnaLessonPack } from '@/lib/minna-types';

export const LESSON_1: MinnaLessonPack = {
  "lessonNumber": 1,
  "vocab": [
    {
      "id": "l01-watashi",
      "lesson": 1,
      "word": "私",
      "reading": "わたし",
      "romaji": "watashi",
      "pos": "Pronoun",
      "meaningEn": "I, me",
      "meaningVi": "Tôi",
      "pitchType": "Heiban [0]",
      "pitchMarker": "わ[たし]",
      "example": {
        "segments": [
          {
            "text": "私",
            "rt": "わたし"
          },
          {
            "text": "はエンジニアです。"
          }
        ],
        "romaji": "Watashi wa enjinia desu.",
        "en": "I am an engineer.",
        "vi": "Tôi là kỹ sư."
      }
    },
    {
      "id": "l01-anata",
      "lesson": 1,
      "word": "あなた",
      "reading": "あなた",
      "romaji": "anata",
      "pos": "Pronoun",
      "meaningEn": "you",
      "meaningVi": "Bạn, anh, chị",
      "pitchType": "Nakadaka [2]",
      "pitchMarker": "あ[な]た",
      "example": {
        "segments": [
          {
            "text": "あなたは"
          },
          {
            "text": "学生",
            "rt": "がくせい"
          },
          {
            "text": "ですか。"
          }
        ],
        "romaji": "Anata wa gakusei desu ka.",
        "en": "Are you a student?",
        "vi": "Bạn có phải là sinh viên không?"
      }
    },
    {
      "id": "l01-anohito",
      "lesson": 1,
      "word": "あの人（あの方）",
      "reading": "あのひと（あのかた）",
      "romaji": "ano hito (ano kata)",
      "pos": "Pronoun",
      "meaningEn": "that person, he, she (polite: ano kata)",
      "meaningVi": "Người kia, vị kia (lịch sự: あの方)",
      "pitchType": "Nakadaka [2]",
      "pitchMarker": "あ[のひ]と",
      "example": {
        "segments": [
          {
            "text": "あの"
          },
          {
            "text": "人",
            "rt": "ひと"
          },
          {
            "text": "は"
          },
          {
            "text": "誰",
            "rt": "だれ"
          },
          {
            "text": "ですか。"
          }
        ],
        "romaji": "Ano hito wa dare desu ka.",
        "en": "Who is that person?",
        "vi": "Người kia là ai vậy?"
      }
    },
    {
      "id": "l01-minasan",
      "lesson": 1,
      "word": "皆さん",
      "reading": "みなさん",
      "romaji": "minasan",
      "pos": "Noun",
      "meaningEn": "everyone, ladies and gentlemen",
      "meaningVi": "Mọi người, các bạn, quý vị",
      "pitchType": "Nakadaka [2]",
      "pitchMarker": "み[な]さん",
      "example": {
        "segments": [
          {
            "text": "皆さん",
            "rt": "みなさん"
          },
          {
            "text": "、おはようございます。"
          }
        ],
        "romaji": "Minasan, ohayou gozaimasu.",
        "en": "Good morning, everyone.",
        "vi": "Chào buổi sáng mọi người."
      }
    },
    {
      "id": "l01-sensei",
      "lesson": 1,
      "word": "先生",
      "reading": "せんせい",
      "romaji": "sensei",
      "pos": "Noun",
      "meaningEn": "teacher, instructor (not used for own job)",
      "meaningVi": "Giáo viên, thầy/cô (dùng gọi người khác)",
      "pitchType": "Nakadaka [3]",
      "pitchMarker": "せ[んせ]い",
      "example": {
        "segments": [
          {
            "text": "佐藤",
            "rt": "さとう"
          },
          {
            "text": "さんは"
          },
          {
            "text": "日本語",
            "rt": "にほんご"
          },
          {
            "text": "の"
          },
          {
            "text": "先生",
            "rt": "せんせい"
          },
          {
            "text": "です。"
          }
        ],
        "romaji": "Satou-san wa Nihongo no sensei desu.",
        "en": "Mr./Ms. Sato is a Japanese teacher.",
        "vi": "Anh/Chị Sato là giáo viên tiếng Nhật."
      }
    },
    {
      "id": "l01-kyoushi",
      "lesson": 1,
      "word": "教師",
      "reading": "きょうし",
      "romaji": "kyoushi",
      "pos": "Noun",
      "meaningEn": "teacher, instructor (used for own job)",
      "meaningVi": "Giáo viên (dùng khi tự nói về nghề của mình)",
      "pitchType": "Atamadaka [1]",
      "pitchMarker": "[きょ]うし",
      "example": {
        "segments": [
          {
            "text": "私",
            "rt": "わたし"
          },
          {
            "text": "は"
          },
          {
            "text": "日本語",
            "rt": "にほんご"
          },
          {
            "text": "の"
          },
          {
            "text": "教師",
            "rt": "きょうし"
          },
          {
            "text": "です。"
          }
        ],
        "romaji": "Watashi wa Nihongo no kyoushi desu.",
        "en": "I am a Japanese language teacher.",
        "vi": "Tôi là giáo viên tiếng Nhật."
      }
    },
    {
      "id": "l01-gakusei",
      "lesson": 1,
      "word": "学生",
      "reading": "がくせい",
      "romaji": "gakusei",
      "pos": "Noun",
      "meaningEn": "student",
      "meaningVi": "Học sinh, sinh viên",
      "pitchType": "Heiban [0]",
      "pitchMarker": "が[くせい]",
      "example": {
        "segments": [
          {
            "text": "私",
            "rt": "わたし"
          },
          {
            "text": "は"
          },
          {
            "text": "東京大学",
            "rt": "とうきょうだいがく"
          },
          {
            "text": "の"
          },
          {
            "text": "学生",
            "rt": "がくせい"
          },
          {
            "text": "です。"
          }
        ],
        "romaji": "Watashi wa Toukyou Daigaku no gakusei desu.",
        "en": "I am a student at the University of Tokyo.",
        "vi": "Tôi là sinh viên Đại học Tokyo."
      }
    },
    {
      "id": "l01-ryuugakusei",
      "lesson": 1,
      "word": "留学生",
      "reading": "りゅうがくせい",
      "romaji": "ryuugakusei",
      "pos": "Noun",
      "meaningEn": "international / exchange student",
      "meaningVi": "Du học sinh",
      "pitchType": "Nakadaka [4]",
      "pitchMarker": "りゅ[うがく]せい",
      "example": {
        "segments": [
          {
            "text": "ナムさんはベトナムの"
          },
          {
            "text": "留学生",
            "rt": "りゅうがくせい"
          },
          {
            "text": "です。"
          }
        ],
        "romaji": "Namu-san wa Betonamu no ryuugakusei desu.",
        "en": "Nam is an international student from Vietnam.",
        "vi": "Nam là du học sinh người Việt Nam."
      }
    },
    {
      "id": "l01-kaishain",
      "lesson": 1,
      "word": "会社員",
      "reading": "かいしゃいん",
      "romaji": "kaishain",
      "pos": "Noun",
      "meaningEn": "company employee",
      "meaningVi": "Nhân viên công ty",
      "pitchType": "Nakadaka [3]",
      "pitchMarker": "か[いしゃ]いん",
      "example": {
        "segments": [
          {
            "text": "兄",
            "rt": "あに"
          },
          {
            "text": "は"
          },
          {
            "text": "銀行",
            "rt": "ぎんこう"
          },
          {
            "text": "の"
          },
          {
            "text": "会社員",
            "rt": "かいしゃいん"
          },
          {
            "text": "です。"
          }
        ],
        "romaji": "Ani wa ginkou no kaishain desu.",
        "en": "My older brother is a company employee at a bank.",
        "vi": "Anh trai tôi là nhân viên ngân hàng."
      }
    },
    {
      "id": "l01-shain",
      "lesson": 1,
      "word": "社員",
      "reading": "しゃいん",
      "romaji": "shain",
      "pos": "Noun",
      "meaningEn": "employee of ~ company (used with company name)",
      "meaningVi": "Nhân viên của công ty ~ (dùng kèm tên công ty)",
      "pitchType": "Atamadaka [1]",
      "pitchMarker": "[しゃ]いん",
      "example": {
        "segments": [
          {
            "text": "ミラーさんはIMCの"
          },
          {
            "text": "社員",
            "rt": "しゃいん"
          },
          {
            "text": "です。"
          }
        ],
        "romaji": "Miraa-san wa IMC no shain desu.",
        "en": "Mr. Miller is an employee of IMC.",
        "vi": "Anh Miller là nhân viên của công ty IMC."
      }
    },
    {
      "id": "l01-ginkouin",
      "lesson": 1,
      "word": "銀行員",
      "reading": "ぎんこういん",
      "romaji": "ginkouin",
      "pos": "Noun",
      "meaningEn": "bank employee",
      "meaningVi": "Nhân viên ngân hàng",
      "pitchType": "Nakadaka [3]",
      "pitchMarker": "ぎ[んこ]ういん",
      "example": {
        "segments": [
          {
            "text": "姉",
            "rt": "あね"
          },
          {
            "text": "は"
          },
          {
            "text": "銀行員",
            "rt": "ぎんこういん"
          },
          {
            "text": "です。"
          }
        ],
        "romaji": "Ane wa ginkouin desu.",
        "en": "My older sister is a bank employee.",
        "vi": "Chị gái tôi là nhân viên ngân hàng."
      }
    },
    {
      "id": "l01-isha",
      "lesson": 1,
      "word": "医者",
      "reading": "いしゃ",
      "romaji": "isha",
      "pos": "Noun",
      "meaningEn": "medical doctor",
      "meaningVi": "Bác sĩ",
      "pitchType": "Heiban [0]",
      "pitchMarker": "い[しゃ]",
      "example": {
        "segments": [
          {
            "text": "木村",
            "rt": "きむら"
          },
          {
            "text": "さんは"
          },
          {
            "text": "病院",
            "rt": "びょういん"
          },
          {
            "text": "の"
          },
          {
            "text": "医者",
            "rt": "いしゃ"
          },
          {
            "text": "です。"
          }
        ],
        "romaji": "Kimura-san wa byouin no isha desu.",
        "en": "Dr. Kimura is a physician at the hospital.",
        "vi": "Anh/Chị Kimura là bác sĩ ở bệnh viện."
      }
    },
    {
      "id": "l01-kenkyuusha",
      "lesson": 1,
      "word": "研究者",
      "reading": "けんきゅうしゃ",
      "romaji": "kenkyuusha",
      "pos": "Noun",
      "meaningEn": "researcher, scholar",
      "meaningVi": "Nghiên cứu sinh, nhà nghiên cứu",
      "pitchType": "Nakadaka [3]",
      "pitchMarker": "け[んきゅう]しゃ",
      "example": {
        "segments": [
          {
            "text": "ワットさんは"
          },
          {
            "text": "富士大学",
            "rt": "ふじだいがく"
          },
          {
            "text": "の"
          },
          {
            "text": "研究者",
            "rt": "けんきゅうしゃ"
          },
          {
            "text": "です。"
          }
        ],
        "romaji": "Watto-san wa Fuji Daigaku no kenkyuusha desu.",
        "en": "Mr. Watt is a researcher at Fuji University.",
        "vi": "Anh Watt là nhà nghiên cứu của Đại học Fuji."
      }
    },
    {
      "id": "l01-enjinia",
      "lesson": 1,
      "word": "エンジニア",
      "reading": "エンジニア",
      "romaji": "enjinia",
      "pos": "Noun",
      "meaningEn": "engineer",
      "meaningVi": "Kỹ sư",
      "pitchType": "Nakadaka [3]",
      "pitchMarker": "エ[ンジ]ニア",
      "example": {
        "segments": [
          {
            "text": "グエンさんはITのエンジニアです。"
          }
        ],
        "romaji": "Guen-san wa IT no enjinia desu.",
        "en": "Nguyen is an IT engineer.",
        "vi": "Anh/Chị Nguyễn là kỹ sư IT."
      }
    },
    {
      "id": "l01-daigaku",
      "lesson": 1,
      "word": "大学",
      "reading": "だいがく",
      "romaji": "daigaku",
      "pos": "Noun",
      "meaningEn": "university, college",
      "meaningVi": "Trường đại học",
      "pitchType": "Heiban [0]",
      "pitchMarker": "だ[いがく]",
      "example": {
        "segments": [
          {
            "text": "ミンさんは"
          },
          {
            "text": "桜大学",
            "rt": "さくらだいがく"
          },
          {
            "text": "の"
          },
          {
            "text": "留学生",
            "rt": "りゅうがくせい"
          },
          {
            "text": "です。"
          }
        ],
        "romaji": "Min-san wa Sakura Daigaku no ryuugakusei desu.",
        "en": "Minh is an international student at Sakura University.",
        "vi": "Minh là du học sinh tại Đại học Sakura."
      }
    },
    {
      "id": "l01-byouin",
      "lesson": 1,
      "word": "病院",
      "reading": "びょういん",
      "romaji": "byouin",
      "pos": "Noun",
      "meaningEn": "hospital",
      "meaningVi": "Bệnh viện",
      "pitchType": "Heiban [0]",
      "pitchMarker": "びょ[ういん]",
      "example": {
        "segments": [
          {
            "text": "父",
            "rt": "ちち"
          },
          {
            "text": "は"
          },
          {
            "text": "神戸病院",
            "rt": "こうべびょういん"
          },
          {
            "text": "の"
          },
          {
            "text": "医者",
            "rt": "いしゃ"
          },
          {
            "text": "です。"
          }
        ],
        "romaji": "Chichi wa Koube Byouin no isha desu.",
        "en": "My father is a doctor at Kobe Hospital.",
        "vi": "Bố tôi là bác sĩ ở Bệnh viện Kobe."
      }
    },
    {
      "id": "l01-denki",
      "lesson": 1,
      "word": "電気",
      "reading": "でんき",
      "romaji": "denki",
      "pos": "Noun",
      "meaningEn": "electricity, light (also common in company names)",
      "meaningVi": "Điện, ánh sáng (hay dùng trong tên công ty điện tử)",
      "pitchType": "Atamadaka [1]",
      "pitchMarker": "[で]んき",
      "example": {
        "segments": [
          {
            "text": "山田",
            "rt": "やまだ"
          },
          {
            "text": "さんはパワー"
          },
          {
            "text": "電気",
            "rt": "でんき"
          },
          {
            "text": "の"
          },
          {
            "text": "社員",
            "rt": "しゃいん"
          },
          {
            "text": "です。"
          }
        ],
        "romaji": "Yamada-san wa Pawaa Denki no shain desu.",
        "en": "Mr. Yamada is an employee at Power Electric.",
        "vi": "Anh Yamada là nhân viên của công ty Điện lực Power."
      }
    },
    {
      "id": "l01-dare",
      "lesson": 1,
      "word": "誰（どなた）",
      "reading": "だれ（どなた）",
      "romaji": "dare (donata)",
      "pos": "Pronoun",
      "meaningEn": "who (polite: donata)",
      "meaningVi": "Ai (lịch sự: どなた - vị nào)",
      "pitchType": "Atamadaka [1]",
      "pitchMarker": "[だ]れ",
      "example": {
        "segments": [
          {
            "text": "あの方",
            "rt": "あのかた"
          },
          {
            "text": "はどなたですか。"
          }
        ],
        "romaji": "Ano kata wa donata desu ka.",
        "en": "Who is that person? (polite)",
        "vi": "Vị kia là ai vậy ạ?"
      }
    },
    {
      "id": "l01-sai",
      "lesson": 1,
      "word": "〜歳 / 何歳",
      "reading": "〜さい / なんさい",
      "romaji": "-sai / nansai",
      "pos": "Suffix",
      "meaningEn": "years old / how old (polite: oikutsu)",
      "meaningVi": "~ tuổi / mấy tuổi (lịch sự: おいくつ)",
      "pitchType": "Atamadaka [1]",
      "pitchMarker": "[な]んさい",
      "example": {
        "segments": [
          {
            "text": "テレーザちゃんは"
          },
          {
            "text": "何歳",
            "rt": "なんさい"
          },
          {
            "text": "ですか。—"
          },
          {
            "text": "九歳",
            "rt": "きゅうさい"
          },
          {
            "text": "です。"
          }
        ],
        "romaji": "Tereeza-chan wa nansai desu ka. — Kyuusai desu.",
        "en": "How old is Teresa? — She is nine years old.",
        "vi": "Bé Teresa mấy tuổi rồi? — Bé 9 tuổi."
      }
    },
    {
      "id": "l01-oikutsu",
      "lesson": 1,
      "word": "おいくつ",
      "reading": "おいくつ",
      "romaji": "oikutsu",
      "pos": "Interrogative",
      "meaningEn": "how old (polite)",
      "meaningVi": "Bao nhiêu tuổi (cách hỏi lịch sự)",
      "pitchType": "Heiban [0]",
      "pitchMarker": "お[いくつ]",
      "example": {
        "segments": [
          {
            "text": "失礼",
            "rt": "しつれい"
          },
          {
            "text": "ですが、おいくつですか。"
          }
        ],
        "romaji": "Shitsurei desu ga, oikutsu desu ka.",
        "en": "Excuse me, may I ask how old you are?",
        "vi": "Xin thất lễ, anh/chị bao nhiêu tuổi rồi ạ?"
      }
    },
    {
      "id": "l01-onamae",
      "lesson": 1,
      "word": "お名前",
      "reading": "おなまえ",
      "romaji": "onamae",
      "pos": "Noun",
      "meaningEn": "name (polite)",
      "meaningVi": "Tên (lịch sự)",
      "pitchType": "Heiban [0]",
      "pitchMarker": "お[なまえ]",
      "example": {
        "segments": [
          {
            "text": "お"
          },
          {
            "text": "名前",
            "rt": "なまえ"
          },
          {
            "text": "は"
          },
          {
            "text": "何",
            "rt": "なん"
          },
          {
            "text": "ですか。"
          }
        ],
        "romaji": "Onamae wa nan desu ka.",
        "en": "What is your name?",
        "vi": "Tên của anh/chị là gì ạ?"
      }
    },
    {
      "id": "l01-hai-iie",
      "lesson": 1,
      "word": "はい / いいえ",
      "reading": "はい / いいえ",
      "romaji": "hai / iie",
      "pos": "Expression",
      "meaningEn": "yes / no",
      "meaningVi": "Vâng, đúng / Không",
      "pitchType": "Atamadaka [1]",
      "pitchMarker": "[は]い",
      "example": {
        "segments": [
          {
            "text": "はい、"
          },
          {
            "text": "私",
            "rt": "わたし"
          },
          {
            "text": "も"
          },
          {
            "text": "学生",
            "rt": "がくせい"
          },
          {
            "text": "です。"
          }
        ],
        "romaji": "Hai, watashi mo gakusei desu.",
        "en": "Yes, I am a student too.",
        "vi": "Vâng, tôi cũng là sinh viên."
      }
    },
    {
      "id": "l01-nihonjin",
      "lesson": 1,
      "word": "日本人",
      "reading": "にほんじん",
      "romaji": "nihonjin",
      "pos": "Noun",
      "meaningEn": "Japanese person",
      "meaningVi": "Người Nhật Bản",
      "pitchType": "Nakadaka [4]",
      "pitchMarker": "に[ほんじ]ん",
      "example": {
        "segments": [
          {
            "text": "高橋",
            "rt": "たかはし"
          },
          {
            "text": "さんは"
          },
          {
            "text": "日本人",
            "rt": "にほんじん"
          },
          {
            "text": "です。"
          }
        ],
        "romaji": "Takahashi-san wa Nihonjin desu.",
        "en": "Ms. Takahashi is Japanese.",
        "vi": "Cô Takahashi là người Nhật Bản."
      }
    },
    {
      "id": "l01-betonamu",
      "lesson": 1,
      "word": "ベトナム",
      "reading": "ベトナム",
      "romaji": "Betonamu",
      "pos": "Noun",
      "meaningEn": "Vietnam",
      "meaningVi": "Việt Nam",
      "pitchType": "Heiban [0]",
      "pitchMarker": "ベ[トナム]",
      "example": {
        "segments": [
          {
            "text": "私",
            "rt": "わたし"
          },
          {
            "text": "はベトナム"
          },
          {
            "text": "人",
            "rt": "じん"
          },
          {
            "text": "です。"
          }
        ],
        "romaji": "Watashi wa Betonamu-jin desu.",
        "en": "I am Vietnamese.",
        "vi": "Tôi là người Việt Nam."
      }
    },
    {
      "id": "l01-amerika",
      "lesson": 1,
      "word": "アメリカ",
      "reading": "アメリカ",
      "romaji": "Amerika",
      "pos": "Noun",
      "meaningEn": "United States of America",
      "meaningVi": "Nước Mỹ",
      "pitchType": "Heiban [0]",
      "pitchMarker": "ア[メリカ]",
      "example": {
        "segments": [
          {
            "text": "ミラーさんはアメリカ"
          },
          {
            "text": "人",
            "rt": "じん"
          },
          {
            "text": "です。"
          }
        ],
        "romaji": "Miraa-san wa Amerika-jin desu.",
        "en": "Mr. Miller is American.",
        "vi": "Anh Miller là người Mỹ."
      }
    },
    {
      "id": "l01-igirisu",
      "lesson": 1,
      "word": "イギリス",
      "reading": "イギリス",
      "romaji": "Igirisu",
      "pos": "Noun",
      "meaningEn": "United Kingdom, Britain",
      "meaningVi": "Nước Anh",
      "pitchType": "Heiban [0]",
      "pitchMarker": "イ[ギリス]",
      "example": {
        "segments": [
          {
            "text": "ワットさんはイギリスの"
          },
          {
            "text": "先生",
            "rt": "せんせい"
          },
          {
            "text": "です。"
          }
        ],
        "romaji": "Watto-san wa Igirisu no sensei desu.",
        "en": "Mr. Watt is a teacher from Britain.",
        "vi": "Thầy Watt là giáo viên đến từ Anh."
      }
    },
    {
      "id": "l01-kankoku-chuugoku",
      "lesson": 1,
      "word": "韓国 / 中国",
      "reading": "かんこく / ちゅうごく",
      "romaji": "Kankoku / Chuugoku",
      "pos": "Noun",
      "meaningEn": "South Korea / China",
      "meaningVi": "Hàn Quốc / Trung Quốc",
      "pitchType": "Atamadaka [1]",
      "pitchMarker": "[か]んこく",
      "example": {
        "segments": [
          {
            "text": "キムさんは"
          },
          {
            "text": "韓国",
            "rt": "かんこく"
          },
          {
            "text": "から"
          },
          {
            "text": "来",
            "rt": "き"
          },
          {
            "text": "ました。"
          }
        ],
        "romaji": "Kimu-san wa Kankoku kara kimashita.",
        "en": "Kim came from South Korea.",
        "vi": "Anh/Chị Kim đến từ Hàn Quốc."
      }
    },
    {
      "id": "l01-shitsurei",
      "lesson": 1,
      "word": "失礼ですが",
      "reading": "しつれいですが",
      "romaji": "shitsurei desu ga",
      "pos": "Expression",
      "meaningEn": "Excuse me, but... (before asking personal info)",
      "meaningVi": "Xin thất lễ nhưng... (dùng trước khi hỏi tên/tuổi)",
      "pitchType": "Nakadaka [2]",
      "pitchMarker": "し[つ]れいですが",
      "example": {
        "segments": [
          {
            "text": "失礼",
            "rt": "しつれい"
          },
          {
            "text": "ですが、お"
          },
          {
            "text": "名前",
            "rt": "なまえ"
          },
          {
            "text": "は？"
          }
        ],
        "romaji": "Shitsurei desu ga, onamae wa?",
        "en": "Excuse me, may I ask your name?",
        "vi": "Xin thất lễ, cho hỏi tên anh/chị là gì ạ?"
      }
    },
    {
      "id": "l01-hajimemashite",
      "lesson": 1,
      "word": "はじめまして",
      "reading": "はじめまして",
      "romaji": "hajimemashite",
      "pos": "Expression",
      "meaningEn": "How do you do / Nice to meet you",
      "meaningVi": "Xin chào lần đầu gặp mặt",
      "pitchType": "Nakadaka [4]",
      "pitchMarker": "は[じめまし]て",
      "example": {
        "segments": [
          {
            "text": "はじめまして。ベトナムから"
          },
          {
            "text": "来",
            "rt": "き"
          },
          {
            "text": "ました。"
          }
        ],
        "romaji": "Hajimemashite. Betonamu kara kimashita.",
        "en": "Nice to meet you. I came from Vietnam.",
        "vi": "Rất vui được làm quen. Tôi đến từ Việt Nam."
      }
    },
    {
      "id": "l01-yoroshiku",
      "lesson": 1,
      "word": "どうぞよろしくお願いします",
      "reading": "どうぞよろしくおねがいします",
      "romaji": "douzo yoroshiku onegaishimasu",
      "pos": "Expression",
      "meaningEn": "Pleased to meet you (lit. Please treat me kindly)",
      "meaningVi": "Rất mong được sự giúp đỡ / Rất hân hạnh",
      "pitchType": "Nakadaka [1+5]",
      "pitchMarker": "[ど]うぞよろしく",
      "example": {
        "segments": [
          {
            "text": "ランです。どうぞよろしくお"
          },
          {
            "text": "願",
            "rt": "ねが"
          },
          {
            "text": "いします。"
          }
        ],
        "romaji": "Ran desu. Douzo yoroshiku onegaishimasu.",
        "en": "I am Lan. Nice to meet you.",
        "vi": "Tôi là Lan. Rất mong được giúp đỡ."
      }
    },
    {
      "id": "l01-deep-01",
      "lesson": 1,
      "word": "名刺",
      "reading": "めいし",
      "romaji": "meishi",
      "pos": "Noun",
      "meaningEn": "business card",
      "meaningVi": "Danh thiếp",
      "pitchType": "Heiban [0]",
      "pitchMarker": "め[いし]",
      "register": "Neutral",
      "nuanceNote": "Often exchanged at first business meetings alongside はじめまして.",
      "tier": "deep",
      "example": {
        "segments": [
          {
            "text": "田中",
            "rt": "たなか"
          },
          {
            "text": "さんの"
          },
          {
            "text": "名刺",
            "rt": "めいし"
          },
          {
            "text": "です。"
          }
        ],
        "romaji": "Tanaka-san no meishi desu.",
        "en": "It is Mr. Tanaka’s business card.",
        "vi": "Đây là danh thiếp của anh Tanaka."
      }
    },
    {
      "id": "l01-deep-02",
      "lesson": 1,
      "word": "名前",
      "reading": "なまえ",
      "romaji": "namae",
      "pos": "Noun",
      "meaningEn": "name (plain, used for own or others without お)",
      "meaningVi": "Tên (dạng thường)",
      "pitchType": "Heiban [0]",
      "pitchMarker": "な[まえ]",
      "register": "Neutral",
      "nuanceNote": "Use お名前 when asking politely; drop お for your own name.",
      "tier": "deep",
      "example": {
        "segments": [
          {
            "text": "私",
            "rt": "わたし"
          },
          {
            "text": "の"
          },
          {
            "text": "名前",
            "rt": "なまえ"
          },
          {
            "text": "はリンです。"
          }
        ],
        "romaji": "Watashi no namae wa Rin desu.",
        "en": "My name is Linh.",
        "vi": "Tên tôi là Linh."
      }
    },
    {
      "id": "l01-deep-03",
      "lesson": 1,
      "word": "出身",
      "reading": "しゅっしん",
      "romaji": "shusshin",
      "pos": "Noun",
      "meaningEn": "hometown, origin",
      "meaningVi": "Quê quán / xuất thân",
      "pitchType": "Heiban [0]",
      "pitchMarker": "しゅ[っしん]",
      "register": "Formal/Polite",
      "nuanceNote": "Very common in self-introductions: 出身はベトナムです.",
      "tier": "deep",
      "example": {
        "segments": [
          {
            "text": "ご"
          },
          {
            "text": "出身",
            "rt": "しゅっしん"
          },
          {
            "text": "はどちらですか。—ハノイです。"
          }
        ],
        "romaji": "Goshusshin wa dochira desu ka. — Hanoi desu.",
        "en": "Where are you from? — Hanoi.",
        "vi": "Quê bạn ở đâu vậy? — Hà Nội ạ."
      }
    },
    {
      "id": "l01-deep-04",
      "lesson": 1,
      "word": "国籍",
      "reading": "こくせき",
      "romaji": "kokuseki",
      "pos": "Noun",
      "meaningEn": "nationality",
      "meaningVi": "Quốc tịch",
      "pitchType": "Heiban [0]",
      "pitchMarker": "こ[くせき]",
      "register": "Formal",
      "nuanceNote": "Seen on registration forms and visa documents.",
      "tier": "deep",
      "example": {
        "segments": [
          {
            "text": "ミラーさんの"
          },
          {
            "text": "国籍",
            "rt": "こくせき"
          },
          {
            "text": "はアメリカです。"
          }
        ],
        "romaji": "Miraa-san no kokuseki wa Amerika desu.",
        "en": "Mr. Miller’s nationality is American.",
        "vi": "Quốc tịch của anh Miller là Mỹ."
      }
    },
    {
      "id": "l01-deep-05",
      "lesson": 1,
      "word": "タイ",
      "reading": "タイ",
      "romaji": "Tai",
      "pos": "Proper Noun",
      "meaningEn": "Thailand",
      "meaningVi": "Thái Lan",
      "pitchType": "Atamadaka [1]",
      "pitchMarker": "[タ]イ",
      "register": "Neutral",
      "nuanceNote": "Add 〜人 (タイ人) for Thai nationality.",
      "tier": "deep",
      "example": {
        "segments": [
          {
            "text": "ソムチャイさんはタイ"
          },
          {
            "text": "人",
            "rt": "じん"
          },
          {
            "text": "です。"
          }
        ],
        "romaji": "Somuchai-san wa Tai-jin desu.",
        "en": "Mr. Somchai is Thai.",
        "vi": "Anh Somchai là người Thái Lan."
      }
    },
    {
      "id": "l01-deep-06",
      "lesson": 1,
      "word": "フランス",
      "reading": "フランス",
      "romaji": "Furansu",
      "pos": "Proper Noun",
      "meaningEn": "France",
      "meaningVi": "Nước Pháp",
      "pitchType": "Heiban [0]",
      "pitchMarker": "フ[ランス]",
      "register": "Neutral",
      "nuanceNote": "Add 〜人 (フランス人) or 〜語 (フランス語).",
      "tier": "deep",
      "example": {
        "segments": [
          {
            "text": "ジャンさんはフランスから"
          },
          {
            "text": "来",
            "rt": "き"
          },
          {
            "text": "ました。"
          }
        ],
        "romaji": "Jan-san wa Furansu kara kimashita.",
        "en": "Jean came from France.",
        "vi": "Anh Jean đến từ Pháp."
      }
    },
    {
      "id": "l01-deep-07",
      "lesson": 1,
      "word": "ドイツ",
      "reading": "ドイツ",
      "romaji": "Doitsu",
      "pos": "Proper Noun",
      "meaningEn": "Germany",
      "meaningVi": "Nước Đức",
      "pitchType": "Atamadaka [1]",
      "pitchMarker": "[ド]イツ",
      "register": "Neutral",
      "nuanceNote": "Often paired with エンジニア or 研究者 in Minna L1.",
      "tier": "deep",
      "example": {
        "segments": [
          {
            "text": "シュミットさんはドイツのエンジニアです。"
          }
        ],
        "romaji": "Shumitto-san wa Doitsu no enjinia desu.",
        "en": "Mr. Schmidt is a German engineer.",
        "vi": "Anh Schmidt là kỹ sư người Đức."
      }
    },
    {
      "id": "l01-deep-08",
      "lesson": 1,
      "word": "ブラジル",
      "reading": "ブラジル",
      "romaji": "Burajiru",
      "pos": "Proper Noun",
      "meaningEn": "Brazil",
      "meaningVi": "Nước Brazil",
      "pitchType": "Heiban [0]",
      "pitchMarker": "ブ[ラジル]",
      "register": "Neutral",
      "nuanceNote": "Classic Minna character Santos-san is from Brazil.",
      "tier": "deep",
      "example": {
        "segments": [
          {
            "text": "サントスさんはブラジル"
          },
          {
            "text": "人",
            "rt": "じん"
          },
          {
            "text": "です。"
          }
        ],
        "romaji": "Santosu-san wa Burajiru-jin desu.",
        "en": "Mr. Santos is Brazilian.",
        "vi": "Anh Santos là người Brazil."
      }
    },
    {
      "id": "l01-deep-09",
      "lesson": 1,
      "word": "社長",
      "reading": "しゃちょう",
      "romaji": "shachou",
      "pos": "Noun",
      "meaningEn": "company president / CEO",
      "meaningVi": "Giám đốc công ty",
      "pitchType": "Heiban [0]",
      "pitchMarker": "しゃ[ちょう]",
      "register": "Polite/Business",
      "nuanceNote": "Used as a title without さん when addressing the president directly.",
      "tier": "deep",
      "example": {
        "segments": [
          {
            "text": "山田",
            "rt": "やまだ"
          },
          {
            "text": "さんはパワー"
          },
          {
            "text": "電気",
            "rt": "でんき"
          },
          {
            "text": "の"
          },
          {
            "text": "社長",
            "rt": "しゃちょう"
          },
          {
            "text": "です。"
          }
        ],
        "romaji": "Yamada-san wa Pawaa Denki no shachou desu.",
        "en": "Mr. Yamada is the president of Power Electric.",
        "vi": "Ông Yamada là giám đốc của Power Electric."
      }
    },
    {
      "id": "l01-deep-10",
      "lesson": 1,
      "word": "店員",
      "reading": "てんいん",
      "romaji": "tenin",
      "pos": "Noun",
      "meaningEn": "shop clerk / store staff",
      "meaningVi": "Nhân viên cửa hàng",
      "pitchType": "Heiban [0]",
      "pitchMarker": "て[んいん]",
      "register": "Neutral",
      "nuanceNote": "Describes staff in stores/cafes; distinct from 会社員.",
      "tier": "deep",
      "example": {
        "segments": [
          {
            "text": "あの"
          },
          {
            "text": "人",
            "rt": "ひと"
          },
          {
            "text": "はデパートの"
          },
          {
            "text": "店員",
            "rt": "てんいん"
          },
          {
            "text": "です。"
          }
        ],
        "romaji": "Ano hito wa depaato no tenin desu.",
        "en": "That person is a department store clerk.",
        "vi": "Người kia là nhân viên cửa hàng bách hóa."
      }
    },
    {
      "id": "l01-deep-11",
      "lesson": 1,
      "word": "高校生",
      "reading": "こうこうせい",
      "romaji": "koukousei",
      "pos": "Noun",
      "meaningEn": "high school student",
      "meaningVi": "Học sinh cấp 3 / THPT",
      "pitchType": "Nakadaka [3]",
      "pitchMarker": "こ[うこ]うせい",
      "register": "Neutral",
      "nuanceNote": "Contrast with 学生 (typically college student) and 留学生.",
      "tier": "deep",
      "example": {
        "segments": [
          {
            "text": "弟",
            "rt": "おとうと"
          },
          {
            "text": "は"
          },
          {
            "text": "高校生",
            "rt": "こうこうせい"
          },
          {
            "text": "です。"
          }
        ],
        "romaji": "Otouto wa koukousei desu.",
        "en": "My younger brother is a high school student.",
        "vi": "Em trai tôi là học sinh cấp 3."
      }
    },
    {
      "id": "l01-deep-12",
      "lesson": 1,
      "word": "専門",
      "reading": "せんもん",
      "romaji": "senmon",
      "pos": "Noun",
      "meaningEn": "specialty, academic major",
      "meaningVi": "Chuyên ngành",
      "pitchType": "Heiban [0]",
      "pitchMarker": "せ[んもん]",
      "register": "Neutral",
      "nuanceNote": "Pairs naturally with 〜の学生 or 〜です.",
      "tier": "deep",
      "example": {
        "segments": [
          {
            "text": "私",
            "rt": "わたし"
          },
          {
            "text": "の"
          },
          {
            "text": "専門",
            "rt": "せんもん"
          },
          {
            "text": "は"
          },
          {
            "text": "日本語",
            "rt": "にほんご"
          },
          {
            "text": "です。"
          }
        ],
        "romaji": "Watashi no senmon wa Nihongo desu.",
        "en": "My major is Japanese.",
        "vi": "Chuyên ngành của tôi là tiếng Nhật."
      }
    },
    {
      "id": "l01-deep-13",
      "lesson": 1,
      "word": "二十歳",
      "reading": "はたち",
      "romaji": "hatachi",
      "pos": "Noun",
      "meaningEn": "20 years old (special reading)",
      "meaningVi": "20 tuổi (cách đọc đặc biệt)",
      "pitchType": "Atamadaka [1]",
      "pitchMarker": "[は]たち",
      "register": "Irregular Counter",
      "nuanceNote": "Never say にじゅうさい; 20 years old is always はたち.",
      "tier": "deep",
      "example": {
        "segments": [
          {
            "text": "妹",
            "rt": "いもうと"
          },
          {
            "text": "は"
          },
          {
            "text": "二十歳",
            "rt": "はたち"
          },
          {
            "text": "です。"
          }
        ],
        "romaji": "Imouto wa hatachi desu.",
        "en": "My younger sister is 20 years old.",
        "vi": "Em gái tôi 20 tuổi."
      }
    },
    {
      "id": "l01-deep-14",
      "lesson": 1,
      "word": "〜ちゃん",
      "reading": "〜ちゃん",
      "romaji": "-chan",
      "pos": "Suffix",
      "meaningEn": "affectionate suffix for children/close friends",
      "meaningVi": "Hậu tố gọi thân mật trẻ em/bạn thân",
      "pitchType": "Atamadaka [1]",
      "pitchMarker": "〜[ちゃ]ん",
      "register": "Casual/Warm",
      "nuanceNote": "Used for young children like テレーザちゃん; never use for superiors.",
      "tier": "deep",
      "example": {
        "segments": [
          {
            "text": "テレーザちゃんは"
          },
          {
            "text": "九歳",
            "rt": "きゅうさい"
          },
          {
            "text": "です。"
          }
        ],
        "romaji": "Tereeza-chan wa kyuusai desu.",
        "en": "Little Teresa is 9 years old.",
        "vi": "Bé Teresa 9 tuổi."
      }
    },
    {
      "id": "l01-deep-15",
      "lesson": 1,
      "word": "こちらこそ",
      "reading": "こちらこそ",
      "romaji": "kochirakoso",
      "pos": "Expression",
      "meaningEn": "Likewise, the pleasure is mine",
      "meaningVi": "Chính tôi mới phải (đáp lại lời chào/cảm ơn)",
      "pitchType": "Odaka [4]",
      "pitchMarker": "こ[ちらこそ]",
      "register": "Polite",
      "nuanceNote": "Warm response to どうぞよろしくお願いします.",
      "tier": "deep",
      "example": {
        "segments": [
          {
            "text": "こちらこそ、よろしくお"
          },
          {
            "text": "願",
            "rt": "ねが"
          },
          {
            "text": "いします。"
          }
        ],
        "romaji": "Kochirakoso",
        "en": "yoroshiku onegaishimasu.",
        "vi": "Likewise"
      }
    }
  ],
  "grammar": [
    {
      "id": "l01-wa-desu",
      "lesson": 1,
      "title": "N1 は N2 です / じゃありません (Affirmative & Negative Copula)",
      "shortLabel": "は〜です vs じゃありません",
      "patternFormula": "N1 は N2 です / N1 は N2 じゃありません",
      "summaryEn": "Mark the sentence topic with は (pronounced \"wa\") and conclude politely with です (\"is/am/are\") or じゃありません / ではありません (\"is not\").",
      "summaryVi": "Dùng trợ từ は (đọc là wa) để đánh dấu chủ đề câu, kết thúc lịch sự bằng です (là) hoặc じゃありません / ではありません (không phải là).",
      "ruleAlpha": {
        "tag": "AFFIRMATIVE",
        "jpLabel": "肯定文「です」",
        "lhs": "わたしは",
        "particle": "学生",
        "rhs": "です",
        "examples": "わたしは会社員です (Tôi là nhân viên công ty)"
      },
      "ruleBeta": {
        "tag": "NEGATIVE",
        "jpLabel": "否定文「じゃありません」",
        "lhs": "わたしは",
        "particle": "先生",
        "rhs": "じゃありません",
        "examples": "サントスさんは医者じゃありません"
      },
      "mnemonic": "は marks the stage topic; です closes politely; じゃありません negates gently (ではありません in formal writing).",
      "examples": [
        {
          "segments": [
            {
              "text": "私",
              "rt": "わたし"
            },
            {
              "text": "は"
            },
            {
              "text": "桜大学",
              "rt": "さくらだいがく"
            },
            {
              "text": "の"
            },
            {
              "text": "学生",
              "rt": "がくせい"
            },
            {
              "text": "です。"
            }
          ],
          "plainText": "私は桜大学の学生です。",
          "romaji": "Watashi wa Sakura Daigaku no gakusei desu.",
          "en": "I am a student at Sakura University.",
          "vi": "Tôi là sinh viên Đại học Sakura."
        },
        {
          "segments": [
            {
              "text": "ランさんは"
            },
            {
              "text": "会社員",
              "rt": "かいしゃいん"
            },
            {
              "text": "じゃありません。"
            }
          ],
          "plainText": "ランさんは会社員じゃありません。",
          "romaji": "Ran-san wa kaishain ja arimasen.",
          "en": "Lan is not a company employee.",
          "vi": "Lan không phải là nhân viên công ty."
        }
      ],
      "trap": {
        "wrong": "私は先生わです。",
        "right": "私は先生です。",
        "note": "Write the topic particle as hiragana は (pronounced \"wa\"), never わ."
      },
      "quiz": [
        {
          "id": "l01-q1",
          "promptBefore": "ミラーさん（　）IMCの社員です。",
          "promptAfter": "",
          "en": "Mr. Miller is an employee of IMC.",
          "correctKey": "は",
          "options": [
            {
              "key": "は",
              "label": "は",
              "sub": "Topic particle (wa)"
            },
            {
              "key": "の",
              "label": "の",
              "sub": "Possession / affiliation"
            }
          ],
          "explanation": "は introduces the topic \"Mr. Miller\"."
        }
      ]
    },
    {
      "id": "l01-ka-mo-no",
      "lesson": 1,
      "title": "〜ですか (Question), 〜も (Also) & N1 の N2 (Affiliation)",
      "shortLabel": "か・も・の",
      "patternFormula": "N1 は N2 ですか / N1 も N2 です / N1 の N2",
      "summaryEn": "Add か at the end to form a polite question, replace は with も for \"also\", and link organization + role with の.",
      "summaryVi": "Thêm か cuối câu để hỏi lịch sự, thay は bằng も để diễn tả \"cũng\", và nối tổ chức với chức danh bằng の.",
      "ruleAlpha": {
        "tag": "QUESTION & ALSO",
        "jpLabel": "質問「か」・並列「も」",
        "lhs": "リーさんも",
        "particle": "学生",
        "rhs": "ですか",
        "examples": "はい、リーさんも学生です"
      },
      "ruleBeta": {
        "tag": "AFFILIATION",
        "jpLabel": "所属「の」",
        "lhs": "さくら銀行",
        "particle": "の",
        "rhs": "社員",
        "examples": "ハノイ大学の先生 (Giáo viên ĐH Hà Nội)"
      },
      "mnemonic": "か turns a period into a question mark; の connects big group -> specific role.",
      "examples": [
        {
          "segments": [
            {
              "text": "田中",
              "rt": "たなか"
            },
            {
              "text": "さんも"
            },
            {
              "text": "日本人",
              "rt": "にほんじん"
            },
            {
              "text": "ですか。—はい、そうです。"
            }
          ],
          "plainText": "田中さんも日本人ですか。—はい、そうです。",
          "romaji": "Tanaka-san mo Nihonjin desu ka. — Hai, sou desu.",
          "en": "Is Mr. Tanaka Japanese too? — Yes, he is.",
          "vi": "Anh Tanaka cũng là người Nhật phải không? — Vâng, đúng vậy."
        }
      ],
      "trap": {
        "wrong": "私はも学生です。",
        "right": "私も学生です。",
        "note": "も replaces は completely; never stack はも together."
      },
      "quiz": [
        {
          "id": "l01-q2",
          "promptBefore": "さくら病院（　）医者です。",
          "promptAfter": "",
          "en": "I am a doctor at Sakura Hospital.",
          "correctKey": "の",
          "options": [
            {
              "key": "の",
              "label": "の",
              "sub": "Affiliation link"
            },
            {
              "key": "も",
              "label": "も",
              "sub": "Also / too"
            }
          ],
          "explanation": "の connects an organization (さくら病院) to a role (医者)."
        }
      ]
    },
    {
      "id": "l01-wh-questions",
      "lesson": 1,
      "title": "誰 / どなた・何歳 / おいくつ (Asking Who & Age)",
      "shortLabel": "だれ・どなた・何歳",
      "patternFormula": "あの人は 誰ですか / あの方は どなたですか / 何歳ですか",
      "summaryEn": "Use 誰 (dare) or polite どなた (donata) to ask \"who\", and 何歳 (nansai) or polite おいくつ (oikutsu) to ask age without changing word order.",
      "summaryVi": "Dùng 誰 hoặc lịch sự hơn là どなた để hỏi \"ai\", và dùng 何歳 hoặc おいくつ để hỏi tuổi mà vẫn giữ nguyên trật tự câu.",
      "ruleAlpha": {
        "tag": "WHO (CASUAL -> POLITE)",
        "jpLabel": "だれ・どなた",
        "lhs": "あの方は",
        "particle": "どなた",
        "rhs": "ですか",
        "examples": "ミラーさんです (Là anh Miller)"
      },
      "ruleBeta": {
        "tag": "AGE (STANDARD -> POLITE)",
        "jpLabel": "何歳・おいくつ",
        "lhs": "おいくつ",
        "particle": "—",
        "rhs": "ですか",
        "examples": "二十八歳です (Tôi 28 tuổi)"
      },
      "mnemonic": "Pair あの人 with 誰, and elevate both together to あの方 + どなた!",
      "examples": [
        {
          "segments": [
            {
              "text": "あの方",
              "rt": "あのかた"
            },
            {
              "text": "はどなたですか。—"
            },
            {
              "text": "東京大学",
              "rt": "とうきょうだいがく"
            },
            {
              "text": "のワット"
            },
            {
              "text": "先生",
              "rt": "せんせい"
            },
            {
              "text": "です。"
            }
          ],
          "plainText": "あの方はどなたですか。—東京大学のワット先生です。",
          "romaji": "Ano kata wa donata desu ka. — Toukyou Daigaku no Watto-sensei desu.",
          "en": "Who is that person over there? — That is Professor Watt of Tokyo University.",
          "vi": "Vị kia là ai thế ạ? — Là thầy Watt ở Đại học Tokyo."
        },
        {
          "segments": [
            {
              "text": "グエンさんは"
            },
            {
              "text": "何歳",
              "rt": "なんさい"
            },
            {
              "text": "ですか。—"
            },
            {
              "text": "二十五歳",
              "rt": "にじゅうごさい"
            },
            {
              "text": "です。"
            }
          ],
          "plainText": "グエンさんは何歳ですか。—二十五歳です。",
          "romaji": "Guen-san wa nansai desu ka. — Nijuugosai desu.",
          "en": "How old is Nguyen? — 25 years old.",
          "vi": "Bạn Nguyễn bao nhiêu tuổi? — 25 tuổi."
        }
      ],
      "trap": {
        "wrong": "あの方は誰ですか。(mixed register)",
        "right": "あの方はどなたですか。",
        "note": "Match polite pronoun あの方 with polite question word どなた."
      },
      "quiz": [
        {
          "id": "l01-q3",
          "promptBefore": "失礼ですが、お（　）ですか。—三十歳です。",
          "promptAfter": "",
          "en": "Excuse me, how old are you? — I am 30 years old.",
          "correctKey": "いくつ",
          "options": [
            {
              "key": "いくつ",
              "label": "いくつ",
              "sub": "Polite age inquiry"
            },
            {
              "key": "なまえ",
              "label": "なまえ",
              "sub": "Name inquiry"
            }
          ],
          "explanation": "おいくつですか is the polite way to ask someone’s age."
        }
      ]
    },
    {
      "id": "l01-suffixes",
      "lesson": 1,
      "title": "〜さん・〜ちゃん・〜くん・〜人 (Name & Nationality Suffixes)",
      "shortLabel": "〜さん・〜人・〜歳",
      "patternFormula": "Name + さん / Country + 人 (じん) / Number + 歳 (さい)",
      "summaryEn": "Attach 〜さん respectfully to others’ names (never your own!), 〜ちゃん to young children, and 〜人 (-jin) to country names for nationality.",
      "summaryVi": "Gắn 〜さん sau tên người khác để tỏ lòng tôn trọng (tuyệt đối không tự gắn vào tên mình), 〜ちゃん cho trẻ nhỏ, và 〜人 (-jin) sau tên nước để chỉ quốc tịch.",
      "ruleAlpha": {
        "tag": "NAME HONORIFIC",
        "jpLabel": "敬称「〜さん」",
        "lhs": "田中",
        "particle": "さん",
        "rhs": "は会社員です",
        "examples": "わたしはランです (Không nói ランさんです)"
      },
      "ruleBeta": {
        "tag": "NATIONALITY & AGE",
        "jpLabel": "国籍「〜人」・年齢「〜歳」",
        "lhs": "ベトナム",
        "particle": "人",
        "rhs": "です",
        "examples": "一歳(いっさい)・八歳(はっさい)・十歳(じゅっさい)・二十歳(はたち)"
      },
      "mnemonic": "さん is a gift you give to others; you never wrap a gift for yourself.",
      "examples": [
        {
          "segments": [
            {
              "text": "私",
              "rt": "わたし"
            },
            {
              "text": "はグエンです。ベトナム"
            },
            {
              "text": "人",
              "rt": "じん"
            },
            {
              "text": "です。"
            }
          ],
          "plainText": "私はグエンです。ベトナム人です。",
          "romaji": "Watashi wa Guen desu. Betonamu-jin desu.",
          "en": "I am Nguyen. I am Vietnamese.",
          "vi": "Tôi là Nguyễn. Tôi là người Việt Nam."
        }
      ],
      "trap": {
        "wrong": "私は田中さんです。",
        "right": "私は田中です。",
        "note": "Never attach さん to your own name when introducing yourself."
      },
      "quiz": [
        {
          "id": "l01-q4",
          "promptBefore": "はじめまして。私はミン（　）。",
          "promptAfter": "",
          "en": "Nice to meet you. I am Minh.",
          "correctKey": "です",
          "options": [
            {
              "key": "です",
              "label": "です",
              "sub": "Own name + です (no さん)"
            },
            {
              "key": "さんです",
              "label": "さんです",
              "sub": "Wrong on own name"
            }
          ],
          "explanation": "Never add さん to your own name."
        }
      ]
    },
    {
      "id": "l01-shitsurei-kara",
      "lesson": 1,
      "title": "〜から来ました (Origin) & 失礼ですが (Polite Cushion)",
      "shortLabel": "〜から来ました",
      "patternFormula": "Country/City + から 来ました / 失礼ですが、〜",
      "summaryEn": "State your hometown or country using 〜から来ました (\"came from ~\") and soften personal questions with 失礼ですが.",
      "summaryVi": "Nói quê hương/quốc gia bằng 〜から来ました (đến từ ~) và mở đầu câu hỏi riêng tư lịch sự bằng 失礼ですが (xin thất lễ nhưng...).",
      "ruleAlpha": {
        "tag": "ORIGIN",
        "jpLabel": "出身「〜から来ました」",
        "lhs": "ベトナム",
        "particle": "から",
        "rhs": "来ました",
        "examples": "ハノイから来ました (Tôi đến từ Hà Nội)"
      },
      "ruleBeta": {
        "tag": "POLITE OPENER",
        "jpLabel": "クッション言葉",
        "lhs": "失礼ですが",
        "particle": "、",
        "rhs": "お名前は？",
        "examples": "失礼ですが、おいくつですか"
      },
      "mnemonic": "から = origin starting point; 来ました = came (past polite of 来ます).",
      "examples": [
        {
          "segments": [
            {
              "text": "はじめまして。ハノイから"
            },
            {
              "text": "来",
              "rt": "き"
            },
            {
              "text": "ました。どうぞよろしくお"
            },
            {
              "text": "願",
              "rt": "ねが"
            },
            {
              "text": "いします。"
            }
          ],
          "plainText": "はじめまして。ハノイから来ました。どうぞよろしくお願いします。",
          "romaji": "Hajimemashite. Hanoi kara kimashita. Douzo yoroshiku onegaishimasu.",
          "en": "Nice to meet you. I came from Hanoi. Pleased to meet you.",
          "vi": "Xin chào lần đầu gặp mặt. Tôi đến từ Hà Nội. Rất mong được giúp đỡ."
        }
      ],
      "trap": {
        "wrong": "ベトナムに来ました。(to say \"I am from Vietnam\")",
        "right": "ベトナムから来ました。",
        "note": "から means \"from\"; に/へ would mean going *to* Vietnam."
      },
      "quiz": [
        {
          "id": "l01-q5",
          "promptBefore": "タイ（　）来ました。",
          "promptAfter": "",
          "en": "I came from Thailand.",
          "correctKey": "から",
          "options": [
            {
              "key": "から",
              "label": "から",
              "sub": "From (origin)"
            },
            {
              "key": "の",
              "label": "の",
              "sub": "Possession"
            }
          ],
          "explanation": "から marks the origin place you came from."
        }
      ]
    }
  ],
  "kanji": [
    {
      "char": "私",
      "lesson": 1,
      "jlpt": "N5",
      "meaning": "I, private",
      "meaningVi": "Tôi, riêng tư (TƯ)",
      "strokes": 7,
      "radical": "禾 (Grain)",
      "onyomi": "シ (shi)",
      "kunyomi": "わたくし / わたし",
      "compounds": [
        {
          "word": "私",
          "reading": "わたし",
          "romaji": "watashi",
          "meaning": "I, me",
          "meaningVi": "Tôi"
        },
        {
          "word": "私立大学",
          "reading": "しりつだいがく",
          "romaji": "shiritsu daigaku",
          "meaning": "private university",
          "meaningVi": "Đại học tư thục"
        }
      ],
      "mnemonic": "Rice stalk (禾) tucked under one’s own elbow (ム) belongs privately to me."
    },
    {
      "char": "人",
      "lesson": 1,
      "jlpt": "N5",
      "meaning": "person",
      "meaningVi": "Người (NHÂN)",
      "strokes": 2,
      "radical": "人 (Person)",
      "onyomi": "ジン・ニン (jin / nin)",
      "kunyomi": "ひと",
      "compounds": [
        {
          "word": "日本人",
          "reading": "にほんじん",
          "romaji": "nihonjin",
          "meaning": "Japanese person",
          "meaningVi": "Người Nhật"
        },
        {
          "word": "一人",
          "reading": "ひとり",
          "romaji": "hitori",
          "meaning": "one person",
          "meaningVi": "Một người"
        }
      ],
      "mnemonic": "Two legs walking upright in stride."
    },
    {
      "char": "先",
      "lesson": 1,
      "jlpt": "N5",
      "meaning": "ahead, previous",
      "meaningVi": "Trước, tiên (TIÊN)",
      "strokes": 6,
      "radical": "儿 (Legs)",
      "onyomi": "セン (sen)",
      "kunyomi": "さき",
      "compounds": [
        {
          "word": "先生",
          "reading": "せんせい",
          "romaji": "sensei",
          "meaning": "teacher",
          "meaningVi": "Giáo viên"
        },
        {
          "word": "先週",
          "reading": "せんしゅう",
          "romaji": "senshuu",
          "meaning": "last week",
          "meaningVi": "Tuần trước"
        }
      ],
      "mnemonic": "Legs (儿) stepping ahead on a path."
    },
    {
      "char": "生",
      "lesson": 1,
      "jlpt": "N5",
      "meaning": "life, birth, student",
      "meaningVi": "Sinh sống, học sinh (SINH)",
      "strokes": 5,
      "radical": "生 (Life)",
      "onyomi": "セイ・ショウ (sei / shou)",
      "kunyomi": "い(きる)・う(まれる)",
      "compounds": [
        {
          "word": "学生",
          "reading": "がくせい",
          "romaji": "gakusei",
          "meaning": "student",
          "meaningVi": "Sinh viên"
        },
        {
          "word": "先生",
          "reading": "せんせい",
          "romaji": "sensei",
          "meaning": "teacher",
          "meaningVi": "Thầy cô"
        }
      ],
      "mnemonic": "A young sprout emerging upward from fertile soil."
    },
    {
      "char": "学",
      "lesson": 1,
      "jlpt": "N5",
      "meaning": "study, learning",
      "meaningVi": "Học tập (HỌC)",
      "strokes": 8,
      "radical": "子 (Child)",
      "onyomi": "ガク (gaku)",
      "kunyomi": "まな(ぶ)",
      "compounds": [
        {
          "word": "大学",
          "reading": "だいがく",
          "romaji": "daigaku",
          "meaning": "university",
          "meaningVi": "Đại học"
        },
        {
          "word": "学生",
          "reading": "がくせい",
          "romaji": "gakusei",
          "meaning": "student",
          "meaningVi": "Sinh viên"
        }
      ],
      "mnemonic": "A child (子) studying under a bright school roof."
    },
    {
      "char": "日",
      "lesson": 1,
      "jlpt": "N5",
      "meaning": "day, sun, Japan",
      "meaningVi": "Ngày, mặt trời, Nhật Bản (NHẬT)",
      "strokes": 4,
      "radical": "日 (Sun)",
      "onyomi": "ニチ・ジツ (nichi / jitsu)",
      "kunyomi": "ひ・か",
      "compounds": [
        {
          "word": "日本",
          "reading": "にほん",
          "romaji": "Nihon",
          "meaning": "Japan",
          "meaningVi": "Nhật Bản"
        },
        {
          "word": "日本語",
          "reading": "にほんご",
          "romaji": "Nihongo",
          "meaning": "Japanese language",
          "meaningVi": "Tiếng Nhật"
        }
      ],
      "mnemonic": "A bright window framing the rising sun."
    },
    {
      "char": "歳",
      "lesson": 1,
      "jlpt": "N5",
      "meaning": "years old (age counter)",
      "meaningVi": "Tuổi (TUẾ)",
      "strokes": 13,
      "radical": "止 (Stop)",
      "onyomi": "サイ・セイ (sai / sei)",
      "kunyomi": "とし",
      "compounds": [
        {
          "word": "二十歳",
          "reading": "はたち",
          "romaji": "hatachi",
          "meaning": "20 years old",
          "meaningVi": "20 tuổi"
        },
        {
          "word": "何歳",
          "reading": "なんさい",
          "romaji": "nansai",
          "meaning": "how old",
          "meaningVi": "Mấy tuổi"
        }
      ],
      "mnemonic": "Steps (止) marching past the year’s harvest (戊/小) count your age in years.",
      "tier": "deep"
    },
    {
      "char": "友",
      "lesson": 1,
      "jlpt": "N5",
      "meaning": "friend",
      "meaningVi": "Bạn bè (HỮU)",
      "strokes": 4,
      "radical": "又 (Again)",
      "onyomi": "ユウ (yuu)",
      "kunyomi": "とも",
      "compounds": [
        {
          "word": "友達",
          "reading": "ともだち",
          "romaji": "tomodachi",
          "meaning": "friend",
          "meaningVi": "Bạn bè"
        },
        {
          "word": "親友",
          "reading": "しんゆう",
          "romaji": "shinyuu",
          "meaning": "close friend",
          "meaningVi": "Bạn thân"
        }
      ],
      "mnemonic": "Two hands (ナ and 又) reaching out again to greet a friend.",
      "tier": "deep"
    },
    {
      "char": "中",
      "lesson": 1,
      "jlpt": "N5",
      "meaning": "inside, middle, China",
      "meaningVi": "Bên trong, giữa, Trung Quốc (TRUNG)",
      "strokes": 4,
      "radical": "丨 (Line)",
      "onyomi": "チュウ (chuu)",
      "kunyomi": "なか",
      "compounds": [
        {
          "word": "中国",
          "reading": "ちゅうごく",
          "romaji": "Chuugoku",
          "meaning": "China",
          "meaningVi": "Trung Quốc"
        },
        {
          "word": "田中",
          "reading": "たなか",
          "romaji": "Tanaka",
          "meaning": "Tanaka (surname)",
          "meaningVi": "Họ Tanaka"
        }
      ],
      "mnemonic": "A vertical line piercing right through the middle of a square box.",
      "tier": "deep"
    }
  ],
  "listening": [
    {
      "id": "l01-listen-1",
      "lesson": 1,
      "title": "First Day at Tokyo Seminar",
      "speaker": "Lan",
      "plain": "はじめまして。ランです。ベトナムから来ました。どうぞよろしくお願いします。",
      "romaji": "Hajimemashite. Ran desu. Betonamu kara kimashita. Douzo yoroshiku onegaishimasu.",
      "en": "Nice to meet you. I am Lan. I came from Vietnam. Pleased to meet you.",
      "vi": "Xin chào lần đầu gặp mặt. Tôi là Lan. Tôi đến từ Việt Nam. Rất mong được giúp đỡ.",
      "tokens": [
        {
          "surface": "はじめまして",
          "reading": "hajimemashite",
          "pos": "Greeting",
          "gloss": "Nice to meet you"
        },
        {
          "surface": "ラン",
          "reading": "Ran",
          "pos": "Name",
          "gloss": "Lan"
        },
        {
          "surface": "です",
          "reading": "desu",
          "pos": "Copula",
          "gloss": "am / is"
        },
        {
          "surface": "ベトナム",
          "reading": "Betonamu",
          "pos": "Noun",
          "gloss": "Vietnam"
        },
        {
          "surface": "から",
          "reading": "kara",
          "pos": "Particle",
          "gloss": "from",
          "particle": true
        },
        {
          "surface": "来ました",
          "reading": "きました",
          "pos": "Verb",
          "gloss": "came"
        }
      ],
      "comprehension": {
        "question": "Where did Lan come from?",
        "options": [
          {
            "id": "vn",
            "label": "ベトナム (Vietnam)"
          },
          {
            "id": "jp",
            "label": "日本 (Japan)"
          }
        ],
        "correctId": "vn"
      },
      "pitchMoras": [
        "は・じ・め・ま・し・て",
        "ベ・ト・ナ・ム"
      ]
    },
    {
      "id": "l01-listen-2",
      "lesson": 1,
      "title": "Asking Profession",
      "speaker": "Ken",
      "plain": "すみません、お名前は。—ミンです。桜大学の学生です。",
      "romaji": "Sumimasen, onamae wa. — Min desu. Sakura Daigaku no gakusei desu.",
      "en": "Excuse me, may I have your name? — I am Minh. I am a student at Sakura University.",
      "vi": "Xin lỗi, tên bạn là gì? — Tôi là Minh. Tôi là sinh viên Đại học Sakura.",
      "tokens": [
        {
          "surface": "お名前",
          "reading": "おなまえ",
          "pos": "Noun",
          "gloss": "Name (polite)"
        },
        {
          "surface": "は",
          "reading": "wa",
          "pos": "Particle",
          "gloss": "Topic",
          "particle": true
        },
        {
          "surface": "桜大学",
          "reading": "さくらだいがく",
          "pos": "Noun",
          "gloss": "Sakura Univ."
        },
        {
          "surface": "の",
          "reading": "no",
          "pos": "Particle",
          "gloss": "Affiliation",
          "particle": true
        },
        {
          "surface": "学生",
          "reading": "がくせい",
          "pos": "Noun",
          "gloss": "Student"
        }
      ],
      "comprehension": {
        "question": "What is Minh’s occupation?",
        "options": [
          {
            "id": "stu",
            "label": "学生 (University student)"
          },
          {
            "id": "doc",
            "label": "医者 (Doctor)"
          }
        ],
        "correctId": "stu"
      },
      "pitchMoras": [
        "お・な・ま・え",
        "が・く・せ・い"
      ]
    },
    {
      "id": "l01-listen-3",
      "lesson": 1,
      "title": "Introducing a Colleague (Minna Kaiwa)",
      "speaker": "Satou & Miller",
      "plain": "こちらはマイク・ミラーさんです。—はじめまして。IMCの社員です。アメリカから来ました。",
      "romaji": "Kochira wa Maiku Miraa-san desu. — Hajimemashite. IMC no shain desu. Amerika kara kimashita.",
      "en": "This is Mr. Mike Miller. — Nice to meet you. I am an employee of IMC. I came from America.",
      "vi": "Đây là anh Mike Miller. — Rất vui được làm quen. Tôi là nhân viên của IMC. Tôi đến từ Mỹ.",
      "tokens": [
        {
          "surface": "こちら",
          "reading": "kochira",
          "pos": "Pronoun",
          "gloss": "This person (polite)"
        },
        {
          "surface": "は",
          "reading": "wa",
          "pos": "Particle",
          "gloss": "Topic",
          "particle": true
        },
        {
          "surface": "IMC",
          "reading": "IMC",
          "pos": "Noun",
          "gloss": "IMC Corp."
        },
        {
          "surface": "の",
          "reading": "no",
          "pos": "Particle",
          "gloss": "Affiliation",
          "particle": true
        },
        {
          "surface": "社員",
          "reading": "しゃいん",
          "pos": "Noun",
          "gloss": "Employee"
        },
        {
          "surface": "アメリカから",
          "reading": "アメリカから",
          "pos": "Origin",
          "gloss": "from America"
        }
      ],
      "comprehension": {
        "question": "Which company does Mike Miller work for?",
        "options": [
          {
            "id": "imc",
            "label": "IMC (IMCの社員)"
          },
          {
            "id": "sakura",
            "label": "桜大学 (Sakura University)"
          }
        ],
        "correctId": "imc"
      },
      "pitchMoras": [
        "こ・ち・ら・は",
        "しゃ・い・ん"
      ]
    },
    {
      "id": "l01-listen-4",
      "lesson": 1,
      "title": "Asking Age Politely",
      "speaker": "Reception & Teresa",
      "plain": "失礼ですが、おいくつですか。—二十六歳です。山田さんもエンジニアですか。—いいえ、私は研究者です。",
      "romaji": "Shitsurei desu ga, oikutsu desu ka. — Nijuurokusai desu. Yamada-san mo enjinia desu ka. — Iie, watashi wa kenkyuusha desu.",
      "en": "Excuse me, how old are you? — I am 26. Is Yamada an engineer too? — No, I am a researcher.",
      "vi": "Xin thất lễ, bạn bao nhiêu tuổi? — Tôi 26 tuổi. Anh Yamada cũng là kỹ sư ạ? — Không, tôi là nhà nghiên cứu.",
      "tokens": [
        {
          "surface": "失礼ですが",
          "reading": "しつれいですが",
          "pos": "Expression",
          "gloss": "Excuse me, but"
        },
        {
          "surface": "おいくつ",
          "reading": "oikutsu",
          "pos": "Question",
          "gloss": "How old (polite)"
        },
        {
          "surface": "二十六歳",
          "reading": "にじゅうろくさい",
          "pos": "Age",
          "gloss": "26 years old"
        },
        {
          "surface": "も",
          "reading": "mo",
          "pos": "Particle",
          "gloss": "also",
          "particle": true
        },
        {
          "surface": "研究者",
          "reading": "けんきゅうしゃ",
          "pos": "Noun",
          "gloss": "Researcher"
        }
      ],
      "comprehension": {
        "question": "What is Yamada’s occupation?",
        "options": [
          {
            "id": "res",
            "label": "研究者 (Researcher)"
          },
          {
            "id": "eng",
            "label": "エンジニア (Engineer)"
          }
        ],
        "correctId": "res"
      },
      "pitchMoras": [
        "お・い・く・つ",
        "け・ん・きゅう・しゃ"
      ]
    }
  ],
  "reading": {
    "lesson": 1,
    "title": "新しいクラスメート",
    "titleEn": "New Classmates",
    "titleVi": "Những người bạn cùng lớp mới",
    "textType": "narrative",
    "sentences": [
      {
        "segments": [
          {
            "text": "はじめまして。"
          },
          {
            "text": "私",
            "rt": "わたし"
          },
          {
            "text": "はナムです。"
          }
        ],
        "plain": "はじめまして。私はナムです。",
        "romaji": "Hajimemashite. Watashi wa Namu desu.",
        "en": "Nice to meet you. I am Nam.",
        "vi": "Xin chào. Tôi là Nam."
      },
      {
        "segments": [
          {
            "text": "ベトナムから"
          },
          {
            "text": "来",
            "rt": "き"
          },
          {
            "text": "ました。"
          },
          {
            "text": "二十四歳",
            "rt": "にじゅうよんさい"
          },
          {
            "text": "です。"
          }
        ],
        "plain": "ベトナムから来ました。二十四歳です。",
        "romaji": "Betonamu kara kimashita. Nijuuyonsai desu.",
        "en": "I came from Vietnam. I am 24 years old.",
        "vi": "Tôi đến từ Việt Nam. Tôi 24 tuổi."
      },
      {
        "segments": [
          {
            "text": "私",
            "rt": "わたし"
          },
          {
            "text": "はパワー"
          },
          {
            "text": "電気",
            "rt": "でんき"
          },
          {
            "text": "のエンジニアです。"
          }
        ],
        "plain": "私はパワー電気のエンジニアです。",
        "romaji": "Watashi wa Pawaa Denki no enjinia desu.",
        "en": "I am an engineer at Power Electric.",
        "vi": "Tôi là kỹ sư của công ty Điện lực Power."
      },
      {
        "segments": [
          {
            "text": "田中",
            "rt": "たなか"
          },
          {
            "text": "さんは"
          },
          {
            "text": "日本語",
            "rt": "にほんご"
          },
          {
            "text": "の"
          },
          {
            "text": "先生",
            "rt": "せんせい"
          },
          {
            "text": "です。"
          },
          {
            "text": "佐藤",
            "rt": "さとう"
          },
          {
            "text": "さんも"
          },
          {
            "text": "先生",
            "rt": "せんせい"
          },
          {
            "text": "です。"
          }
        ],
        "plain": "田中さんは日本語の先生です。佐藤さんも先生です。",
        "romaji": "Tanaka-san wa Nihongo no sensei desu. Satou-san mo sensei desu.",
        "en": "Mr. Tanaka is a Japanese teacher. Ms. Sato is also a teacher.",
        "vi": "Thầy Tanaka là giáo viên tiếng Nhật. Cô Sato cũng là giáo viên."
      },
      {
        "segments": [
          {
            "text": "リーさんは"
          },
          {
            "text": "会社員",
            "rt": "かいしゃいん"
          },
          {
            "text": "じゃありません。"
          },
          {
            "text": "桜大学",
            "rt": "さくらだいがく"
          },
          {
            "text": "の"
          },
          {
            "text": "留学生",
            "rt": "りゅうがくせい"
          },
          {
            "text": "です。"
          }
        ],
        "plain": "リーさんは会社員じゃありません。桜大学の留学生です。",
        "romaji": "Rii-san wa kaishain ja arimasen. Sakura Daigaku no ryuugakusei desu.",
        "en": "Lee is not a company employee. He is an international student at Sakura University.",
        "vi": "Bạn Lee không phải nhân viên công ty. Bạn ấy là du học sinh Đại học Sakura."
      },
      {
        "segments": [
          {
            "text": "どうぞよろしくお"
          },
          {
            "text": "願",
            "rt": "ねが"
          },
          {
            "text": "いします。"
          }
        ],
        "plain": "どうぞよろしくお願いします。",
        "romaji": "Douzo yoroshiku onegaishimasu.",
        "en": "Please treat me kindly (Nice to meet everyone).",
        "vi": "Rất mong được mọi người giúp đỡ."
      }
    ],
    "question": {
      "prompt": "What is Ms. Sato’s job, and what is Lee’s role?",
      "options": [
        {
          "id": "teacher",
          "label": "佐藤さんは先生、リーさんは留学生です"
        },
        {
          "id": "engineer",
          "label": "佐藤さんはエンジニア、リーさんは会社員です"
        }
      ],
      "correctId": "teacher",
      "explanation": "佐藤さんも先生です (Ms. Sato is also a teacher) and リーさんは桜大学の留学生です.",
      "questionType": "detail"
    },
    "questions": [
      {
        "id": "q2",
        "prompt": "Where is Nam from, and how old is he?",
        "promptVi": "Nam đến từ đâu và năm nay bao nhiêu tuổi?",
        "options": [
          {
            "id": "vn24",
            "label": "ベトナムから来ました・二十四歳 (Vietnam, 24 years old)"
          },
          {
            "id": "jp24",
            "label": "日本から来ました・二十四歳 (Japan, 24 years old)"
          },
          {
            "id": "vn20",
            "label": "ベトナムから来ました・二十歳 (Vietnam, 20 years old)"
          }
        ],
        "correctId": "vn24",
        "explanation": "Sentence 2 states: ベトナムから来ました。二十四歳です。",
        "explanationVi": "Câu 2 cho biết: ベトナムから来ました。二十四歳です (Đến từ Việt Nam, 24 tuổi).",
        "questionType": "detail"
      },
      {
        "id": "q3",
        "prompt": "Which company does Nam work for as an engineer?",
        "promptVi": "Nam là kỹ sư của công ty nào?",
        "options": [
          {
            "id": "sakura",
            "label": "桜大学 (Sakura University)"
          },
          {
            "id": "power",
            "label": "パワー電気 (Power Electric)"
          },
          {
            "id": "imc",
            "label": "IMC (IMC Corp.)"
          }
        ],
        "correctId": "power",
        "explanation": "Sentence 3 says: 私はパワー電気のエンジニアです。",
        "explanationVi": "Câu 3 nêu rõ: 私はパワー電気のエンジニアです (Tôi là kỹ sư của công ty Điện lực Power).",
        "questionType": "detail"
      },
      {
        "id": "q4",
        "prompt": "Which statement is TRUE according to the passage?",
        "promptVi": "Nhận định nào ĐÚNG theo nội dung bài đọc?",
        "options": [
          {
            "id": "lee_student",
            "label": "リーさんは会社員ではなく、留学生です (Lee is an international student, not an employee)"
          },
          {
            "id": "tanaka_eng",
            "label": "田中さんはパワー電気のエンジニアです (Tanaka is an engineer at Power Electric)"
          },
          {
            "id": "sato_student",
            "label": "佐藤さんは桜大学の学生です (Sato is a student at Sakura University)"
          }
        ],
        "correctId": "lee_student",
        "explanation": "Sentence 5 clarifies: リーさんは会社員じゃありません。桜大学の留学生です。",
        "explanationVi": "Câu 5 viết: リーさんは会社員じゃありません。桜大学の留学生です (Lee không phải nhân viên công ty mà là du học sinh ĐH Sakura).",
        "questionType": "detail"
      }
    ]
  },
  "extraReadings": [
    {
      "lesson": 1,
      "title": "社員食堂のランチ会話",
      "titleEn": "Lunchtime Introduction at the Cafeteria",
      "titleVi": "Làm quen giờ ăn trưa ở nhà ăn công ty",
      "tier": "deep",
      "textType": "dialogue",
      "sentences": [
        {
          "segments": [
            {
              "text": "すみません。そちらはパワー"
            },
            {
              "text": "電気",
              "rt": "でんき"
            },
            {
              "text": "のミラーさんですか。"
            }
          ],
          "plain": "すみません。そちらはパワー電気のミラーさんですか。",
          "romaji": "Sumimasen. Sochira wa Pawaa Denki no Miraa-san desu ka.",
          "en": "Excuse me, are you Mr. Miller from Power Electric?",
          "vi": "Xin lỗi, anh có phải anh Miller ở công ty Điện lực Power không ạ?"
        },
        {
          "segments": [
            {
              "text": "いいえ、"
            },
            {
              "text": "私",
              "rt": "わたし"
            },
            {
              "text": "はミラーじゃありません。IMCのサントスです。"
            }
          ],
          "plain": "いいえ、私はミラーじゃありません。IMCのサントスです。",
          "romaji": "Iie, watashi wa Miraa ja arimasen. IMC no Santosu desu.",
          "en": "No, I’m not Miller. I’m Santos from IMC.",
          "vi": "Không, tôi không phải Miller. Tôi là Santos của công ty IMC."
        },
        {
          "segments": [
            {
              "text": "あ、"
            },
            {
              "text": "失礼",
              "rt": "しつれい"
            },
            {
              "text": "しました。"
            },
            {
              "text": "私",
              "rt": "わたし"
            },
            {
              "text": "は"
            },
            {
              "text": "山本",
              "rt": "やまもと"
            },
            {
              "text": "です。さくら"
            },
            {
              "text": "銀行",
              "rt": "ぎんこう"
            },
            {
              "text": "の"
            },
            {
              "text": "銀行員",
              "rt": "ぎんこういん"
            },
            {
              "text": "です。"
            }
          ],
          "plain": "あ、失礼しました。私は山本です。さくら銀行の銀行員です。",
          "romaji": "A, shitsurei shimashita. Watashi wa Yamamoto desu. Sakura Ginkou no ginkouin desu.",
          "en": "Oh, excuse me! I am Yamamoto. I’m a bank clerk at Sakura Bank.",
          "vi": "À, xin thất lễ! Tôi là Yamamoto. Tôi là nhân viên ngân hàng của Ngân hàng Sakura."
        },
        {
          "segments": [
            {
              "text": "はじめまして、"
            },
            {
              "text": "山本",
              "rt": "やまもと"
            },
            {
              "text": "さん。サントスさんはブラジルから"
            },
            {
              "text": "来",
              "rt": "き"
            },
            {
              "text": "ましたか。"
            }
          ],
          "plain": "はじめまして、山本さん。サントスさんはブラジルから来ましたか。",
          "romaji": "Hajimemashite, Yamamoto-san. Santosu-san wa Burajiru kara kimashita ka.",
          "en": "Nice to meet you, Yamamoto-san. Did Santos-san come from Brazil?",
          "vi": "Rất vui được làm quen với chị Yamamoto. Anh Santos đến từ Brazil phải không ạ?"
        },
        {
          "segments": [
            {
              "text": "はい、そうです。どうぞよろしくお"
            },
            {
              "text": "願",
              "rt": "ねが"
            },
            {
              "text": "いします。"
            }
          ],
          "plain": "はい、そうです。どうぞよろしくお願いします。",
          "romaji": "Hai, sou desu. Douzo yoroshiku onegaishimasu.",
          "en": "Yes, that’s right. Please treat me kindly.",
          "vi": "Vâng, đúng vậy. Rất mong được giúp đỡ."
        },
        {
          "segments": [
            {
              "text": "こちらこそ。"
            },
            {
              "text": "隣",
              "rt": "となり"
            },
            {
              "text": "のトムさんもIMCの"
            },
            {
              "text": "社員",
              "rt": "しゃいん"
            },
            {
              "text": "ですか。—いいえ、トムさんは"
            },
            {
              "text": "学生",
              "rt": "がくせい"
            },
            {
              "text": "です。"
            }
          ],
          "plain": "こちらこそ。隣のトムさんもIMCの社員ですか。—いいえ、トムさんは学生です。",
          "romaji": "Kochirakoso. Tonari no Tomu-san mo IMC no shain desu ka. — Iie, Tomu-san wa gakusei desu.",
          "en": "Likewise. Is Tom next to you also an IMC employee? — No, Tom is a student.",
          "vi": "Chính tôi mới phải ạ. Bạn Tom ngồi cạnh anh cũng là nhân viên IMC ạ? — Không, Tom là sinh viên."
        }
      ],
      "question": {
        "prompt": "Who did Yamamoto-san actually meet at the cafeteria?",
        "promptVi": "Chị Yamamoto thực tế đã gặp ai tại nhà ăn công ty?",
        "options": [
          {
            "id": "santos_imc",
            "label": "IMCのサントスさん (Santos from IMC)"
          },
          {
            "id": "miller_power",
            "label": "パワー電気のミラーさん (Miller from Power Electric)"
          },
          {
            "id": "tom_sakura",
            "label": "さくら銀行のトムさん (Tom from Sakura Bank)"
          }
        ],
        "correctId": "santos_imc",
        "explanation": "Santos clarifies: 私はミラーじゃありません。IMCのサントスです。",
        "explanationVi": "Anh ấy đính chính: Tôi không phải Miller, tôi là Santos của công ty IMC.",
        "tier": "deep",
        "questionType": "main-idea"
      },
      "questions": [
        {
          "id": "p2_q1",
          "prompt": "Who did Yamamoto-san actually meet at the cafeteria?",
          "promptVi": "Chị Yamamoto thực tế đã gặp ai tại nhà ăn công ty?",
          "options": [
            {
              "id": "santos_imc",
              "label": "IMCのサントスさん (Santos from IMC)"
            },
            {
              "id": "miller_power",
              "label": "パワー電気のミラーさん (Miller from Power Electric)"
            },
            {
              "id": "tom_sakura",
              "label": "さくら銀行のトムさん (Tom from Sakura Bank)"
            }
          ],
          "correctId": "santos_imc",
          "explanation": "Santos clarifies: 私はミラーじゃありません。IMCのサントスです。",
          "explanationVi": "Anh ấy đính chính: Tôi không phải Miller, tôi là Santos của công ty IMC.",
          "tier": "deep",
          "questionType": "main-idea"
        },
        {
          "id": "p2_q2",
          "prompt": "Which statement is TRUE about Tom?",
          "promptVi": "Nhận định nào ĐÚNG về bạn Tom?",
          "options": [
            {
              "id": "tom_student",
              "label": "トムさんは社員ではなく、学生です (Tom is a student, not an IMC employee)"
            },
            {
              "id": "tom_brazil",
              "label": "トムさんはさくら銀行の社員です (Tom works at Sakura Bank)"
            },
            {
              "id": "tom_teacher",
              "label": "トムさんは日本語の先生です (Tom is a Japanese teacher)"
            }
          ],
          "correctId": "tom_student",
          "explanation": "The final line answers: いいえ、トムさんは学生です。",
          "explanationVi": "Câu cuối trả lời rõ: Không (không phải nhân viên IMC)",
          "tier": "deep",
          "questionType": "inference"
        }
      ]
    }
  ],
  "exercises": {
    "challenges": [
      {
        "id": "l01-ex-1",
        "code": "LESSON 01 · DRILL 1.1",
        "category": "TOPIC & COPULA",
        "venue": "Orientation Hall",
        "promptTitle": "Introduce yourself as a student.",
        "promptDesc": "Assemble Topic + は + Noun + です.",
        "slots": [
          {
            "role": "Topic",
            "expectedWord": "私は",
            "accent": "primary"
          },
          {
            "role": "Role",
            "expectedWord": "学生",
            "accent": "secondary"
          },
          {
            "role": "Copula",
            "expectedWord": "です",
            "accent": "neutral"
          }
        ],
        "tiles": [
          {
            "id": "l01-ex-1-t1",
            "word": "私は",
            "kana": "わたしは",
            "role": "Topic",
            "accent": "primary"
          },
          {
            "id": "l01-ex-1-t2",
            "word": "学生",
            "kana": "がくせい",
            "role": "Role",
            "accent": "secondary"
          },
          {
            "id": "l01-ex-1-t3",
            "word": "です",
            "kana": "です",
            "role": "Copula",
            "accent": "neutral"
          },
          {
            "id": "l01-ex-1-t4",
            "word": "私の",
            "kana": "わたしの",
            "role": "Distractor"
          }
        ],
        "literalTranslation": "As-for-me, student am.",
        "fullJapanese": "私は学生です。",
        "pitchMoras": [
          "わ・た・し・は",
          "が・く・せ・い・で・す"
        ]
      },
      {
        "id": "l01-ex-2",
        "code": "LESSON 01 · DRILL 1.2",
        "category": "AFFILIATION",
        "venue": "Company Reception",
        "promptTitle": "Say Ms. Sato is a teacher at Sakura University.",
        "promptDesc": "Use の to connect organization and occupation.",
        "slots": [
          {
            "role": "Topic",
            "expectedWord": "佐藤さんは",
            "accent": "primary"
          },
          {
            "role": "Affiliation",
            "expectedWord": "桜大学の",
            "accent": "secondary"
          },
          {
            "role": "Role",
            "expectedWord": "先生です",
            "accent": "neutral"
          }
        ],
        "tiles": [
          {
            "id": "l01-ex-2-t3",
            "word": "先生です",
            "kana": "せんせいです",
            "role": "Role",
            "accent": "neutral"
          },
          {
            "id": "l01-ex-2-t4",
            "word": "桜大学は",
            "kana": "さくらだいがくは",
            "role": "Distractor"
          },
          {
            "id": "l01-ex-2-t2",
            "word": "桜大学の",
            "kana": "さくらだいがくの",
            "role": "Affiliation",
            "accent": "secondary"
          },
          {
            "id": "l01-ex-2-t1",
            "word": "佐藤さんは",
            "kana": "さとうさんは",
            "role": "Topic",
            "accent": "primary"
          }
        ],
        "literalTranslation": "As-for-Sato, Sakura-University’s teacher is.",
        "fullJapanese": "佐藤さんは桜大学の先生です。",
        "pitchMoras": [
          "さ・と・う・さ・ん・は",
          "せ・ん・せ・い"
        ]
      },
      {
        "id": "l01-ex-3",
        "code": "LESSON 01 · DRILL 1.3",
        "category": "NEGATIVE & ALSO",
        "venue": "Seminar Break",
        "promptTitle": "Ask politely who that person is.",
        "promptDesc": "Pair the polite pronoun あの方 with どなた.",
        "slots": [
          {
            "role": "Polite Topic",
            "expectedWord": "あの方は",
            "accent": "primary"
          },
          {
            "role": "Question",
            "expectedWord": "どなた",
            "accent": "secondary"
          },
          {
            "role": "Polite Q",
            "expectedWord": "ですか",
            "accent": "neutral"
          }
        ],
        "tiles": [
          {
            "id": "l01-ex-3-t1",
            "word": "あの方は",
            "kana": "あのかたは",
            "role": "Polite Topic",
            "accent": "primary"
          },
          {
            "id": "l01-ex-3-t3",
            "word": "ですか",
            "kana": "ですか",
            "role": "Polite Q",
            "accent": "neutral"
          },
          {
            "id": "l01-ex-3-t4",
            "word": "だれ",
            "kana": "だれ",
            "role": "Distractor"
          },
          {
            "id": "l01-ex-3-t2",
            "word": "どなた",
            "kana": "どなた",
            "role": "Question",
            "accent": "secondary"
          }
        ],
        "literalTranslation": "As-for-that-honorable-person, who is?",
        "fullJapanese": "あの方はどなたですか。",
        "pitchMoras": [
          "あ・の・か・た・は",
          "ど・な・た"
        ]
      },
      {
        "id": "l01-ex-4",
        "code": "LESSON 01 · DRILL 1.4",
        "category": "ORIGIN & JOB",
        "venue": "Global Meet-up",
        "promptTitle": "Say: \"Mr. Santos came from Brazil.\"",
        "promptDesc": "Combine topic + は + country + から + 来ました.",
        "slots": [
          {
            "role": "Topic",
            "expectedWord": "サントスさんは",
            "accent": "primary"
          },
          {
            "role": "Origin",
            "expectedWord": "ブラジルから",
            "accent": "secondary"
          },
          {
            "role": "Verb",
            "expectedWord": "来ました",
            "accent": "neutral"
          }
        ],
        "tiles": [
          {
            "id": "l01-ex-4-t2",
            "word": "ブラジルから",
            "kana": "ブラジルから",
            "role": "Origin",
            "accent": "secondary"
          },
          {
            "id": "l01-ex-4-t4",
            "word": "ブラジルの",
            "kana": "ブラジルの",
            "role": "Distractor"
          },
          {
            "id": "l01-ex-4-t1",
            "word": "サントスさんは",
            "kana": "サントスさんは",
            "role": "Topic",
            "accent": "primary"
          },
          {
            "id": "l01-ex-4-t3",
            "word": "来ました",
            "kana": "きました",
            "role": "Verb",
            "accent": "neutral"
          }
        ],
        "literalTranslation": "As-for-Santos, from-Brazil came.",
        "fullJapanese": "サントスさんはブラジルから来ました。",
        "pitchMoras": [
          "サ・ン・ト・ス・さ・ん",
          "き・ま・し・た"
        ],
        "tier": "deep"
      },
      {
        "id": "l01-ex-5",
        "code": "LESSON 01 · DRILL 1.5",
        "category": "NEGATION & ALSO",
        "venue": "Hospital Lobby",
        "promptTitle": "Say: \"Ms. Yamada is not a doctor either.\"",
        "promptDesc": "Replace は with も before 医者じゃありません.",
        "slots": [
          {
            "role": "Also Topic",
            "expectedWord": "山田さんも",
            "accent": "primary"
          },
          {
            "role": "Noun",
            "expectedWord": "医者",
            "accent": "secondary"
          },
          {
            "role": "Negative",
            "expectedWord": "じゃありません",
            "accent": "neutral"
          }
        ],
        "tiles": [
          {
            "id": "l01-ex-5-t1",
            "word": "山田さんも",
            "kana": "やまださんも",
            "role": "Also Topic",
            "accent": "primary"
          },
          {
            "id": "l01-ex-5-t2",
            "word": "医者",
            "kana": "いしゃ",
            "role": "Noun",
            "accent": "secondary"
          },
          {
            "id": "l01-ex-5-t3",
            "word": "じゃありません",
            "kana": "じゃありません",
            "role": "Negative",
            "accent": "neutral"
          },
          {
            "id": "l01-ex-5-t4",
            "word": "山田さんは",
            "kana": "やまださんは",
            "role": "Distractor"
          }
        ],
        "literalTranslation": "Yamada-also, doctor is-not.",
        "fullJapanese": "山田さんも医者じゃありません。",
        "pitchMoras": [
          "や・ま・だ・さ・ん・も",
          "じゃ・あ・り・ま・せ・ん"
        ],
        "tier": "deep"
      }
    ],
    "drills": [
      {
        "id": "l01-d1",
        "prompt": "ミラーさんは会社員（　）。",
        "en": "Mr. Miller is not a company employee.",
        "options": [
          "です",
          "じゃありません",
          "ですか",
          "もです"
        ],
        "correctIdx": 1,
        "explanation": "Use じゃありません to negate a nominal sentence politely.",
        "skillTag": "grammar"
      },
      {
        "id": "l01-d2",
        "prompt": "リーさんはエンジニアです。ワットさん（　）エンジニアです。",
        "en": "Mr. Lee is an engineer. Mr. Watt is also an engineer.",
        "options": [
          "は",
          "の",
          "も",
          "か"
        ],
        "correctIdx": 2,
        "explanation": "も means \"also\" and replaces は.",
        "skillTag": "grammar"
      },
      {
        "id": "l01-d3",
        "prompt": "あの方（　）どなたですか。",
        "en": "Who is that person (polite)?",
        "options": [
          "は",
          "の",
          "を",
          "で"
        ],
        "correctIdx": 0,
        "explanation": "は marks the topic \"that person\".",
        "skillTag": "grammar"
      },
      {
        "id": "l01-d4",
        "prompt": "サントスさんはブラジルエア（　）社員です。",
        "en": "Mr. Santos is an employee of Brazil Air.",
        "options": [
          "は",
          "も",
          "の",
          "から"
        ],
        "correctIdx": 2,
        "explanation": "の connects a company name to 社員 (employee).",
        "skillTag": "grammar"
      },
      {
        "id": "l01-d5",
        "prompt": "失礼ですが、お（　）ですか。—二十三歳です。",
        "en": "Excuse me, how old are you? — I am 23.",
        "options": [
          "なまえ",
          "いくつ",
          "だれ",
          "どなた"
        ],
        "correctIdx": 1,
        "explanation": "おいくつですか politely asks someone’s age.",
        "skillTag": "grammar"
      },
      {
        "id": "l01-d6",
        "prompt": "はじめまして。ベトナム（　）来ました。",
        "en": "Nice to meet you. I came from Vietnam.",
        "options": [
          "の",
          "は",
          "から",
          "も"
        ],
        "correctIdx": 2,
        "explanation": "から marks the place/country you came from.",
        "skillTag": "grammar"
      },
      {
        "id": "l01-d7",
        "prompt": "私は山本（　）。よろしくお願いします。",
        "en": "I am Yamamoto. Pleased to meet you.",
        "options": [
          "さんです",
          "です",
          "ですか",
          "じゃありません"
        ],
        "correctIdx": 1,
        "explanation": "Never attach さん to your own name.",
        "skillTag": "grammar"
      },
      {
        "id": "l01-d8",
        "prompt": "テレーザちゃんは（　）ですか。—九歳です。",
        "en": "How old is Teresa? — She is nine.",
        "options": [
          "何歳",
          "どなた",
          "お名前",
          "誰"
        ],
        "correctIdx": 0,
        "explanation": "Use 何歳 (なんさい) to ask a child’s age.",
        "skillTag": "grammar"
      },
      {
        "id": "l01-d9",
        "prompt": "山田さんは医者ですか。—いいえ、医者（　）。銀行員です。",
        "en": "Is Yamada a doctor? — No, not a doctor. A bank clerk.",
        "options": [
          "です",
          "じゃありません",
          "もです",
          "ですか"
        ],
        "correctIdx": 1,
        "explanation": "After いいえ, negate with じゃありません.",
        "skillTag": "grammar"
      },
      {
        "id": "l01-d10",
        "prompt": "カルロスさんはアメリカ人ですか。—はい、（　）。",
        "en": "Is Carlos American? — Yes, he is.",
        "options": [
          "そうです",
          "ちがいます",
          "どなたです",
          "じゃありません"
        ],
        "correctIdx": 0,
        "explanation": "はい、そうです means \"Yes, that is right.\"",
        "skillTag": "grammar"
      },
      {
        "id": "l01-d11",
        "prompt": "ミラーさんは日本人（　）。アメリカ人です。",
        "en": "Mr. Miller is not Japanese. He is American.",
        "options": [
          "です",
          "じゃありません",
          "ですか",
          "でした"
        ],
        "correctIdx": 1,
        "explanation": "Use じゃありません to negate a statement about nationality.",
        "tier": "deep",
        "skillTag": "copula"
      },
      {
        "id": "l01-d12",
        "prompt": "田中さんは桜大学（　）先生です。",
        "en": "Mr. Tanaka is a teacher at Sakura University.",
        "options": [
          "は",
          "も",
          "の",
          "から"
        ],
        "correctIdx": 2,
        "explanation": "の links the institution (桜大学) to the role (先生).",
        "tier": "deep",
        "skillTag": "particle"
      },
      {
        "id": "l01-d13",
        "prompt": "こちら（　）パワー電気の社長です。",
        "en": "This is the president of Power Electric (polite).",
        "options": [
          "は",
          "の",
          "に",
          "を"
        ],
        "correctIdx": 0,
        "explanation": "こちら is the polite way to introduce someone; follow with topic marker は.",
        "tier": "deep",
        "skillTag": "register"
      },
      {
        "id": "l01-d14",
        "prompt": "妹は今年（　）です。",
        "en": "My younger sister is 20 years old this year.",
        "options": [
          "にじゅうさい",
          "はたち",
          "にじゅっさい",
          "はたさい"
        ],
        "correctIdx": 1,
        "explanation": "20 years old has the special reading はたち, never にじゅうさい.",
        "tier": "deep",
        "skillTag": "counter"
      },
      {
        "id": "l01-d15",
        "prompt": "あの方（　）どなたですか。—IMCの社長です。",
        "en": "Who is that honorable person? — The president of IMC.",
        "options": [
          "は",
          "が",
          "を",
          "で"
        ],
        "correctIdx": 0,
        "explanation": "は marks あの方 as the topic of the question.",
        "tier": "deep",
        "skillTag": "pronoun"
      }
    ]
  }
};
