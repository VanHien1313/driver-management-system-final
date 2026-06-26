# Quy t?c làm vi?c - Project: Xây d?ng ph?n m?m qu?n lý tài x? làm vi?c ? nhà xe liên t?nh

## 1. Môi tru?ng và Ph?m vi
- Backend Node.js n?m ? thu m?c backend-node/. B? qua thu m?c backend/ (FastAPI cu).
- Frontend React n?m ? thu m?c frontend/.
- Database là SQL Server, s? d?ng Prisma ORM.

## 2. Ki?n trúc và Conventions
- Backend:
  - Tuân th? c?u trúc NestJS: Module -> Controller -> Service -> Prisma.
  - M?i endpoints c?n b?o v? b?ng @UseGuards(JwtAuthGuard) và phân quy?n b?ng decorator @Permissions(...) khi có liên quan d?n RBAC.
  - S? d?ng chung buildErrorResponse và các constants l?i.
  - Ch? SELECT read-only ho?c test nh?ng gì du?c yêu c?u trong scope prompt.
- Frontend:
  - Page components có th? g?i tr?c ti?p API thông qua thu m?c src/api/ (hi?n t?i không dùng t?ng services riêng trên UI).
  - Không thay d?i ki?n trúc hi?n có.
- i18n: B?t k? text nào hi?n th? cho ngu?i dùng ph?i c?p nh?t d?ng th?i ? src/i18n/translations/en.js và vi.js.

## 3. Quy trình làm vi?c (Prompt & Evidence)
- Luôn d?c k? Scope (Ph?m vi) trong Prompt c?a User.
- KHÔNG vu?t quá gi?i h?n c?a Prompt.
- N?u prompt yêu c?u l?p Evidence, xu?t k?t qu? vào file du?c ch? d?nh (vd: qa/phase7/...) theo format chu?n.
- Ghi nh?n BLOCKED n?u thi?u data, không du?c t? ý t?o data d? pass test tr? khi du?c cho phép.

## 4. Git và CI/CD
- Code du?c push vào branch tuong ?ng.
- Commit nh?, ghi chú rõ ràng nh?ng thay d?i.
- Không commit file .env, node_modules/, credentials hay logs vào Git.

## 5. Database
- Tuy?t d?i KHÔNG CH?Y prisma migrate. Database SQL Server (DriverManagementDB) là source of truth.
