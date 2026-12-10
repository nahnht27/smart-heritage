# LTJ-79 - API Kiểm duyệt Feedback & Tích hợp Admin Web

## Thông tin chung

- Sprint: 7
- Task: S7-M4-01
- Jira: LTJ-79
- Phụ trách: M4
- Branch: `LTJ-79-feedback-moderation-api`
- Ngày: 2026-12-08 
- Trạng thái: DONE

## Mục tiêu

- Triển khai tầng lưu trữ database, domain model và các API kiểm duyệt feedback cho Admin (`FR-A07`).
- Bổ sung Flyway migration `V6__feedback.sql` theo hướng idempotent, đầy đủ ràng buộc và đồng bộ với bộ kiểm tra schema.
- Kết nối `feedbackService` và `FeedbackPage` trên Admin Web với API thật `/api/admin/feedback` (bỏ dữ liệu mock/fallback).
- Cập nhật tài liệu hợp đồng API và bảng truy vết yêu cầu (`FR-A07`).
- Bổ sung unit test, controller test và PostgreSQL integration test cho backend và frontend.

## Công việc đã hoàn thành

- **Database & Schema (`V6__feedback.sql`):**
  - Tạo bảng `public.feedback` (`feedback_id`, `artifact_id` với `ON DELETE SET NULL`, `rating`, `comment`, `visitor_name`, `status`, `created_at`, `moderated_at`, `moderated_by`).
  - Cập nhật migration theo dạng idempotent (`CREATE TABLE IF NOT EXISTS`, `CREATE SEQUENCE IF NOT EXISTS`, kiểm tra tồn tại trước khi tạo constraint/index).
  - Đồng bộ `DatabaseMigrationIT`, `SchemaDetectorIT` và `scripts/database/detect-schema-version.sql` với schema V6.
- **Backend API & Service:**
  - Tạo `Feedback`, `FeedbackStatus`, `FeedbackRepository`, `FeedbackSpecification`, `FeedbackService`.
  - Tạo DTO `FeedbackResponse` và `UpdateFeedbackStatusRequest`.
  - Tạo `AdminFeedbackController` (`GET /api/admin/feedback`, `GET /api/admin/feedback/{id}`, `PUT /api/admin/feedback/{id}/moderate`) phân quyền `ADMIN`.
- **Frontend Admin Web:**
  - Cập nhật `frontend/src/types/feedback.ts` và `frontend/src/services/feedbackService.ts` để gọi trực tiếp API thật `/api/admin/feedback`.
  - Cập nhật xử lý trạng thái trên `frontend/src/pages/FeedbackPage.tsx`.
  - Cập nhật unit test trong `frontend/src/services/__tests__/feedbackService.test.ts`.
- **Tài liệu:**
  - Đồng bộ `docs/api/admin_api_design.md` theo các endpoint kiểm duyệt feedback đã triển khai.
  - Cập nhật trạng thái `FR-A07` thành **IMPLEMENTED** trong `docs/sprint-6/architecture/requirements-traceability.md`.

## Bằng chứng kiểm thử

### Frontend Unit & Component Tests (`npm test -- --run`)

- Lệnh chạy: `cd frontend && npm test -- --run` và `npm run lint` (Vitest v5.1.0, ESLint)
- Kết quả: **20/20 file test pass, 167/167 test case pass**, lint không có lỗi
- Bao gồm `src/services/__tests__/feedbackService.test.ts` (9 tests) và `src/pages/__tests__/FeedbackPage.test.tsx` (6 tests).

### Backend Tests

- Đã bổ sung `FeedbackServiceTest.java`, `FeedbackControllerTest.java`, `FeedbackPostgresIT.java` và cập nhật `DatabaseMigrationIT.java`, `SchemaDetectorIT.java`.
- Ghi chú: Nhóm chạy backend qua Docker (không cài Maven cục bộ trên máy); kết quả test backend được kiểm chứng thông qua CI (`backend-test` / `postgres-integration`).

## Danh sách file bàn giao

- `backend/src/main/resources/db/migration/V6__feedback.sql`
- `backend/src/main/java/com/university/backend/entity/Feedback.java`
- `backend/src/main/java/com/university/backend/entity/FeedbackStatus.java`
- `backend/src/main/java/com/university/backend/repository/FeedbackRepository.java`
- `backend/src/main/java/com/university/backend/specification/FeedbackSpecification.java`
- `backend/src/main/java/com/university/backend/service/FeedbackService.java`
- `backend/src/main/java/com/university/backend/dto/FeedbackResponse.java`
- `backend/src/main/java/com/university/backend/dto/UpdateFeedbackStatusRequest.java`
- `backend/src/main/java/com/university/backend/controller/AdminFeedbackController.java`
- `backend/src/test/java/com/university/backend/service/FeedbackServiceTest.java`
- `backend/src/test/java/com/university/backend/controller/FeedbackControllerTest.java`
- `backend/src/test/java/com/university/backend/integration/FeedbackPostgresIT.java`
- `backend/src/test/java/com/university/backend/integration/DatabaseMigrationIT.java`
- `backend/src/test/java/com/university/backend/integration/SchemaDetectorIT.java`
- `scripts/database/detect-schema-version.sql`
- `frontend/src/types/feedback.ts`
- `frontend/src/services/feedbackService.ts`
- `frontend/src/services/__tests__/feedbackService.test.ts`
- `frontend/src/pages/FeedbackPage.tsx`
- `frontend/src/pages/__tests__/FeedbackPage.test.tsx`
- `docs/api/admin_api_design.md`
- `docs/sprint-6/architecture/requirements-traceability.md`
- `docs/logs/LTJ-79.md`
