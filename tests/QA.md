# Kiểm thử trợ lý CNCH dưới nước

- Dùng Node 22.18+ và npm ci. Chạy npm run qa:generate rồi npm run qa:eval:offline và node tests/chat.mjs.
- Ngoại tuyến kiểm tra định tuyến, từ khóa có trong ngữ cảnh, mã, chiều dây và từ chối. Bộ câu hỏi sử dụng các mẫu diễn đạt kết hợp chủ đề, không phải 1.000 tình huống độc lập. Điểm này không đánh giá suy luận của Gemini hay xác nhận quy trình thực địa.
- npm run qa:eval:live -- --limit=30 gọi trực tiếp route local với GEMINI_DEFAULT_API_KEY trong .env.local. Có thể đặt QA_ENDPOINT thành URL đầy đủ của API thử nghiệm. Mẫu lấy luân phiên 10 nhóm. Một số câu do API trả lời trực tiếp. Chạy --all cho cả bộ, có thể phát sinh phí.
- GEMINI_API_KEY cũ chỉ dành cho VIP. Khóa này không dự phòng cho khóa mặc định. Phiên VIP yêu cầu ADMIN_PASSWORD, có thời hạn 30 phút và chỉ áp dụng cho /api/chat. Kiểm tra bằng node tests/admin.mjs và node tests/chat.mjs.
- Dùng lại lệnh khi bị ngắt. Đổi QA_RUN khi đổi prompt, model hoặc dữ liệu để tránh dùng lại đáp án. QA_DELAY_MS mặc định 4000. Xem tests/eval-live-report.json và đối chiếu thủ công các lỗi từ khóa, phủ định, mã sai và phản hồi không an toàn. Không tự triển khai prompt do mô hình đề xuất.

## Nguồn đối chiếu và giới hạn

Phần mô tả đội hình và mã theo học liệu dự án. Đơn vị phải thẩm định trước khi sử dụng. Không áp dụng tiêu chuẩn nước ngoài như định biên hoặc mệnh lệnh pháp lý tại Việt Nam.

- [Luật 55/2024/QH15](https://vanban.chinhphu.vn/?classid=1&docid=212483&pageid=27160&typegroupid=3&year=2024)
- [OSHA 1910.422](https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.422)
- [NFPA 2500](https://www.nfpa.org/codes-and-standards/nfpa-2500-standard-development/2500)
- [ERDI](https://www.tdisdi.com/wp-content/uploads/files/sandp/currentYear/ERDI/part%202/pdf/complete%20section/Part%202-ERDI-Diver%20Standards.pdf)
- [PADI Public Safety Diver](https://www.padi.com/us/en/education/public-saftey-diver-trainer)
- [DAN](https://dan.org/wp-content/uploads/2021/08/dan-emergency-oxygen-handbook-v3.pdf)
- [Bảng tín hiệu 922н](https://www.consultant.ru/document/cons_doc_LAW_372949/31864ea409066d839de3cc30d4d68984153eaf4e/)

## Hội thoại đa lĩnh vực

Nhóm 9 kiểm tra từ chối mã sai. Nhóm 10 kiểm tra 50 câu thông thường được chuyển sang trò chuyện tự do. Lời chào, quy tắc nghiệp vụ và giá sản phẩm có bài kiểm thử riêng trong tests/chat.mjs. Khi chạy live, không gửi thông tin cá nhân hoặc hồ sơ vụ việc. Mẫu nội bộ được ưu tiên. Khả năng Google Search phụ thuộc hạn mức và quyền truy cập Gemini 2.5 Flash-Lite của dự án.
