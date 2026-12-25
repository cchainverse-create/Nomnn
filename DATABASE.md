# Firebase ба Cloudinary хадгалалт

Жишээ/seed ном, захиалга болон browser `localStorage` persistence-ийг устгасан. Байнгын өгөгдөл Firebase Realtime Database-д, зураг болон MP3 Cloudinary-д хадгалагдана.

## Өгөгдлийн замууд

- `siteData`: ном, зохиогч, ангилал, хэрэглэгч, захиалга, төлбөр, аудио ном болон тохиргоо. Ном, аудио ном нь зохиогч болон ангиллын олон ID (`authorIds`, `categoryIds`) хадгална. Зөвхөн хамгаалагдсан server API Firebase Admin SDK-аар уншиж/бичнэ.
- `publicCatalog`: нийтэд харуулах идэвхтэй ном, нийтлэгдсэн аудио, зохиогч/ангиллын лавлах болон дэлгүүрийн public тохиргоо. Админ өгөгдөл хадгалахад сервер шинэчилнэ; browser зөвхөн уншина.
- `guestCarts/{randomSessionId}` болон `guestSessions/{randomSessionId}`: HttpOnly session cookie-тэй холбогдсон сагс болон тухайн session-ийн захиалгын холбоос. Browser эдгээр RTDB замд шууд хандахгүй.
- `customerAccounts/{firebaseUid}`: нэвтэрсэн хэрэглэгчийн захиалгын холбоос. Browser шууд хандахгүй.
- `admins/{firebaseUid}`: `true` утга нь админы эрх. Анхны бүртгэлийн үед сервер transaction-аар нэг удаа үүсгэж, дараагийн бүртгэлийг хаана.

Нийтийн browser зөвхөн `publicCatalog`-ийг Firebase Web SDK-аар сонсдог. Хувийн захиалга, хэрэглэгч, төлбөрийг browser-оос уншуулахгүй; админ API Firebase ID token болон `admins/{uid}` эрхийг шалгана. Дэлгүүр нөөцийн тоо хөтлөхгүй: идэвхтэй номыг үргэлж захиалж болно. Захиалгыг Firebase transaction-аар хадгална. Guest cart/session-д санамсаргүй, HttpOnly cookie ашиглана.

## Анхны тохиргоо

1. Firebase Authentication-д Email/Password provider-ийг асаана.
2. Локалд `GOOGLE_APPLICATION_CREDENTIALS`-ийг service-account JSON файлын absolute замд тохируулж болно. Vercel-д файлын зам биш, `FIREBASE_SERVICE_ACCOUNT_JSON` server-only Environment Variable ашиглана. Хоёулаа тохирсон үед JSON environment variable давуу үйлчилнэ; JSON-д escaped `\\n` байсан ч private key-ийн мөр шилжүүлэлтийг автоматаар нормчилно. Vercel дээр хоёр credential source хоёулаа байхгүй бол сервер тодорхой missing-credential алдаа өгнө.
   `Firebase Admin service account хүчингүй байна` гэсэн алдаа гарвал Firebase Console-ийн **Project settings → Service accounts** хэсгээс шинэ private key үүсгэж, локал credential файл эсвэл hosting-ийн server-only secret-ийг шинэчлээд серверээ дахин эхлүүлнэ. Private key-г Git-д нэмэхгүй, бусдад илгээхгүй.
   `Серверийн компьютерын цаг буруу` гэсэн алдаа гарвал түлхүүр зөв, харин компьютерын цаг хэдэн минутаар зөрсөн байна. Windows-ийн **Settings → Time & language → Date & time → Sync now** дарж цагаа тааруулаад серверээ дахин эхлүүлнэ. `npm run dev` болон `npm start` цагийн зөрүүг өөрөө хэмжиж, зөвхөн сервер дотор засдаг тул интернэттэй үед энэ алдаа гарахгүй.
3. `/admin/login`-ийн **Анхны админаар бүртгүүлэх** хэсэгт имэйл, нууц үгээр бүртгүүлнэ. Нууц код шаардахгүй. Сервер Firebase ID token-ийг шалгаж, Realtime Database transaction-аар зөвхөн эхний хэрэглэгчид `/admins/{uid}: true` эрх олгоно. Эхний админ үүссэний дараа бусад бүртгэлд админ эрх олгохгүй.
5. Realtime Database Rules-д [`database.rules.json`](./database.rules.json)-ийн хязгаарлалтыг тохируулж нийтэд зөвхөн `publicCatalog` унших эрх өгнө. `siteData`, `guestCarts`, `guestSessions` болон `admins`-ийг browser-оос унших/бичихийг зөвшөөрөхгүй. Admin SDK нь эдгээр rules-ийг тойрдог тул бүх admin endpoint token ба role шалгана.
6. Cloudinary-ийн `CLOUDINARY_URL`-ийг `.env.local` болон production server environment-д тохируулна. API secret browser variable (`NEXT_PUBLIC_*`) биш байх ёстой.

Админ API, checkout API болон Cloudinary upload нь Node.js runtime-д ажилладаг. Service-account JSON-г source control, browser bundle, public environment-д оруулахгүй. `.gitignore` Firebase admin JSON болон `.env*` файлуудыг үл тооцно.

## Кодын гол хэсгүүд

- Firebase client config: `lib/firebase-client.ts`
- Server-only Firebase Admin SDK ба role шалгалт: `lib/firebase-admin.ts`
- Ерөнхий Firebase readiness check (зөвхөн `{"status":"ok"}` эсвэл `{"status":"unavailable"}`): `/api/health/firebase`
- Нийтийн каталогийн projection: `lib/store-server.ts`
- Админ CRUD API: `app/api/admin/`
- Guest cart болон checkout API: `app/api/cart/`, `app/api/guest/`, `app/api/checkout/`
- Email/password админ нэвтрэлт: `components/firebase-auth-provider.tsx`, `components/admin-access.tsx`
- Нэг удаагийн анхны админ bootstrap: `app/api/admin/bootstrap/route.ts`
- Төлбөрийн хуудас ба "Би төлсөн" мэдэгдэл: `components/order-payment.tsx`, `app/api/payment/route.ts`
- Cloudinary upload: `app/api/cloudinary/sign/route.ts` гарын үсэг өгч, browser файлыг Cloudinary руу шууд илгээнэ. Cloudinary тохируулаагүй үед `app/api/cloudinary/upload/route.ts` Firebase Storage ашиглана

MP3 болон нүүр зураг Cloudinary-д үлдэж, URL/asset ID нь `siteData`-д хадгалагдана. Firebase record устгах нь Cloudinary дахь эх asset-ийг автоматаар устгахгүй.

Админы `Мэдээлэл` хэсэгт зохиогч, ангиллыг нэмэх/нэрийг засах боломжтой. Нэр засахад түүнийг сонгосон ном болон аудио номын харагдах нэр хамт шинэчлэгдэнэ. Хуучин ганц зохиогч/ангилалтай Firebase бичлэгийг унших үед тохирох лавлах бичлэг болон ID-г автоматаар үүсгэн нормчилно; дараагийн админ хадгалалтаар шинэ хэлбэрт орно.
