# Lịch của tôi — app all-in-one

Một app gộp: **Hôm nay** (tổng quan + trợ lý Claude) · **Lịch & Tiền** · **Nhật ký (This Life)** · **Thế giới (My World)**.
Tất cả dùng chung 1 kho dữ liệu trên Supabase, đồng bộ iPhone ↔ iPad.

```
index.html          ← màn Hôm nay, thanh tab, cài đặt, trợ lý Claude
core/config.js      ← chỗ điền khóa Supabase (bước 2)
core/life.js        ← kho dữ liệu chung + đồng bộ + gọi Claude
core/embed.js
apps/lich.html      ← Lịch công việc / cá nhân / Chi tiêu
apps/thislife.html  ← This Life
apps/myworld.html   ← My World
setup/supabase.sql  ← chạy 1 lần để tạo bảng
icons/, manifest.json
```

## 1. Tạo kho dữ liệu Supabase (~5 phút)
1. Vào supabase.com → **New project** (gói Free là đủ). Đặt tên, chọn region **Singapore**.
2. Mở **SQL Editor** → New query → dán toàn bộ file `setup/supabase.sql` → **Run**.
3. Vào **Authentication → Users → Add user → Create new user**: nhập email + mật khẩu của bạn, tick **Auto Confirm User**. (Đây là tài khoản dùng chung cho iPhone và iPad.)
4. Vào **Project Settings → API** (hoặc nút **Connect**): copy **Project URL** và **anon public key**.

## 2. Điền khóa
Mở `core/config.js`, thay `https://YOUR-PROJECT.supabase.co` và `YOUR-ANON-KEY` bằng 2 giá trị vừa copy.
(anon key được phép công khai: dữ liệu đã khóa theo tài khoản. **Không** dán Claude API key vào file này.)

## 3. Đưa lên GitHub Pages
1. Tạo repo mới trên tài khoản Thaoophuong955, ví dụ `LichCuaToi` (Public).
2. **Add file → Upload files** → kéo **toàn bộ nội dung** thư mục này vào (giữ nguyên các thư mục `core`, `apps`, `icons`, `setup`) → Commit.
3. **Settings → Pages** → Source: *Deploy from a branch* → `main` / `/ (root)` → Save.
4. Sau 1–2 phút, mở `https://thaoophuong955.github.io/LichCuaToi/` trên Safari.

⚠️ **Không** upload file `lich-export.json` và ảnh lên repo — repo công khai, ai cũng xem được.

## 4. Lần đầu mở app
1. Đăng nhập bằng email/mật khẩu ở bước 1.3.
2. ⚙️ **Cài đặt → Claude**: dán Claude API key (lấy ở platform.claude.com → API Keys) → **Thử kết nối**. Mỗi máy nhập 1 lần.
3. ⚙️ **Cài đặt → Đưa dữ liệu cũ vào**:
   - **Lịch & Tiền**: chọn cùng lúc `lich-export.json` + 5 ảnh `.jpg`.
   - **This Life / My World**: app tự lấy dữ liệu cũ nếu bạn mở bằng đúng trình duyệt từng dùng app cũ.
     Nếu không thấy, mở app cũ → *Sao lưu* (tick “Kèm cả ảnh”) → *Sao chép* → dán vào ô trong Cài đặt → **Nhập bản sao lưu**.
   - Làm việc này trên **máy có dữ liệu đầy đủ nhất** trước. Máy còn lại chỉ cần đăng nhập là tự có.
4. Safari → nút Chia sẻ → **Thêm vào MH chính**. Có thể xóa icon This Life / My World cũ khi đã thấy đủ dữ liệu.

## Chi phí Claude
- Trợ lý chỉ gửi **bản tóm tắt** (vài nghìn token), không gửi ảnh. Bộ đếm “lượt hỏi · ~$” nằm ở màn Hôm nay và trong Cài đặt.
- Ước tính với Sonnet 5.5: ~0,5–1,5 cent/lượt. Muốn rẻ hơn ~20 lần: chọn **Haiku 5.5** trong Cài đặt.
- “Tổng kết tuần” được lưu lại; khi hỏi “tháng này thế nào”, Claude đọc các bản tổng kết tuần thay vì toàn bộ dữ liệu.

## Lưu ý
- Mỗi thay đổi lưu ngay trên máy, có mạng thì tự đẩy lên. Mất mạng vẫn dùng bình thường.
- This Life / My World lưu nguyên trạng thái theo từng app: nếu sửa cùng lúc trên 2 máy, bản lưu sau cùng sẽ thắng. Lịch & Tiền thì đồng bộ theo từng việc / từng khoản.
- ⚙️ **Sao lưu → Tải bản sao lưu** để giữ 1 bản dự phòng toàn bộ dữ liệu (không gồm ảnh).
- Muốn đổi tên app: sửa `appName` trong `core/config.js` và thẻ `<title>` trong `index.html`.

## Tab Tiếng Anh
File mới: `apps/english.html`, `apps/english.js`, `core/eng-voice.js`, `data/english-2027.json`. File sửa: `index.html`.
Không cần chạy thêm gì trong Supabase: bài học dùng chung bảng `docs` (coll `eng`, `eng_err`, `eng_word`, `eng_read`, `eng_src`, `eng_vid`, `eng_test`).

**OpenAI (gọi nói chuyện):** platform.openai.com → Billing nạp khoảng 10 USD, tắt tự nạp thêm → API keys → tạo key riêng → dán vào tab Tiếng Anh ⚙️ → *Lưu và thử*. Gói ChatGPT Plus không dùng được cho API.
**Azure (giọng mẫu + chấm từng âm):** portal.azure.com → tạo *Speech service* → gói Free F0, vùng Southeast Asia → Keys and Endpoint → dán KEY 1.
**Claude (viết bài đọc, viết podcast, tra từ, chấm viết):** dùng chung key đã nhập ở màn Hôm nay.
Key lưu trên từng máy: iPhone và iPad nhập riêng.

**Bốn kỹ năng:** Nghe (tin nhắn thoại, podcast hai giọng, nguồn thật) · Đọc (mẩu mở đầu, bài dài theo chủ đề, nguồn thật) · Nói (Âm, Nhại, Gọi) · Viết (3 đề). Chạm một từ trong bài để tra và lưu vào Sổ từ. Bài Substack hay báo bạn thích: mở bản gốc, chép chữ rồi dán ở Thư viện → Của mình.

**Video:** mỗi ngày một video YouTube hoặc TikTok ở phần Nghe, kho đầy đủ ở Thư viện → Video. Danh sách nằm trong `data/eng-videos.json`. Dán link của mình ở cuối trang Video (TikTok cần địa chỉ đầy đủ có chữ /video/).

**Bài đo hằng tháng:** tab Tiến bộ. Đọc 3 câu cố định và nói 2 phút về một đề cố định, đo lại sau mỗi 28 ngày. Đừng đổi câu, đề hay thang chấm giữa năm, nếu không số liệu sẽ không so được.

**Giáo trình 4 môn (từ 28/12/2026):** Nghe, Đọc, Nói, Viết là 4 đường riêng, mỗi môn 5 chặng B1 → C2, mỗi chặng 40 bài (10 chủ đề × 4) và 10 điểm ngữ pháp, nằm ở `data/eng-course.json`. Mã bài `t-<l|r|s|w><chặng>-<số>`; bài lưu ở `eng_read/<mã>_les`, tiến độ ở `eng/<mã>` (`sc` là điểm, từ 80 mới tick). `eng_ex/pos` giữ chặng của từng môn, `eng_ex/w3` giữ kết quả quét 3.000 từ (`data/eng-words.json`, NGSL 1.2, CC BY-SA 4.0), các doc còn lại là bài đầu vào và bài thi lên chặng. C1, C2 mở khi nắm từ 2.850 từ nền. Bài gộp theo ngày kiểu cũ vẫn mở được.

**Buổi học gộp (bản cũ):** mỗi bài là một đường thẳng cùng một chủ đề: Ôn lại → Nghe (ý chính, thông tin, True/False/Not Given, chép chính tả, chữa, nghe lại dạng vừa sai) → Luyện âm, nhại → Nói, chữa, nói lại → Gọi, chữa, gọi lại → Đọc (hiểu bài, T/F/NG, giải nghĩa và cấu trúc, hỏi đáp, tóm tắt, chữa, làm lại) → Viết (từ và mẫu câu, dựng câu, viết theo 8 cấp, chữa) → Tổng kết. Phần nghe, đọc, viết soạn thêm nằm ở `eng_read/<ngày>_xlr` và `_xw`. **AI soạn và chữa bài:** ChatGPT (Responses API, OpenAI key) hoặc Claude, chọn ở ⚙️ của tab Tiếng Anh (`eng-ai`, `eng-ai-gpt`). **Phát âm:** 5 chặng (âm rõ, nhịp, nối và nuốt, lên xuống giọng, tốc độ) trong `SNDS`; đường giọng so với mẫu tính ngay trên máy. **Từ vựng:** mỗi bài thêm 5 từ mới (`eng_word`); trường `k` là 5 nấc m nghĩa, s chính tả, p phát âm, t nói thành câu, w viết thành câu; `use` là câu bạn đã dùng thật. **Kiểm tra Chủ nhật:** lưu ở `eng_week/<ngày>`, chỉ hỏi từ, câu sai, âm đã học trong tuần; chỗ quên được đưa lại vào phần ôn. Bài do Claude soạn và lưu ở `eng_read/<ngày>_les`, tiến độ ở trường `fl` của `eng/<ngày>`. Không có Claude key thì dùng bài soạn sẵn trong `data/english-2027.json`. Bản thu giọng chỉ nằm trên máy đang dùng, tự xóa sau 60 ngày.

**Tiến độ theo người học:** bài hiện tại là bài đầu tiên chưa xong, không theo ngày trên lịch. Câu nào đạt 80 điểm thì tick và không hiện lại; điểm từng câu ở `fl.sq` và `fl.sn`. Âm nào mọi câu đạt 80 thì lưu ở `eng_snd`. Phút nói theo ngày thật lưu ở `on`.

**Gọi điện:** lần 1 nói tự do 5 phút theo chủ đề có từ vựng và mẫu câu gợi ý, chữa, tập câu, lần 2 gọi 4 phút để dùng mẫu câu rồi so sánh. Mỗi từ và câu bị chữa có nút thu ngay tại chỗ, điểm cao nhất lưu ở `fl.mk`; câu đã đạt 80 thì bước Tập câu không hỏi lại.

**Độ dài buổi học:** chọn ngắn, vừa hoặc dài ở màn đầu; số phút là tổng các bước. **Đọc Substack và báo:** chạm vào bài ở Thư viện là mở ngay trong app (tải qua r.jina.ai lúc bấm, chỉ nhớ trên máy đó), hoặc dán link ở mục Của mình.

## Tab Sức khỏe
File mới: `apps/suckhoe.html`. File sửa: `index.html` (thêm tab 🥗, thẻ Sức khỏe ở màn Hôm nay, trợ lý đọc được dữ liệu ăn và tập). Không cần chạy thêm gì trong Supabase: dùng chung bảng `docs` (coll `hl` hồ sơ, `hl_meal` bữa ăn, `hl_work` buổi tập, `hl_body` cân nặng, `hl_day` nước và nhận xét ngày, `hl_sum` tổng kết tuần). Ảnh món ăn lưu trong kho ảnh riêng tư `files`, như ảnh check-in.

**Lần đầu:** tab Sức khỏe → Hồ sơ: điền chiều cao, cân nặng, mục tiêu → Lưu. App tính kcal và protein mỗi ngày (BMR × mức đi lại, tăng cơ giảm mỡ = thâm hụt 10%, protein 1,8 g/kg, ngày tập cộng thêm một nửa kcal buổi tập, không bao giờ dưới BMR).
**Ghi bữa ăn:** 📷 Chụp → Claude ước tính từng món (kcal, đạm, tinh bột, béo, đường thêm, chất xơ, có chiên rán không) → sửa số nếu cần → Lưu. Không có ảnh thì gõ mô tả. Không cần Claude thì “＋ Tự thêm món”.
**Ghi buổi tập:** loại, nhóm cơ, phút, cường độ, bài và mức tạ. Nếu có thói quen tên “Gym” (hoặc “tập”, “pilates”, “yoga”…) app tự tick +10 XP.
**Cảnh báo:** tính ngay trên máy, không tốn token (nhiều đồ ngọt, nhiều chiên rán, vượt kcal, nhiều béo; sau 19h thêm thiếu đạm, ít rau, ăn quá ít, uống ít nước).
**Claude nhận xét:** bấm cuối ngày → nhận xét, thực đơn và bài tập cho ngày mai (hiện lại ở màn ngày hôm sau). Tab Tiến độ có tổng kết tuần.
**Chi phí:** mỗi ảnh ~1–2 cent với Sonnet, nhận xét ngày ~1 cent.

**Tập (bản mới):** tab Sức khỏe → Tập có 3 phần.
- *Lộ trình:* plan Slim Body 5 buổi/tuần (Chaiko96) trong `data/hl-videos.json` → `plans`. Chọn "Ngày 1 bắt đầu vào thứ…", bấm ▶ Bắt đầu tập: khởi động (video Drive) → từng bài có video mẫu tự lặp đúng đoạn, đếm hiệp, ghi kg và số lần, tự đếm giờ nghỉ và kêu bíp → giãn cơ → lưu. App nhớ mức tạ lần trước, tự tick thói quen Gym. Thoát giữa chừng vẫn giữ tiến độ trong ngày.
- *Video:* thư viện ~60 video (Chloe Ting, Emi Wong, Pamela Reif, Caroline Girvan, Heather Robertson, MadFit, growwithjo, Yoga With Adriene, Move With Nicole, Blogilates), lọc theo loại, kênh, độ dài, "không nhảy", ♥ lưu. Xem ngay trong app; xem xong bấm "Tập xong, ghi lại". Thêm video: sửa `data/hl-videos.json` (hướng dẫn ở dòng `note` đầu file).
- *Nhật ký:* nhóm cơ 7 ngày và lịch sử 4 tuần.

## Review & Reflect
Thẻ 🪞 ở màn Hôm nay. Claude gom dữ liệu MỌI tab trong kỳ (việc xong/trễ, thói quen, trải nghiệm mới, thu chi, từng trang nhật ký This Life, My World, tiếng Anh, ăn uống, buổi tập, cân nặng) và viết review tuần hoặc tháng, kèm 3 mục tiêu kỳ tới và 3 câu hỏi để bạn tự viết câu trả lời. Lưu trong coll `reviews` (`W<thứ Hai>`, `M<yyyy-mm>`). Thẻ tự nhắc vào T7/CN (review tuần), 3 ngày cuối tháng (review tháng); quên thì T2–T3 / ngày 1–3 vẫn nhắc kỳ trước. Review tháng đọc cả các review tuần và phần bạn tự viết. Chi phí ~2–5 cent/lần với Sonnet.

## Bản đồ ở màn Hôm nay
File: `core/hud.js`, `core/hud.css`, hàm `paintHud` trong `index.html`, font tự chứa ở `vendor/fonts` (Chakra Petch, giấy phép OFL). Chỉ đọc dữ liệu, không gọi AI. Mỗi chấm sáng là một điều đã ghi (tối đa 720 chấm). Số dư tính cùng công thức với tab Tiền: đổi `wallet()` hoặc `debtOf()` trong `apps/lich.html` thì sửa cả `moneyNow`. Bật, tắt trong ⚙️; nút con mắt che số tiền. Cả hai lưu theo từng máy.

**Bảng "Cần bạn để ý"** (mặc định dưới bản đồ, chạm giữa quả cầu để quay lại): hàm `paintHud` tự soát mọi mảng bằng quy tắc, không gọi AI. Việc xếp theo trễ, P1, giờ; nút dời việc có Hoàn tác. Nhắc thêm: ngày dồn việc, tiền tiêu lố, khoản chưa ghi, thói quen sắp lỡ, bài kiểm tra, bài học dở, review, nhật ký, bữa ăn. Tối đa 4 việc và 5 nhắc nhở.

**Đang học:** hàm `study`. My University là artifact riêng nên không đọc trực tiếp: lịch "Nhắc ghi chi tiêu" 8:45 sáng chép bản tóm tắt vào coll `uni`, id `main` (chỉ mã bài và ngày, không có ghi chú). Tên bài nằm ở `data/uni-catalog.json`; thêm bài mới ở My University thì tạo lại file này.

**Jarvis (giọng nói ở trang chủ)** — `core/jarvis.js`, phần nghe và đọc tiếng Việt nằm trong `core/eng-voice.js` (`sayVi`, `hear`), quả cầu phản ứng trong `core/hud.js` (`mode`, `level`, `pulse`, `start`).
- Bản tin: lịch "Bản tin sáng Jarvis" viết vào coll `brief`, id = ngày, `{say, ids, at}`; `ids` là mã các việc được nhắc. Sau 13h, hoặc khi một việc trong đó đã xong, app tự ghép câu bằng hàm `say` (không gọi AI).
- Chạm quả cầu: nghe bản tin. Bấm micro: nói. Lệnh đi qua Claude Haiku (Claude API key của máy), thao tác nằm trong `jvOps`: thêm và sửa việc, thói quen, khoản chi, trải nghiệm. Không có xóa, luôn có Hoàn tác. Nội dung các trang nhật ký không được gửi kèm.
- Giọng: Cài đặt → Giọng Jarvis. Mặc định là OpenAI `gpt-4o-mini-tts` với lời dặn giọng Hà Nội (hằng `HANOI` trong `eng-voice.js`); không có OpenAI key hoặc lỗi thì tự chuyển sang Azure. Hai key dùng chung với tab Tiếng Anh, nhập riêng trên từng máy.
- Lời Jarvis đọc không hiện chữ; chữ chỉ hiện khi đang nghe bạn nói, khi lỗi, hoặc khi chọn Tắt tiếng.
