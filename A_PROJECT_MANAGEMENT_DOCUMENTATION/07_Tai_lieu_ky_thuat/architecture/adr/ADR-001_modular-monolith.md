# ADR-001 — Modular Monolith cho ứng dụng chính, AI Service tách riêng

- **Trạng thái:** Proposed
- **Ngày:** 2026-12-01

## Bối cảnh
3 sinh viên, 10 tuần, laptop 16 GB RAM. Đối thủ lớn (Duolingo, Quizlet) dùng microservices, nhưng họ **đều bắt đầu từ monolith** và chỉ tách khi đạt quy mô hàng chục triệu người dùng ([ARC-000](../ARC-000_COMPETITOR_ARCHITECTURE_STUDY.md) §1, §3).

## Các phương án
| Phương án | Ưu điểm | Nhược điểm |
|---|---|---|
| Monolith không phân module | Nhanh lúc đầu | Rối dần, 3 người sửa chồng lên nhau |
| Microservices (mỗi module 1 service) | "Nghe hiện đại" | Phải lo mạng, tracing, deploy nhiều service; vượt sức nhóm |
| **Modular Monolith + AI Service riêng** | 1 tiến trình Node dễ chạy; ranh giới module rõ; AI cô lập lỗi | Phải tự giữ kỷ luật phụ thuộc giữa module |

## Quyết định
Một API Server Express chia module theo [ARC-003](../ARC-003_COMPONENT.md); AI Service Python chạy riêng.

## Hệ quả
- Một database, transaction đơn giản (chấm điểm + cập nhật tiến độ trong 1 transaction).
- Có thể tách module sau này nếu cần, vì module chỉ giao tiếp qua `service` công khai.
- Cần lint rule cấm import chéo repository (`eslint-plugin-boundaries` hoặc quy ước review).

## Cách kiểm chứng
Review PR: không có `import` từ `modules/x/repository` trong `modules/y`.
