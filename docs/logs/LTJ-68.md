# LTJ-68 — S6-M2-02: Kiểm tra hợp đồng API và tính toàn vẹn Backend

## 1. Mục tiêu

Rà soát hợp đồng API, phân quyền, xác thực JWT và tính toàn vẹn dữ liệu Backend Smart Heritage trước giai đoạn nghiệm thu.

## 2. Phạm vi

- Security: `SecurityConfig`, `JwtAuthenticationFilter`, `JwtTokenProvider`, `CustomUserDetailsService`.
- Xử lý lỗi: `SecurityErrorHandler`, `GlobalExceptionHandler`.
- Content API: HeritageSite, Artifact, Multimedia.
- Beacon API: quản lý Beacon và Beacon Resolve.
- Visitor Interaction và Analytics.
- Controller tests và PostgreSQL integration tests.

## 3. Kết quả đã xác minh

### 3.1. Xác thực và phân quyền

- Khắc phục lỗi JWT hợp lệ nhưng tài khoản đã bị xóa khỏi cơ sở dữ liệu.
- JWT hết hạn, sai chữ ký, sai định dạng hoặc không còn tài khoản đều được xử lý đúng.
- API công khai vẫn hoạt động khi nhận JWT không hợp lệ.
- Các thao tác quản trị yêu cầu quyền ADMIN; VISITOR không được phép thực hiện.
- Các API Beacon và Analytics được kiểm tra với trường hợp chưa xác thực (401) và không đủ quyền (403).

### 3.2. Kiểm thử API Content

Các nội dung đã kiểm chứng:

- Validation dữ liệu đầu vào theo DTO và hợp đồng API.
- Tài nguyên không tồn tại trả HTTP 404.
- Xóa Site có Artifact liên quan trả HTTP 409 và giữ nguyên dữ liệu.
- Xóa Artifact có Multimedia, VisitorInteraction hoặc Beacon liên quan trả HTTP 409 và giữ nguyên dữ liệu.
- Cập nhật thất bại không làm thay đổi dữ liệu hiện có.
- Các chức năng tìm kiếm, phân trang, sắp xếp và phân quyền vượt qua kiểm thử tương ứng.

### 3.3. Kiểm thử Beacon

Các nội dung đã kiểm chứng:

- Resolve Beacon đang bật nhưng chưa liên kết Artifact.
- Cập nhật, thay đổi và gỡ Artifact mapping.
- Resolve phản ánh mapping mới; thông tin Artifact/Site trả về `null` khi chưa liên kết.
- Cập nhật Beacon trùng bộ `(uuid, major, minor)` trả HTTP 409.
- Dữ liệu của các Beacon hiện có được giữ nguyên khi cập nhật trùng định danh.

### 3.4. Visitor Interaction và PostgreSQL

Các kiểm thử PostgreSQL sử dụng cơ sở dữ liệu riêng `smart_heritage_test`.

Đã xác minh khi xóa Beacon:
- VisitorInteraction liên quan vẫn được giữ lại.
- `visitor_interaction.beacon_id` chuyển thành `NULL`.
- `visitor_interaction.artifact_id` không thay đổi.

- Bổ sung kiểm thử Controller cho BEACON_TRIGGER:
  - Beacon không tồn tại: API trả HTTP 404.
  - Beacon chưa được gán Artifact: API trả HTTP 400.
  - Xác nhận không tạo VisitorInteraction khi dữ liệu Beacon không hợp lệ.

### 3.5. Kiểm tra dữ liệu demo

| Nội dung | Kết quả |
|---|---|
| HeritageSite | 4 bản ghi |
| Artifact | 20 bản ghi |
| Multimedia | 20 bản ghi |
| Beacon | 4 bản ghi, đều đang bật và có Artifact mapping |
| Artifact tham chiếu Site không tồn tại | 0 |
| Multimedia tham chiếu Artifact không tồn tại | 0 |

Beacon Resolve trả thông tin liên kết với UUID hợp lệ và HTTP 404 với UUID không tồn tại.

*Các kết quả trên chỉ xác nhận dữ liệu và trường hợp đã kiểm tra, không đại diện cho toàn bộ kịch bản nghiệm thu.*

## 4. Tổng hợp kiểm thử

| Bộ kiểm thử | Lệnh | Tests | Failures | Errors | Skipped | Môi trường |
|---|---|---:|---:|---:|---:|---|
| Backend unit / controller | `./mvnw -B test` | 202 | 0 | 0 | 0 | Local và CI |
| PostgreSQL integration | `./mvnw -B -Ppostgres-integration verify` | 73 | 0 | 0 | 0 | Chỉ CI (không chạy local) |

- **SHA:** `e4be2b63d937f3167105bd023298480d8a9571b8` (đã sync `main` tại `fe75420`). Các commit sau SHA này chỉ thay đổi tài liệu.
- **Local (2026-11-29):** Linux (WSL2), Eclipse Temurin 17.0.20.1, Maven 3.9.6.
- **CI:** run `46251912932` (pull_request), attempt 2, 12/12 job success; JDK 17 Temurin, PostgreSQL `postgres:16-alpine`. Attempt 1 fail ở `postgres-integration` do Maven Central HTTP 429, chỉ rerun job fail.
- PostgreSQL theo suite: `VisitorInteractionPostgresIT` 23, `DatabaseMigrationIT` 12, `SchemaDetectorIT` 16, `ArtifactQueryOptimizationIT` 5, `BeaconResolutionIntegrityIT` 17.

### Bổ sung — Kiểm tra API Response Envelope cho 403

- Cập nhật `VisitorInteractionControllerTest.summary_shouldRequireAdminRole()`.
- Bổ sung assertion cho response 403:
  - `success = false`
  - `message` là chuỗi
  - `data = null`
  - `timestamp` là chuỗi
  - `path = /api/analytics/interactions/summary`
  - `errors = null`

### Bổ sung — Đối chiếu API Response Envelope

Đã bổ sung assertion kiểm tra cấu trúc response theo hợp đồng API.

**Các trường hợp kiểm tra qua MockMvc:**
- Success 201: đủ sáu trường, `path` đúng và `errors = null`.
- Unauthorized 401: đủ sáu trường, `path` đúng, `data = null`, `errors = null`.
- Forbidden 403: đủ sáu trường, `path` đúng, `data = null`, `errors = null`.
- Bad Request 400: đủ sáu trường; `path = /api/auth/register`, `errors` là mảng.
- Not Found 404: đủ sáu trường; `path = /api/artifacts/999999`.
- Conflict 409: đủ sáu trường; `path = /api/auth/register`.

**Kiểm tra HTTP 500:**
- Bổ sung assertion cho response của `GlobalExceptionHandler` khi gặp constraint không được nhận diện.
- Đã xác minh đủ sáu trường của `ApiResponse`, bao gồm thông báo lỗi chung và request path.
- Phạm vi: unit test gọi trực tiếp handler; chưa xác minh HTTP 500 qua MockMvc.

**Phạm vi bằng chứng:** Các kết quả trên xác nhận những trường hợp đã kiểm tra, không đại diện cho toàn bộ acceptance test S6-M2-03.

### Kiểm tra API Multimedia — Đã xác minh

**Kiểm thử:** `MultimediaControllerTest`

**Các trường hợp kiểm thử được bổ sung:**

- ADMIN tạo Multimedia thành công (HTTP 201), đồng thời kiểm tra các trường dữ liệu trong response.
- Người dùng chưa đăng nhập không được phép tạo Multimedia (HTTP 401), đồng thời kiểm tra đầy đủ sáu trường của `ApiResponse`.
- ADMIN xóa Multimedia không tồn tại nhận HTTP 404, đồng thời kiểm tra đầy đủ sáu trường của response.

**Kết luận kiểm tra:** Toàn bộ kiểm thử của Multimedia Controller đều thành công. Không cần chỉnh sửa Controller, Service hoặc Repository để bổ sung các trường hợp kiểm thử trên.

**Phạm vi xác minh:** Kết quả này chỉ xác nhận bộ kiểm thử Multimedia Controller. Chưa đủ cơ sở để kết luận hoàn thành toàn bộ S6-M2-02 hoặc nghiệm thu S6-M2-03.

### Kiểm thử Artifact API — Đã xác minh

- Lớp kiểm thử: `ArtifactControllerTest`

Các trường hợp bổ sung:
- ADMIN tạo Artifact thành công; kiểm tra dữ liệu trả về và cấu trúc đủ 6 trường `ApiResponse`.
- Người dùng chưa đăng nhập tạo Artifact bị từ chối với HTTP 401; kiểm tra cấu trúc đủ 6 trường `ApiResponse`.

### Bổ sung — Kiểm thử tích hợp CORS cho Frontend

**Phạm vi kiểm tra:** `CorsIntegrationTest`, `SecurityConfig` và cấu hình CORS trong môi trường test.

Các trường hợp kiểm thử được bổ sung:

- Expo Web origin (`http://localhost:8081`) được phép gửi preflight request.
- Admin Web origin (`http://localhost:5173`) được kiểm tra với các phương thức PUT và DELETE.
- Kiểm tra CORS không cho phép credentials.
- Kiểm tra header `Accept` được chấp nhận trong preflight request.
- Kiểm tra các header `Authorization`, `Content-Type` và `Accept` đối với Expo Web origin.

**Cấu hình kiểm thử:**

- Bổ sung `app.cors.allowed-origins` trong `application-test.yml`.
- Khai báo rõ hai origin được phép trong cấu hình `@SpringBootTest` của `CorsIntegrationTest`.
- Giữ nguyên các cấu hình H2, JPA, Flyway và JWT hiện có trong môi trường test.

---

## M1 review decisions

- **Giữ contract `@JsonInclude(JsonInclude.Include.NON_NULL)`** cho `ApiResponse` (theo `docs/sprint-6/architecture/api-overview.md` và `docs/integration/api-contract.md`). Field `null` bị lược khỏi JSON.
- **Bỏ `ApiResponseBodyAdvice`**: response thành công không có `path`; response lỗi vẫn có `path`.
- **Giữ JWT fix**: token hợp lệ của user đã bị xóa → xử lý như anonymous thay vì lỗi 500.
- Các mô tả ở các mục phía trên về "đủ sáu trường", `data = null`, `errors = null` hoặc `path` trên response thành công được ghi trước quyết định này và **không còn đúng**; test hiện tại assert các field đó không tồn tại (`doesNotExist()`).

## Hành vi backend đã quan sát (không phải thay đổi của task)

- `JwtAuthenticationFilter` bỏ qua token hết hạn hoặc sai chữ ký → request được xử lý như anonymous. Với `POST /api/interactions` (`permitAll`), event được ghi ẩn danh.

---

## Final Audit & Closure

### 1. Final status

**Task: LTJ-68 — S6-M2-02: Final Backend API Contract & Domain Integrity Audit**

**STATUS: DONE**

Các nội dung thuộc phạm vi kiểm tra hợp đồng API, xác thực, phân quyền và tính toàn vẹn dữ liệu Backend đã được rà soát và có bằng chứng kiểm thử tương ứng.

### 2. Final verification

Số liệu kiểm thử: xem bảng tại mục "4. Tổng hợp kiểm thử".

### 3. Source encoding correction

Đã loại bỏ UTF-8 BOM tại đầu ba test source files:

- `BeaconControllerTest.java`
- `ArtifactControllerTest.java`
- `VisitorInteractionPostgresIT.java`

Đã xác nhận cả ba file không còn BOM. Không thay đổi logic kiểm thử có chủ đích.

### 4. Consolidated evidence

Các bằng chứng trước đó trong tài liệu tiếp tục được giữ nguyên:

- Backend test suite và PostgreSQL integration: xem bảng tại mục "4. Tổng hợp kiểm thử".
- Authentication, JWT, authorization và role restrictions: có các kết quả kiểm thử được ghi nhận tại mục 3.1 và các phần bổ sung.
- API response envelope và GlobalExceptionHandler: có kiểm thử tương ứng.
- Beacon mapping, duplicate identity và bảo toàn Visitor Interaction: có bằng chứng kiểm thử tương ứng.

### 5. Scope and limitations

- PostgreSQL integration chỉ được chạy trên CI cho HEAD ghi tại mục 4, không chạy local.
- Không tuyên bố hoàn tất kiểm thử native/device của Mobile.
- S6-M2-03 là task nghiệm thu riêng, không thuộc phạm vi đóng S6-M2-02.

### 6. Final decision

**S6-M2-02 — DONE.**

Đóng task dựa trên kết quả rà soát implementation, API contract, security, domain integrity và các bằng chứng kiểm thử đã ghi nhận.

Các giới hạn và phạm vi chưa kiểm thử được phân biệt rõ với những nội dung đã PASS.
