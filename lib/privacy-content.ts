export interface PrivacySectionItem {
  id: string;
  number: string;
  titleEn: string;
  titleVi: string;
  paragraphsEn: string[];
  paragraphsVi: string[];
  bulletsEn?: string[];
  bulletsVi?: string[];
}

export const PRIVACY_META = {
  appName: "KOTO (KOTO's Apps)",
  shortBrand: 'KOTO 言登',
  domain: 'https://koto-2ip.pages.dev/',
  privacyUrl: 'https://koto-2ip.pages.dev/privacy',
  contactEmail: 'trung.persie96@gmail.com',
  effectiveDateEn: 'December 9, 2026',
  effectiveDateVi: '09 tháng 12, 2026',
} as const;

export const PRIVACY_SECTIONS: PrivacySectionItem[] = [
  {
    id: 'section-1',
    number: '01',
    titleEn: 'Introduction & Scope',
    titleVi: 'Giới thiệu & Phạm vi áp dụng',
    paragraphsEn: [
      'This Privacy Policy explains how KOTO (KOTO\'s Apps) ("KOTO", "we", "our", or "us") collects, uses, stores, and protects information when you access our Japanese language learning web application at https://koto-2ip.pages.dev/ and associated web domains.',
      'By signing in with Google or using KOTO, you acknowledge the data practices described in this Privacy Policy. If you have any questions about how your data is handled, contact us directly at trung.persie96@gmail.com.',
    ],
    paragraphsVi: [
      'Chính sách bảo mật này giải thích cách KOTO (KOTO\'s Apps) ("KOTO", "chúng tôi") thu thập, sử dụng, lưu trữ và bảo vệ thông tin khi bạn truy cập và sử dụng ứng dụng học tiếng Nhật tại https://koto-2ip.pages.dev/ cùng các tên miền liên quan của ứng dụng.',
      'Khi đăng nhập bằng tài khoản Google hoặc sử dụng KOTO, bạn đồng ý với các quy định xử lý dữ liệu nêu trong tài liệu này. Mọi thắc mắc về dữ liệu cá nhân xin liên hệ trực tiếp qua email trung.persie96@gmail.com.',
    ],
  },
  {
    id: 'section-2',
    number: '02',
    titleEn: 'Information We Collect',
    titleVi: 'Thông tin chúng tôi thu thập',
    paragraphsEn: [
      'We collect only the minimum information required to authenticate your account, synchronize your Japanese study progress across devices, and operate interactive learning tools:',
    ],
    paragraphsVi: [
      'Chúng tôi chỉ thu thập lượng thông tin tối thiểu cần thiết để xác thực tài khoản, đồng bộ tiến độ học tiếng Nhật trên nhiều thiết bị và vận hành các công cụ luyện tập tương tác:',
    ],
    bulletsEn: [
      'Authentication & Account Contact Data (via Firebase Authentication): Depending on the method you choose, we receive your Google profile (email, display name, photo URL, unique UID) or verified Email/Password address. Your email address is stored solely in your private sub-document (/users/{uid}/private/info), never in public workspace lists.',
      'Local-First Anonymous Guest Trial: When using Guest Mode without signing in, your temporary study progress is stored strictly in your browser (localStorage and IndexedDB) with zero cloud writes until you explicitly link a permanent account.',
      'Learning Progress & Study Records: Lesson completion states, JLPT track selection, Spaced Repetition System (SRS) flashcard schedules, mock exam scores, writing practice submissions, and AI Sensei study session logs stored under your user profile.',
      'Browser Preferences & Offline Cache: Interface language (Vietnamese/English), Furigana and Romaji display preferences, audio synthesis cache, and offline lesson snapshots stored locally in your browser (localStorage and IndexedDB).',
      'Optional User-Provided Gemini API Key (BYOK): If you choose to activate AI Sensei or AI writing evaluation features with your own Google Gemini API key, that key is stored strictly in your browser localStorage and is never uploaded to our database or shared with other users.',
    ],
    bulletsVi: [
      'Dữ liệu xác thực & Liên hệ tài khoản (qua Firebase Authentication): Tùy theo phương thức bạn chọn, hệ thống nhận hồ sơ Google (email, tên hiển thị, ảnh đại diện, mã UID) hoặc địa chỉ Email đã xác minh. Email chỉ được lưu trong phân vùng riêng tư (/users/{uid}/private/info), tách biệt khỏi bảng dữ liệu công khai.',
      'Chế độ Học thử Cục bộ (Anonymous Guest): Khi chọn học thử không cần đăng nhập, tiến độ tạm thời chỉ được lưu cục bộ trên trình duyệt của bạn (localStorage và IndexedDB) và không ghi lên cơ sở dữ liệu đám mây cho tới khi bạn chủ động nâng cấp/liên kết tài khoản.',
      'Tiến độ học tập & Hồ sơ luyện tập: Trạng thái hoàn thành bài học, lộ trình JLPT đang theo học, lịch ôn tập thẻ ghi nhớ SRS, điểm thi thử JLPT, bài luyện viết và lịch sử phiên học với AI Sensei gắn với tài khoản của bạn.',
      'Tùy chọn trình duyệt & Bộ nhớ ngoại tuyến: Ngôn ngữ giao diện (Tiếng Việt/Tiếng Anh), chế độ hiển thị Furigana/Romaji, bộ đệm âm thanh và bản sao ngoại tuyến lưu cục bộ trên trình duyệt của bạn (localStorage và IndexedDB).',
      'Gemini API Key cá nhân tùy chọn (BYOK): Nếu bạn tự nhập Google Gemini API Key cá nhân để dùng tính năng AI Sensei hoặc chấm bài viết, khóa này chỉ được lưu cục bộ trong localStorage trên trình duyệt của bạn và không bao giờ được tải lên cơ sở dữ liệu hay chia sẻ cho người khác.',
    ],
  },
  {
    id: 'section-3',
    number: '03',
    titleEn: 'How We Use Your Information',
    titleVi: 'Mục đích sử dụng thông tin',
    paragraphsEn: [
      'Your information is processed solely to deliver and improve your personal Japanese learning experience:',
    ],
    paragraphsVi: [
      'Thông tin của bạn chỉ được xử lý nhằm cung cấp và nâng cao trải nghiệm học tiếng Nhật cá nhân:',
    ],
    bulletsEn: [
      'Authentication & Access Governance: Verify your identity via Google Sign-In or verified Email/Password, manage approval status (pending, active, or suspended), and protect your private workspace.',
      'Cross-Device Study Synchronization: Save and restore your vocabulary mastery, kanji strokes, grammar drills, SRS due queues, and exam history across browser sessions.',
      'Offline Continuity: Cache lesson packs and pending study actions locally so you can continue reviewing when your internet connection is unavailable and sync once reconnected.',
      'User-Initiated AI Assistance: When you trigger AI Sensei chat, speech, or composition feedback using your configured Gemini key, your study prompt is transmitted directly to the Google Gemini API to generate your response.',
    ],
    bulletsVi: [
      'Xác thực & Quản lý truy cập: Xác minh danh tính qua Google Sign-In hoặc Email/Mật khẩu đã xác minh, quản lý trạng thái kích hoạt (chờ duyệt, đang hoạt động hoặc tạm khóa) và bảo vệ không gian học tập riêng tư.',
      'Đồng bộ tiến độ đa thiết bị: Lưu trữ và khôi phục dữ liệu từ vựng, chữ Hán, ngữ pháp, hàng đợi ôn tập SRS và lịch sử bài thi giữa các phiên truy cập.',
      'Học tập ngoại tuyến liên tục: Lưu bộ đệm bài học và hàng đợi đồng bộ cục bộ để bạn vẫn có thể ôn tập khi mất kết nối mạng và tự động cập nhật khi có mạng trở lại.',
      'Hỗ trợ AI theo yêu cầu người dùng: Khi bạn chủ động gọi tính năng AI Sensei hoặc nhận xét bài viết bằng Gemini API Key đã cấu hình, nội dung câu hỏi học tập được gửi trực tiếp tới Google Gemini API để phản hồi cho bạn.',
    ],
  },
  {
    id: 'section-4',
    number: '04',
    titleEn: 'Google API Services & Limited Use Compliance',
    titleVi: 'Tuân thủ Chính sách Dữ liệu Người dùng của Google API',
    paragraphsEn: [
      'KOTO (KOTO\'s Apps)\'s use and transfer to any other app of information received from Google APIs will adhere to the Google API Services User Data Policy, including the Limited Use requirements.',
      'Standard learners authenticate exclusively with basic identity scopes (email, profile, openid). Where an authorized workspace administrator explicitly connects a Google Sheet for curriculum backup or roster synchronization, OAuth access tokens are kept strictly in ephemeral browser memory for that active session, are never written to persistent storage, and are used solely to read or update the administrator-selected spreadsheet.',
    ],
    paragraphsVi: [
      'Việc KOTO (KOTO\'s Apps) sử dụng và xử lý thông tin nhận được từ Google APIs tuân thủ nghiêm ngặt Chính sách Dữ liệu Người dùng của Dịch vụ Google API (Google API Services User Data Policy), bao gồm các yêu cầu về Giới hạn Sử dụng (Limited Use).',
      'Học viên thông thường chỉ xác thực bằng các quyền nhận dạng cơ bản (email, profile, openid). Trong trường hợp quản trị viên được ủy quyền chủ động kết nối Google Sheets để sao lưu giáo trình hoặc đồng bộ danh sách lớp học, mã truy cập OAuth chỉ tồn tại tạm thời trong bộ nhớ phiên làm việc hiện tại, không lưu xuống bộ nhớ lâu dài và chỉ phục vụ thao tác đọc/ghi bảng tính do quản trị viên chỉ định.',
    ],
  },
  {
    id: 'section-5',
    number: '05',
    titleEn: 'Data Storage, Security & Retention',
    titleVi: 'Lưu trữ, Bảo mật & Thời gian giữ dữ liệu',
    paragraphsEn: [
      'Authenticated user accounts and study records are stored in Google Firebase (Firebase Authentication and Cloud Firestore) protected by role-based Firestore Security Rules so each learner can access only their own study documents.',
      'All communication between your browser, Cloudflare Pages hosting, Firebase services, and Google APIs is encrypted in transit over HTTPS/TLS. We retain your account and learning records only for as long as your account remains active or until you request deletion.',
    ],
    paragraphsVi: [
      'Tài khoản người dùng và dữ liệu học tập được lưu trữ trên hạ tầng Google Firebase (Firebase Authentication và Cloud Firestore), được bảo vệ bằng quy tắc phân quyền Firestore Security Rules nhằm đảm bảo mỗi học viên chỉ truy cập được dữ liệu của chính mình.',
      'Mọi kết nối giữa trình duyệt của bạn, hệ thống lưu trữ Cloudflare Pages, dịch vụ Firebase và Google APIs đều được mã hóa trên đường truyền qua HTTPS/TLS. Chúng tôi chỉ lưu giữ dữ liệu trong thời gian tài khoản còn hoạt động hoặc cho đến khi bạn thực hiện yêu cầu xóa.',
    ],
  },
  {
    id: 'section-6',
    number: '06',
    titleEn: 'Third-Party Services & No-Sale Guarantee',
    titleVi: 'Dịch vụ bên thứ ba & Cam kết không bán dữ liệu',
    paragraphsEn: [
      'We do not sell, rent, trade, or lease your personal data or Google account information to any third party, nor do we use your data for third-party advertising, behavioral profiling, or data brokering.',
      'We rely solely on trusted technical infrastructure providers necessary to operate KOTO: Google Firebase (authentication and cloud database), Cloudflare Pages (static web hosting), and Google Gemini API (only when directly invoked by you with your own API key).',
    ],
    paragraphsVi: [
      'Chúng tôi cam kết không bán, cho thuê, trao đổi hay thương mại hóa dữ liệu cá nhân hoặc thông tin tài khoản Google của bạn cho bất kỳ bên thứ ba nào, và không sử dụng dữ liệu của bạn cho mục đích quảng cáo hoặc môi giới dữ liệu.',
      'KOTO chỉ sử dụng các nhà cung cấp hạ tầng kỹ thuật cần thiết để vận hành ứng dụng: Google Firebase (xác thực và cơ sở dữ liệu đám mây), Cloudflare Pages (lưu trữ ứng dụng web) và Google Gemini API (chỉ khi bạn chủ động kích hoạt bằng khóa API cá nhân).',
    ],
  },
  {
    id: 'section-7',
    number: '07',
    titleEn: 'Your Rights & Account Deletion',
    titleVi: 'Quyền của người dùng & Xóa tài khoản',
    paragraphsEn: [
      'You retain full control over your personal data and may exercise the following rights at any time:',
    ],
    paragraphsVi: [
      'Bạn có toàn quyền kiểm soát dữ liệu cá nhân của mình và có thể thực hiện các quyền sau bất kỳ lúc nào:',
    ],
    bulletsEn: [
      'Access & Correction: View your profile status, active learning track, and synced progress directly within the KOTO workspace.',
      'Self-Service Permanent Deletion: Delete your KOTO account, study progress, SRS cards, exam attempts, and AI Sensei logs directly from Account Preferences inside the app (or from the pending/suspended login screen) without needing administrator intervention.',
      'Revoke Google Permissions: Disconnect KOTO from your Google Account at any time via your Google Account Security settings (myaccount.google.com/permissions).',
      'Email Requests: If you cannot access your account or wish to request manual data export or erasure, email trung.persie96@gmail.com and we will respond promptly.',
    ],
    bulletsVi: [
      'Quyền truy cập & chỉnh sửa: Xem thông tin hồ sơ, lộ trình học và tiến độ đã đồng bộ trực tiếp trong không gian học tập KOTO.',
      'Tự xóa vĩnh viễn tài khoản trong ứng dụng: Bạn có thể xóa vĩnh viễn tài khoản KOTO cùng toàn bộ dữ liệu học tập, thẻ SRS, lịch sử thi và phiên AI Sensei ngay tại mục Cài đặt tài khoản (hoặc ngay trên màn hình chờ duyệt/tạm khóa).',
      'Thu hồi quyền truy cập Google: Ngắt kết nối KOTO khỏi tài khoản Google bất cứ lúc nào trong phần Bảo mật tài khoản Google (myaccount.google.com/permissions).',
      'Yêu cầu qua email: Nếu bạn không thể đăng nhập hoặc cần hỗ trợ xuất/xóa dữ liệu thủ công, vui lòng gửi yêu cầu tới trung.persie96@gmail.com để được xử lý nhanh chóng.',
    ],
  },
  {
    id: 'section-8',
    number: '08',
    titleEn: "Children's Privacy, Policy Updates & Contact",
    titleVi: 'Quyền riêng tư trẻ em, Cập nhật chính sách & Liên hệ',
    paragraphsEn: [
      'KOTO is a general-audience Japanese language education platform and is not directed at children under the age of 13 (or the applicable minimum digital consent age in your jurisdiction). We do not knowingly collect personal data from children without parental or guardian consent.',
      'We may update this Privacy Policy periodically to reflect improvements to KOTO or legal requirements. Any updates will be published on this page with a revised effective date.',
      'Data Controller & Privacy Contact: KOTO (KOTO\'s Apps) · Email: trung.persie96@gmail.com · Website: https://koto-2ip.pages.dev/',
    ],
    paragraphsVi: [
      'KOTO là nền tảng học tiếng Nhật dành cho đối tượng phổ thông và không hướng tới trẻ em dưới 13 tuổi (hoặc độ tuổi tối thiểu theo quy định pháp luật tại quốc gia của bạn). Chúng tôi không cố ý thu thập dữ liệu cá nhân từ trẻ em khi chưa có sự đồng ý của phụ huynh hoặc người giám hộ.',
      'Chúng tôi có thể cập nhật Chính sách bảo mật này theo thời gian để phản ánh các cải tiến của ứng dụng hoặc yêu cầu pháp lý. Mọi thay đổi sẽ được công bố công khai tại trang này kèm ngày hiệu lực mới.',
      'Đơn vị quản lý & Liên hệ bảo mật: KOTO (KOTO\'s Apps) · Email: trung.persie96@gmail.com · Website: https://koto-2ip.pages.dev/',
    ],
  },
];
