# Firebase ба Cloudinary хадгалалт

Жишээ/seed ном, захиалга болон browser `localStorage` persistence-ийг устгасан. Байнгын өгөгдөл Firebase Realtime Database-д, зураг болон MP3 Cloudinary-д хадгалагдана.

## Өгөгдлийн замууд

- `siteData`: ном, зохиогч, ангилал, хэрэглэгч, захиалга, төлбөр, аудио ном, нөөц болон тохиргоо. Ном, аудио ном нь зохиогч болон ангиллын олон ID (`authorIds`, `categoryIds`) хадгална. Зөвхөн хамгаалагдсан server API Firebase Admin SDK-аар уншиж/бичнэ.
- `publicCatalog`: нийтэд харуулах идэвхтэй ном, нийтлэгдсэн аудио, зохиогч/ангиллын лавлах, нөөцийн тоо болон дэлгүүрийн public тохиргоо. Админ өгөгдөл хадгалахад сервер шинэчилнэ; browser зөвхөн уншина.
- `guestCarts/{randomSessionId}` болон `guestSessions/{randomSessionId}`: HttpOnly session cookie-тэй холбогдсон сагс болон тухайн session-ийн захиалгын холбоос. Browser эдгээр RTDB замд шууд хандахгүй.
- `admins/{firebaseUid}`: `true` утга нь админы эрх. Анхны бүртгэлийн үед сервер transaction-аар нэг удаа үүсгэж, дараагийн бүртгэлийг хаана.

Нийтийн browser зөвхөн `publicCatalog`-ийг Firebase Web SDK-аар сонсдог. Хувийн захиалга, хэрэглэгч, төлбөрийг browser-оос уншуулахгүй; админ API Firebase ID token болон `admins/{uid}` эрхийг шалгана. Checkout сервер дээр нийт үлдэгдлийг шалгаж, захиалга болон нөөцийг Firebase transaction-аар шинэчилдэг. Guest cart/session-д санамсаргүй, HttpOnly cookie ашиглана.

## Анхны тохиргоо

1. Firebase Authentication-д Email/Password provider-ийг асаана.
2. `GOOGLE_APPLICATION_CREDENTIALS` болон Firebase Web тохиргоог `.env.local`-д тохируулна. Эсвэл service-account JSON-ийг `FIREBASE_SERVICE_ACCOUNT_JSON` server-only environment variable-аар өгч болно.
3. Анхны админыг бүртгэхээс өмнө 32 байтаас багагүй санамсаргүй нууц үг үүсгээд `ADMIN_BOOTSTRAP_SECRET` нэрээр `.env.local` болон production server environment-д тохируулна. Жишээ үүсгэх команд: `node -p "require('node:crypto').randomBytes(32).toString('base64url')"`; бодит утгыг source control-д бүү commit хий.
4. `.env.local` дахь `ADMIN_BOOTSTRAP_SECRET` утгыг `/admin/login`-ийн **Бүртгүүлэх** хэсэгт оруулж имэйл, нууц үгээр бүртгүүлнэ. Сервер Firebase ID token-ийг шалгаж, Realtime Database transaction-аар зөвхөн эхний бүртгэлд `/admins/{uid}: true` эрх олгоно. Админ эрх үүссэний дараа бүртгүүлэх сонголт автоматаар хаагдана; дараагийн хэрэглэгчид бүртгэл үүсгэж админ болж чадахгүй. Production-д ижил нууц үгийг server environment-д тохируулна.
5. Realtime Database Rules-д [`database.rules.json`](./database.rules.json)-ийн хязгаарлалтыг тохируулж нийтэд зөвхөн `publicCatalog` унших эрх өгнө. `siteData`, `guestCarts`, `guestSessions` болон `admins`-ийг browser-оос унших/бичихийг зөвшөөрөхгүй. Admin SDK нь эдгээр rules-ийг тойрдог тул бүх admin endpoint token ба role шалгана.
6. Cloudinary-ийн `CLOUDINARY_URL`-ийг `.env.local` болон production server environment-д тохируулна. API secret browser variable (`NEXT_PUBLIC_*`) биш байх ёстой.

Админ API, checkout API болон Cloudinary upload нь Node.js runtime-д ажилладаг. Service-account JSON-г source control, browser bundle, public environment-д оруулахгүй. `.gitignore` Firebase admin JSON болон `.env*` файлуудыг үл тооцно.

## Кодын гол хэсгүүд

- Firebase client config: `lib/firebase-client.ts`
- Server-only Firebase Admin SDK ба role шалгалт: `lib/firebase-admin.ts`
- Нийтийн каталогийн projection: `lib/store-server.ts`
- Админ CRUD API: `app/api/admin/`
- Guest cart болон checkout API: `app/api/cart/`, `app/api/guest/`, `app/api/checkout/`
- Email/password админ нэвтрэлт: `components/firebase-auth-provider.tsx`, `components/admin-access.tsx`
- Нэг удаагийн анхны админ bootstrap: `app/api/admin/bootstrap/route.ts`
- Cloudinary upload: `app/api/cloudinary/upload/route.ts`

MP3 болон нүүр зураг Cloudinary-д үлдэж, URL/asset ID нь `siteData`-д хадгалагдана. Firebase record устгах нь Cloudinary дахь эх asset-ийг автоматаар устгахгүй.

Админы `Мэдээлэл` хэсэгт зохиогч, ангиллыг нэмэх/нэрийг засах боломжтой. Нэр засахад түүнийг сонгосон ном болон аудио номын харагдах нэр хамт шинэчлэгдэнэ. Хуучин ганц зохиогч/ангилалтай Firebase бичлэгийг унших үед тохирох лавлах бичлэг болон ID-г автоматаар үүсгэн нормчилно; дараагийн админ хадгалалтаар шинэ хэлбэрт орно.
