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

**Buổi học (bản mới):** mỗi bài là một đường thẳng cùng một chủ đề: Ôn lại → Nghe (ý chính, thông tin, True/False/Not Given, chép chính tả, chữa, nghe lại dạng vừa sai) → Luyện âm, nhại → Nói, chữa, nói lại → Gọi, chữa, gọi lại → Đọc (hiểu bài, T/F/NG, giải nghĩa và cấu trúc, hỏi đáp, tóm tắt, chữa, làm lại) → Viết (từ và mẫu câu, dựng câu, viết theo 8 cấp, chữa) → Tổng kết. Phần nghe, đọc, viết soạn thêm nằm ở `eng_read/<ngày>_xlr` và `_xw`. **Phát âm:** 5 chặng (âm rõ, nhịp, nối và nuốt, lên xuống giọng, tốc độ) trong `SNDS`; đường giọng so với mẫu tính ngay trên máy. **Từ vựng:** mỗi bài thêm 5 từ mới (`eng_word`); trường `k` là 5 nấc m nghĩa, s chính tả, p phát âm, t nói thành câu, w viết thành câu; `use` là câu bạn đã dùng thật. **Kiểm tra Chủ nhật:** lưu ở `eng_week/<ngày>`, chỉ hỏi từ, câu sai, âm đã học trong tuần; chỗ quên được đưa lại vào phần ôn. Bài do Claude soạn và lưu ở `eng_read/<ngày>_les`, tiến độ ở trường `fl` của `eng/<ngày>`. Không có Claude key thì dùng bài soạn sẵn trong `data/english-2027.json`. Bản thu giọng chỉ nằm trên máy đang dùng, tự xóa sau 60 ngày.

**Tiến độ theo người học:** bài hiện tại là bài đầu tiên chưa xong, không theo ngày trên lịch. Câu nào đạt 80 điểm thì tick và không hiện lại; điểm từng câu ở `fl.sq` và `fl.sn`. Âm nào mọi câu đạt 80 thì lưu ở `eng_snd`. Phút nói theo ngày thật lưu ở `on`.

**Gọi điện:** lần 1 nói tự do 5 phút theo chủ đề có từ vựng và mẫu câu gợi ý, chữa, tập câu, lần 2 gọi 4 phút để dùng mẫu câu rồi so sánh. Mỗi từ và câu bị chữa có nút thu ngay tại chỗ, điểm cao nhất lưu ở `fl.mk`; câu đã đạt 80 thì bước Tập câu không hỏi lại.

**Độ dài buổi học:** chọn ngắn, vừa hoặc dài ở màn đầu; số phút là tổng các bước. **Đọc Substack và báo:** chạm vào bài ở Thư viện là mở ngay trong app (tải qua r.jina.ai lúc bấm, chỉ nhớ trên máy đó), hoặc dán link ở mục Của mình.
