---
name: diving-signals-data
description: Chuẩn hóa dữ liệu lặn
---
- Kiểm tra 63 DivingSignal theo src/types/signal.ts với id, group, groupName, subGroup, name, environment, isEmergency, status, howTo, meaning, response, warnings, source, imageUrl, keywords.
- D bắt buộc direction.surfaceToDiver và direction.diverToSurface. Không trộn 922н với ERDI/Hải quân Mỹ. D10 2 giật rồi 1 lắc. Không gán nghĩa D13.
- T18 một nghĩa. T20 proposed, không dùng X đơn độc. T24 100 bar bằng 50 bar ×2, không mặc định nửa bình.
- A07/A08 không nháy 2–3 lần. X01 proposed. X03 không xác nhận OK.
