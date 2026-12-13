# LTJ-80 - API Translation t & Tích hợp Admin Web

## Thông tin chung

- Sprint: 7
- Task: S7-M4-02
- Jira: LTJ-80
- Phụ trách: M4
- Branch: `LTJ-80-translation-api`
- Ngày: 2026-12-10
- Trạng thái: DONE

## Mục tiêu

- Triển khai bảng lưu trữ bản dịch hiện vật theo ngôn ngữ (`V7__artifact_translation.sql`) và các API quản trị bản dịch (`FR-A06`).
- Hỗ trợ tham số `?lang=` trên API công khai `GET /api/artifacts/{artifactId}` với cơ chế fallback về nội dung gốc khi chưa có bản dịch (`FR-A03` phần đa ngôn ngữ).
- Kết nối `translationService` và `TranslationsPage` trên Admin Web với API thật `/api/admin/translations` và `/api/admin/artifacts/{artifactId}/translations/{language}`, bỏ dữ liệu mock/fallback.
- Cập nhật tài liệu thiết kế API, hợp đồng tích hợp và bảng truy vết yêu cầu (`FR-A03`, `FR-A06`).
- Bổ sung unit test, controller test và PostgreSQL integration test cho backend và frontend.

## Công việc đã hoàn thành

- **Database & Schema (`V7__artifact_translation.sql`):**
  - Tạo bảng `public.artifact_translation` (`id`, `artifact_id` FK `ON DELETE CASCADE`, `language`, `name`, `description`, `updated_at`), ràng buộc unique `(artifact_id, language)` (`uk_artifact_translation_artifact_language`), check format BCP 47 chữ thường và `name` không rỗng, cùng các index cho `language` và `updated_at`.
  - Cập nhật `DatabaseMigrationIT.java` để kiểm tra schema, constraint và lịch sử migration tới `V7`.
- **Backend API & Service:**
  - Tạo `ArtifactTranslation`, `ArtifactTranslationRepository`, `ArtifactTranslationSpecification`, `TranslationService`.
  - Tạo DTO `ArtifactTranslationRequest` và `ArtifactTranslationResponse` (hỗ trợ cả dòng đã dịch lẫn dòng thiếu bản dịch `missing=true`).
  - Tạo `AdminTranslationController` (`GET /api/admin/translations`, `PUT /api/admin/artifacts/{artifactId}/translations/{language}`, `DELETE /api/admin/artifacts/{artifactId}/translations/{language}`) phân quyền `ADMIN`.
  - Cập nhật `ArtifactController` (`GET /api/artifacts/{artifactId}?lang=`) và `ArtifactResponse` (thêm `language` với `@JsonInclude(NON_NULL)`, giữ nguyên mô tả gốc nếu mô tả bản dịch trống).
  - Cập nhật `GlobalExceptionHandler` để xử lý xung đột unique constraint `uk_artifact_translation_artifact_language` (HTTP 409).
- **Frontend Admin Web:**
  - Cập nhật `frontend/src/types/translation.ts` theo mô hình `ArtifactTranslationResponse` (`SUPPORTED_LANGUAGES`, `languageLabel`, `missing`).
  - Cập nhật `frontend/src/services/translationService.ts` gọi trực tiếp API thật, xóa dữ liệu mock/demo fallback.
  - Cập nhật `frontend/src/pages/TranslationsPage.tsx` quản lý bản dịch theo hiện vật và chế độ xem `TRANSLATED` / `MISSING`.
  - Cập nhật unit/component tests trong `translationService.test.ts` và `TranslationsPage.test.tsx`.
- **Tài liệu:**
  - Cập nhật `docs/api/admin_api_design.md` (mục Admin Translation API) và `docs/integration/api-contract.md` (`GET /api/artifacts/{id}?lang=` và tóm tắt Admin Translation).
  - Cập nhật `docs/sprint-6/architecture/requirements-traceability.md` (`FR-A03` bổ sung phần đa ngôn ngữ, `FR-A06` chuyển từ **PLACEHOLDER** sang **PARTIAL**).

## Bằng chứng kiểm thử

### Frontend Unit, Component Tests, Lint & Build

- Lệnh chạy: `cd frontend && npm test -- --run; npm run lint; npm run build` (Vitest v5.1.0, ESLint, `tsc -b && vite build`)
- Kết quả Test: **20/20 file test pass, 177/177 test case pass** (bao gồm `translationService.test.ts`: 14 tests, `TranslationsPage.test.tsx`: 16 tests).
- Kết quả Lint & Build: **Pass** (không có lỗi lint hay lỗi biên dịch TypeScript/Vite).

### Backend Tests

- Lệnh chạy: `docker compose up -d --build` (build & chạy test trong Docker)
- Kết quả: **259/259** backend unit/controller tests pass (`BUILD SUCCESS`), Flyway chạy thành công `V7__artifact_translation.sql`, container `smart-heritage-backend` đạt trạng thái `healthy`.
- Đã bổ sung `TranslationServiceTest.java`, `TranslationControllerTest.java`, `TranslationPostgresIT.java` và cập nhật `DatabaseMigrationIT.java`.

## Danh sách file bàn giao

- `backend/src/main/resources/db/migration/V7__artifact_translation.sql`
- `backend/src/main/java/com/university/backend/entity/ArtifactTranslation.java`
- `backend/src/main/java/com/university/backend/repository/ArtifactTranslationRepository.java`
- `backend/src/main/java/com/university/backend/specification/ArtifactTranslationSpecification.java`
- `backend/src/main/java/com/university/backend/service/TranslationService.java`
- `backend/src/main/java/com/university/backend/dto/ArtifactTranslationRequest.java`
- `backend/src/main/java/com/university/backend/dto/ArtifactTranslationResponse.java`
- `backend/src/main/java/com/university/backend/dto/ArtifactResponse.java`
- `backend/src/main/java/com/university/backend/controller/AdminTranslationController.java`
- `backend/src/main/java/com/university/backend/controller/ArtifactController.java`
- `backend/src/main/java/com/university/backend/exception/GlobalExceptionHandler.java`
- `backend/src/test/java/com/university/backend/service/TranslationServiceTest.java`
- `backend/src/test/java/com/university/backend/controller/TranslationControllerTest.java`
- `backend/src/test/java/com/university/backend/integration/TranslationPostgresIT.java`
- `backend/src/test/java/com/university/backend/integration/DatabaseMigrationIT.java`
- `frontend/src/types/translation.ts`
- `frontend/src/services/translationService.ts`
- `frontend/src/services/__tests__/translationService.test.ts`
- `frontend/src/pages/TranslationsPage.tsx`
- `frontend/src/pages/TranslationsPage.css`
- `frontend/src/pages/__tests__/TranslationsPage.test.tsx`
- `docs/api/admin_api_design.md`
- `docs/integration/api-contract.md`
- `docs/sprint-6/architecture/requirements-traceability.md`
- `docs/logs/LTJ-80.md`
