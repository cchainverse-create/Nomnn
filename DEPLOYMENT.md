# Домэйн болон серверт байрлуулах бэлтгэл

## Одоогийн төлөв

Энэ төсөл Next.js 14-ийн Node.js сервер шаарддаг. `npm run dev` нь зөвхөн хөгжүүлэлтийн сервер бөгөөд интернетэд нийтэд байршуулсан сервер биш. Энэ workspace-д hosting үйлчилгээний project, deploy тохиргоо, Git remote бүртгэл алга.

## Байршуулалтын өмнө

1. Node.js дэмждэг hosting үйлчилгээ сонгоод энэ төслийг тэнд байршуулна. Hosting-ийн build команд `npm run build`, ажиллуулах команд `npm run start` байна.
2. Hosting-ийн нууц орчны хувьсагчдад `.env.example`-ийн утгуудыг тохируулна. Бодит service account болон Cloudinary secret-ийг Git эсвэл browser-д оруулахгүй.
3. Firebase Authentication-д Email/Password provider-ийг идэвхжүүлж, домэйныг Authorized domains жагсаалтад нэмнэ.
4. Firebase Realtime Database-д `database.rules.json`-ийн дүрмийг байршуулж, production өгөгдлийн сан/бүртгэлүүдийг тусад нь тохируулна.
5. Cloudinary-ийн `CLOUDINARY_URL`, Firebase Admin service account, `ADMIN_BOOTSTRAP_SECRET`-ийг hosting-ийн server-only secrets хэсэгт хадгална.
6. Домэйн авсны дараа hosting-ийн заасан DNS бичлэгүүдийг домэйны удирдлагын хэсэгт тохируулна. Hosting дээр домэйныг баталгаажуулж, HTTPS идэвхжсэний дараа `NEXT_PUBLIC_SITE_URL=https://таны-домэйн` гэж тохируулаад дахин deploy хийнэ.
7. Эхний админы бүртгэл, нэмэлт админ үүсгэх, бараа нэмэх, сагс, checkout болон зураг/аудио upload-ийг production орчинд шалгана.

Домэйн худалдаж авах болон hosting-ийн DNS заавар нь үйлчилгээ үзүүлэгчээс хамаарна. Бодит домэйн, hosting account болон Firebase/Cloudinary production тохиргоо байхгүй тул эдгээр нь одоогоор хийгдээгүй.
