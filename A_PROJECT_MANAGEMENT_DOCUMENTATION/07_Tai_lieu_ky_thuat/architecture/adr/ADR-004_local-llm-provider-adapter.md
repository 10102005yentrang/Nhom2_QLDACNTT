# ADR-004 — LLM chạy local (Ollama) qua Provider Adapter

- **Trạng thái:** Proposed
- **Ngày:** 2026-12-01

## Bối cảnh
Ràng buộc: miễn phí, không cần API key trả phí, laptop 16 GB RAM, GPU tích hợp Intel Iris Xe (suy luận chủ yếu bằng CPU). Đối thủ dùng GPT-4 (Duolingo Max, Khanmigo) — chất lượng cao nhưng tốn phí và gửi dữ liệu ra ngoài.

## Các phương án
| Phương án | Chi phí | Riêng tư | Chất lượng | Tốc độ trên laptop |
|---|---|---|---|---|
| API thương mại | Trả phí | Dữ liệu ra ngoài | Cao | Nhanh |
| **Ollama + mô hình 3–4B lượng tử hóa** | 0 đ | Ở lại máy | Đủ cho giải thích ngắn, có kiểm tra đầu ra | Vài giây/câu trả lời ngắn (cần đo) |
| Tự fine-tune | Rất cao | — | ? | Không khả thi |

## Quyết định
- Interface `LLMProvider.generate(prompt, options) -> Result` trong `ai-service/app/providers`.
- Cài đặt: `OllamaProvider` (mặc định), `MockProvider` (test, CI), `OpenAICompatibleProvider` (tùy chọn, tắt mặc định).
- Chọn mô hình cụ thể **sau khi chạy bộ đánh giá** [AI-003](../../../../E_TESTING_QUALITY_ASSURANCE/ai-evaluation/AI-003_AI_EVALUATION_PLAN.md) trên 2–3 ứng viên cỡ 3–4B; ghi kết quả vào ADR này.
- Giới hạn đầu ra ngắn (≤ 120 từ) để giữ độ trễ thấp.

## Hệ quả
- Chất lượng tiếng Việt của mô hình nhỏ có hạn → bù bằng: học liệu đã duyệt trong prompt, câu trả lời ngắn, Validator, fallback tĩnh.
- Không có GPU rời → không đặt mục tiêu huấn luyện mô hình.

## Cách kiểm chứng
Bộ test AI Service chạy bằng `MockProvider` trong CI; đo p95 độ trễ với `OllamaProvider` trên máy demo.
